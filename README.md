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
| **Jogar** | Partida com um amigo por link, ao vivo ou por correspondência; mais de 40 ritmos de jogo, dos usados em torneios ao ritmo livre, com etapas, acréscimos, atraso, Bronstein, byo-yomi, ampulheta, Armagedom e tempos diferentes para cada lado; sete adversários com estilos diferentes; editor de posição; preparação contra um adversário do Lichess ou Chess.com; partida ao vivo do Lichess |
| **Táticas** | 119 mil problemas do Lichess, 66 temas. No seu nível, por tema, por faixa de rating, escada crescente, contra o relógio, sobrevivência, desafio do dia e revisão dos erros em 1, 3, 7, 16 e 35 dias |
| **Aberturas** | O seu próprio repertório, com revisão espaçada, e 24 prontos: a linha de memória e depois a teoria, contra uma base de 309 mil partidas de mestres |
| **Mestres** | 100 partidas célebres para adivinhar os lances; o motor compara a escolha com a da partida |
| **Finais** | 24 posições essenciais contra o Stockfish |
| **Tabuleiro** | Nome de cada lance, linhas de mestres, Stockfish 18, revisão da partida, momentos-chave, ameaça do adversário, mapa de controle, setas e Coach |
| **Partidas** | Busca no Lichess e no Chess.com, ou PGN; o motor acha os lances ruins e faz deles problemas, mostra os tipos de posição que mais custam, monta um plano de quatro semanas e um livro em PDF com as melhores |
| **Progresso** | Relatório da semana, rating, aproveitamento por tema, tipos de erro, metas, recordes e conquistas. Na capa, um plano do dia montado com os pontos fracos |
| **Ajustes** | 11 jogos de peças, 12 tabuleiros ou cores próprias, 5 ambientes, 5 conjuntos no 3D, sons e modo às cegas |

## Coach

Em *Tabuleiro > Coach* há duas coisas:

- **Leitura sem IA.** Sempre disponível: veredito, melhor plano, ameaça do adversário, crítica do último lance, estrutura de peões, reis e o que os mestres jogaram.
- **Conversa com IA.** O modelo pode consultar o Stockfish, testar um lance, procurar na base de mestres, desenhar no tabuleiro, ver os pontos fracos do aluno e propor um treino. Depois, o site confere cada lance escrito: os possíveis viram botões, os impossíveis aparecem sublinhados.

Serviços aceitos: OpenRouter (entra com a conta, sem copiar chave, e tem modelos gratuitos com limite diário), OpenAI, Anthropic, um modelo no próprio computador (Ollama, LM Studio) ou qualquer endereço compatível. A chave fica no navegador de cada pessoa e só vai para o serviço escolhido.

**Nunca escreva uma chave nos arquivos deste repositório.** Ele é público, e qualquer pessoa poderia usá-la. Prefira uma chave exclusiva, com limite de gasto.

## Partida por link

Os dois navegadores conversam direto, por WebRTC. Para um encontrar o outro, o site usa o servidor público e gratuito do [PeerJS](https://peerjs.com), sem garantia de disponibilidade. Algumas redes de empresa e de celular bloqueiam esse tipo de conexão. Quem criou a partida precisa manter a página aberta.

**Por correspondência**, nada disso é necessário: a partida inteira viaja dentro do link, a cada lance.

## Rodar no computador e usar outros motores

Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia a leitura dos dados. Use o programa auxiliar, que precisa só do Python 3:

```
python3 computador/servidor.py
```

No Windows, dê dois cliques em `computador/Abrir com motores.bat`. Para ligar o Leela, Berserk, Ethereal ou outro motor UCI, escreva o caminho dele em `computador/motores.json`. Ele aparece na aba Motor.

## Onde fica o progresso

No navegador de cada pessoa. Em *Progresso > No computador e no celular* há dois modos de levar tudo a outro aparelho:

- **Pela câmera:** um aparelho mostra um QR code, o outro lê, e os dois históricos são somados.
- **Sozinho:** com uma conta do GitHub, o progresso fica em um gist secreto da própria pessoa. É preciso criar um código (token) só com a permissão `gist` e colar em cada aparelho. Um gist secreto não aparece em buscas, mas quem tiver o endereço consegue ler.

*Baixar cópia* guarda tudo em um arquivo. Limpar os dados do navegador apaga o progresso daquele aparelho.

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
- Peças 2D, a partir do [Lichess](https://github.com/lichess-org/lila): Clássico, de Colin M. L. Burnett, e Mérida, de Armando Hernández Marroquin (GPLv2+); Castanha, de Alexis Luengas (Apache 2.0); Celta, Fantasia e Espacial, de Maurizio Monge (MIT); Traço, de Maxime Chupin (GPLv3+); Pixel, de therealqtpi (AGPLv3+); Papel recortado, de Nikolay Anzarov, e Brinquedo, de Kosal Sen (CC BY 4.0); Desenho animado, de RhosGFX (CC0). Os nomes em português são deste site; os desenhos não foram alterados.
- Partida por link: [PeerJS](https://github.com/peers/peerjs), MIT. QR code: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), de Kazuhiko Arase, MIT.
- Regras: chess.js, BSD. Tabuleiro 3D: three.js, MIT.
