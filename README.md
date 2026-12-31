# TERRA MORTA

Jogo de sobrevivência zumbi 2D isométrico em pixel art para PC e celular,
feito em HTML5 com o motor [Phaser 3](https://phaser.io). Nome, mapa e arte
próprios, inspirado no estilo de sobrevivência isométrica (Project Zomboid).

## Etapa atual: 3 — saque e inventário

Etapas 1 e 2 aprovadas por Rodrigo e mergeadas na main (PRs #1 e #2).
Esta branch (`etapa3-saque-inventario`) entrega a **Etapa 3** e aguarda o
teste/aprovação dele. **Não mergear ainda.** Detalhes em `docs/etapa3.md`.

O que já funciona:

- As **24 imagens** do jogo aplicadas no mapa (lista completa abaixo), com
  fundo branco removido, escala ajustada e profundidade ordenada (quem está
  atrás fica atrás de paredes, árvores, carro e móveis).
- Mapa isométrico 28×28: ruas de asfalto cruzando, grama, floresta de árvores
  mortas, **2 casas** e **1 mercado** com piso de madeira, paredes, porta e
  janelas barricadas, carro abandonado, corpo no chão, armas e caixa de
  munição visíveis, sobrevivente (NPC) e os 6 zumbis espalhados.
- Movimento suave do sobrevivente, com balanço ao andar, espelho conforme a
  direção/mouse, sombra nos pés e câmera seguindo.
- Colisão com paredes, árvores, carro, móveis, NPC, zumbis e bordas do mapa.
- **Portas abrem e fecham** com `E` (ou botão no celular) e só bloqueiam
  fechadas. Paredes da frente ficam transparentes com o jogador dentro da casa.
- **Zumbis caçam**: enxergam (cone de visão + linha de visão), ouvem barulho
  (tiro atrai de longe), perseguem em grupo sem empilhar e atacam de perto.
- **Combate**: taco, faca, machado e pistola com munição limitada (`R`
  recarrega; caixa no mercado dá +12). HUD de vida/arma/zumbis restantes,
  tela de morte com reinício e sons gerados via WebAudio.
- **Saque e mochila**: começa só com o taco; saqueie armários, geladeiras e
  prateleiras do mercado (comida, água, curativo, munição), pegue faca,
  machado e pistola do chão e cuide do peso — mochila de 12 kg, pesado
  anda mais lento. `I` abre a mochila (usar/equipar/largar); `N` mostra
  uma prévia visual de noite.

O que ainda **não** tem (vem nas próximas etapas, nesta ordem):

1. ~~Imagens, mapa e movimento~~ ✅ (aprovada e mergeada)
2. ~~Zumbis e combate~~ ✅ (aprovada e mergeada)
3. ~~Saque em móveis e inventário com peso~~ 🧪 (esta etapa, aguardando aprovação)
4. Necessidades e ferimentos (fome, sede, cansaço, sono; sangramento,
   curativo e infecção por mordida)
5. Noite completa, barricadas, base, morte permanente e salvamento

## Como jogar

Abra o `index.html` num navegador (ou sirva a pasta, ex.:
`python3 -m http.server` e acesse `http://localhost:8000`). Clique em
**Jogar**.

- **PC:** `WASD`/setas andam · mouse mira · **clique** (ou espaço) ataca/atira ·
  `E` saqueia/pega · `I` mochila · `1-4`/`Q` troca de arma (só as possuídas) ·
  `R` recarrega · `N` prévia de noite
- **Celular:** joystick anda · botão vermelho ⚔ ataca com mira automática ·
  `E` saqueia/pega · `I` mochila · `⇄` troca de arma

## As 24 imagens usadas

Todas foram abertas e conferidas; nenhuma faltou ou falhou.

| # | Imagem | Uso no jogo |
|---|--------|-------------|
| 01 | Sobrevivente homem | Jogador |
| 02 | Sobrevivente mulher de capuz com taco | NPC perto da primeira casa |
| 03 | Zumbi homem | Rua, perto do carro |
| 04 | Zumbi mulher de vestido | Grama, a oeste |
| 05 | Zumbi gordo | Grama, a leste |
| 06 | Zumbi magro | Floresta |
| 07 | Zumbi policial | Rua, perto do mercado |
| 08 | Zumbi médico | Perto da segunda casa |
| 09 | Corpo morto | Chão, perto do cruzamento |
| 10 | Tile de grama | Chão de grama |
| 11 | Tile de asfalto rachado | Ruas |
| 12 | Tile de piso de madeira | Piso das casas e do mercado |
| 13 | Parede de tijolo e reboco | Paredes dos prédios |
| 14 | Parede com porta barricada | Portas (abrem/fecham) |
| 15 | Parede com janela quebrada e barricada | Janelas |
| 16 | Árvore morta | Floresta e arredores |
| 17 | Carro abandonado | Rua, perto do cruzamento |
| 18 | Armário de madeira | Móveis das casas e do mercado |
| 19 | Geladeira velha | Cozinhas e mercado |
| 20 | Taco de beisebol | Item na primeira casa + inventário |
| 21 | Faca | Item na segunda casa + inventário |
| 22 | Machado | Item na floresta + inventário |
| 23 | Pistola | Item no mercado + inventário |
| 24 | Caixa de munição | Item no mercado + inventário |

## Estrutura

```
index.html        página, HUD, menu, mochila, painel de saque e toque
css/style.css     visual da interface (cores tiradas das imagens)
js/assets.js      os 24 sprites processados, embutidos em base64
js/main.js        o jogo (Phaser): mapa, zumbis, combate, saque, mochila
docs/etapaN.md    detalhes de cada etapa (1 a 3)
```

Os sprites vão embutidos em base64 porque o envio de arquivos ao GitHub pelo
conector aceita só texto UTF-8, sem binários. Detalhes em `docs/etapa1.md`.
