# Atlas do Xadrez

Site de estudo de xadrez em português. Não tem servidor, cadastro nem anúncios: são arquivos estáticos, prontos para o GitHub Pages.

**Abrir o site: [tiagomiranda83.github.io/atlas-do-xadrez](https://tiagomiranda83.github.io/atlas-do-xadrez/)**

![Capa do site](docs/capa.png)

## Colocar no ar

1. Crie um repositório **público** no GitHub, por exemplo `atlas-do-xadrez`.
2. Envie **o conteúdo desta pasta**, com o `index.html` na raiz do repositório.
   - Pelo site: *Add file > Upload files*, arraste tudo e confirme em *Commit changes*.
   - Pelo terminal, dentro desta pasta:
     ```
     git init -b main
     git add .
     git commit -m "Atlas do Xadrez"
     git remote add origin https://github.com/SEU-USUARIO/atlas-do-xadrez.git
     git push -u origin main
     ```
3. Em *Settings > Pages*, escolha *Deploy from a branch*, ramo `main`, pasta `/ (root)`, e salve.
4. Em alguns minutos o site abre em `https://SEU-USUARIO.github.io/atlas-do-xadrez/`.

No celular, "Adicionar à tela inicial" instala o site como aplicativo. O que já foi aberto continua funcionando sem internet.

## O que tem

| Seção | O que faz |
|---|---|
| **Táticas** | 119 mil problemas do Lichess, 66 temas. No seu nível, por tema, por faixa de rating, escada crescente, contra o relógio, sobrevivência, desafio do dia e revisão dos erros em 1, 3, 7, 16 e 35 dias |
| **Aberturas** | O seu próprio repertório, com revisão espaçada, e 24 prontos: a linha de memória e depois a teoria, contra uma base de 309 mil partidas de mestres |
| **Mestres** | 100 partidas célebres para adivinhar os lances; o motor compara a escolha com a da partida |
| **Finais** | 24 posições essenciais contra o Stockfish |
| **Tabuleiro** | Nome de cada lance, linhas de mestres, Stockfish 18, revisão da partida, professor com IA e jogo contra o computador |
| **Minhas partidas** | Busca no Lichess e no Chess.com, ou PGN; o motor acha os lances ruins e faz deles problemas |
| **Progresso** | Relatório da semana, rating, aproveitamento por tema, tipos de erro, metas, recordes e conquistas |

## Professor com ChatGPT

Em *Tabuleiro > Professor > Conexão com a API*, cada pessoa cola a própria chave da OpenAI. A chave fica no navegador dela e só é enviada ao endereço da API.

**Nunca escreva uma chave nos arquivos deste repositório.** Ele é público, e qualquer pessoa poderia usá-la. Prefira uma chave exclusiva, com limite de gasto.

## Rodar no computador e usar outros motores

Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia a leitura dos dados. Use o programa auxiliar, que precisa só do Python 3:

```
python3 computador/servidor.py
```

No Windows, dê dois cliques em `computador/Abrir com motores.bat`. Para ligar o Leela, Berserk, Ethereal ou outro motor UCI, escreva o caminho dele em `computador/motores.json`. Ele aparece na aba Motor.

## Onde fica o progresso

No navegador de cada pessoa. Em *Progresso > Baixar cópia*, dá para guardar um arquivo e levar tudo a outro aparelho. Limpar os dados do navegador apaga o progresso.

## Estrutura

```
index.html        página única
css/  js/         aparência e programa, sem etapa de compilação
dados/            aberturas, posições, partidas e problemas (dados/t)
motores/          Stockfish 18 e 10 para navegador
computador/       programa auxiliar para motores externos
sw.js             funcionamento sem internet
```

- Repertórios, finais e textos dos temas: `js/temas.js`.
- Cores: as variáveis no começo de `css/estilo.css`.
- Se trocar algo em `dados/` ou `motores/`, mude `VERSAO` em `sw.js`.

## Créditos e licenças

O conjunto é distribuído sob a **GPLv3** (arquivo `LICENSE`), por incluir o Stockfish.

- Ponto de partida: Opening Atlas, de [Andre Spencer](https://www.linkedin.com/in/andredspencer).
- Problemas: [base aberta do Lichess](https://database.lichess.org/#puzzles), CC0, exportação de novembro de 2026, a partir da seleção de [thibaultfradet/chess-trainer](https://github.com/thibaultfradet/chess-trainer).
- Nomes de aberturas: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), CC0, traduzidos.
- Partidas: [rozim/ChessData](https://github.com/rozim/ChessData), até 2022.
- Motores: [Stockfish](https://stockfishchess.org) por [stockfish.js](https://github.com/nmrugg/stockfish.js), GPLv3.
- Peças 2D: Colin M. L. Burnett, GPLv2+. Regras: chess.js, BSD. Tabuleiro 3D: three.js, MIT.
