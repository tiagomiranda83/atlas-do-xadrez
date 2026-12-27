#!/usr/bin/env python3
"""Atlas do Xadrez: programa auxiliar.
Abre o site no navegador e liga motores UCI instalados neste computador (Stockfish, Leela, Berserk...).
Precisa apenas do Python 3.8 ou mais novo. Só responde a este computador (127.0.0.1)."""
import json, os, shutil, subprocess, sys, threading, urllib.error, urllib.parse, urllib.request, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

AQUI = os.path.dirname(os.path.realpath(__file__))
RAIZ = os.path.realpath(os.path.join(AQUI, ".."))
TIPOS = {".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json"}
CONF = os.path.join(AQUI, "motores.json")
PORTA = int(os.environ.get("PORTA", "8717"))
HOSTS = {f"127.0.0.1:{PORTA}", f"localhost:{PORTA}"}


def configuracao():
    try:
        with open(CONF, encoding="utf-8") as f:
            c = json.load(f)
    except FileNotFoundError:
        c = {}
    except json.JSONDecodeError as e:
        print(f"motores.json tem um erro de escrita na linha {e.lineno}: {e.msg}")
        c = {}
    motores = {n: v if isinstance(v, dict) else {"caminho": v} for n, v in c.get("motores", {}).items()}
    motores = {n: v for n, v in motores.items() if v.get("caminho")}
    for nome, prog in (("Stockfish instalado", "stockfish"), ("Leela (lc0)", "lc0"), ("Berserk", "berserk"), ("Ethereal", "ethereal")):
        achado = shutil.which(prog)
        if achado and not any(m["caminho"] == achado for m in motores.values()):
            motores[nome] = {"caminho": achado}
    return motores, c.get("token_lichess", "")


MOTORES, TOKEN = configuracao()


class Motor:
    def __init__(self, cfg):
        self.trava = threading.Lock()
        self.p = subprocess.Popen([cfg["caminho"], *cfg.get("argumentos", [])], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                  stderr=subprocess.DEVNULL, text=True, bufsize=1, cwd=os.path.dirname(cfg["caminho"]) or None)
        self.diz("uci")
        self.opcoes = set()
        for l in self.p.stdout:
            if l.startswith("option name "):
                self.opcoes.add(l[12:].split(" type ")[0])
            if l.startswith("uciok"):
                break
        for k, v in cfg.get("opcoes", {}).items():
            self.diz(f"setoption name {k} value {v}")

    def diz(self, s):
        self.p.stdin.write(s + "\n")
        self.p.stdin.flush()

    def analisar(self, pedido, escrever):
        with self.trava:
            if "MultiPV" in self.opcoes:
                self.diz(f"setoption name MultiPV value {pedido['mpv']}")
            if "UCI_LimitStrength" in self.opcoes:
                limitar = 0 < pedido["elo"] < 3190
                self.diz(f"setoption name UCI_LimitStrength value {str(limitar).lower()}")
                if limitar:
                    self.diz(f"setoption name UCI_Elo value {pedido['elo']}")
            self.diz("position fen " + pedido["fen"])
            self.diz(f"go movetime {pedido['ms']}" if pedido["ms"] else f"go depth {pedido['depth']}")
            ouvindo = True
            while True:
                l = self.p.stdout.readline()
                if not l:
                    raise RuntimeError("o motor fechou")
                if ouvindo and l.startswith(("info", "bestmove")):
                    try:
                        escrever(l)
                    except OSError:  # a página mudou de posição
                        ouvindo = False
                        self.diz("stop")
                if l.startswith("bestmove"):
                    return


ABERTOS, TRAVA = {}, threading.Lock()


def motor(nome):
    with TRAVA:
        m = ABERTOS.get(nome)
        if m is None or m.p.poll() is not None:
            m = ABERTOS[nome] = Motor(MOTORES[nome])
        return m


class Pedido(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def permitido(self):
        origem = self.headers.get("Origin")
        ok = self.headers.get("Host") in HOSTS and (origem is None or urllib.parse.urlsplit(origem).netloc in HOSTS)
        if not ok:
            self.send_error(403)
        return ok

    def manda(self, corpo, tipo="application/json; charset=utf-8", status=200):
        self.send_response(status)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        if not self.permitido():
            return
        if self.path == "/api/motores":
            return self.manda(json.dumps(list(MOTORES), ensure_ascii=False).encode())
        if self.path.startswith("/api/lichess/masters"):
            req = urllib.request.Request("https://explorer.lichess.ovh/" + self.path[len("/api/lichess/"):], headers={"User-Agent": "AtlasDoXadrez"})
            if TOKEN:
                req.add_header("Authorization", "Bearer " + TOKEN)
            try:
                with urllib.request.urlopen(req, timeout=20) as r:
                    return self.manda(r.read(), r.headers.get("Content-Type", "application/json"))
            except urllib.error.HTTPError as e:
                return self.manda(b"{}", status=e.code)
            except OSError:
                return self.manda(b"{}", status=502)
        rel = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path).lstrip("/") or "index.html"
        arq = os.path.realpath(os.path.join(RAIZ, rel))
        tipo = TIPOS.get(os.path.splitext(arq)[1])
        dentro = os.path.commonpath([RAIZ, arq]) == RAIZ and os.path.commonpath([AQUI, arq]) != AQUI
        if not (tipo and dentro and os.path.isfile(arq)):
            return self.send_error(404)
        with open(arq, "rb") as f:
            self.manda(f.read(), tipo + ("" if tipo == "image/png" else "; charset=utf-8"))

    def do_POST(self):
        if not self.permitido():
            return
        if self.path != "/api/analisar":
            return self.send_error(404)
        try:
            d = json.loads(self.rfile.read(min(int(self.headers.get("Content-Length", 0)), 10000)))
            fen = str(d["fen"])
            if d["motor"] not in MOTORES or "\n" in fen or "\r" in fen or len(fen) > 120:
                raise ValueError
            p = {"fen": fen, "mpv": max(1, min(10, int(d.get("mpv", 1)))), "ms": max(0, min(600000, int(d.get("ms", 0)))),
                 "depth": max(1, min(99, int(d.get("depth", 24)))), "elo": max(0, min(4000, int(d.get("elo", 0))))}
        except (ValueError, KeyError, TypeError):
            return self.manda("pedido inválido".encode(), "text/plain; charset=utf-8", 400)
        try:
            m = motor(d["motor"])
        except OSError as e:
            return self.manda(f"não consegui abrir {d['motor']}: {e.strerror}".encode(), "text/plain; charset=utf-8", 500)
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()

        def escrever(l):
            self.wfile.write(l.encode())
            self.wfile.flush()
        try:
            m.analisar(p, escrever)
        except (OSError, RuntimeError):
            ABERTOS.pop(d["motor"], None)


if __name__ == "__main__":
    if not os.path.exists(os.path.join(RAIZ, "index.html")):
        sys.exit("Deixe este programa na pasta 'computador' do projeto.")
    try:
        s = ThreadingHTTPServer(("127.0.0.1", PORTA), Pedido)
    except OSError:
        sys.exit(f"A porta {PORTA} já está em uso. O jogo talvez já esteja aberto em http://127.0.0.1:{PORTA}")
    s.daemon_threads = True
    print("Motores encontrados:", ", ".join(MOTORES) or "nenhum além dos que já vêm no jogo")
    print(f"Jogo aberto em http://127.0.0.1:{PORTA}  (feche esta janela para encerrar)")
    if "--sem-navegador" not in sys.argv:
        webbrowser.open(f"http://127.0.0.1:{PORTA}")
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        for m in ABERTOS.values():
            m.p.kill()
