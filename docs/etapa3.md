# Etapa 3 — saque e inventário

Autorizada por Rodrigo em 2026-12-31 ("Começa a Etapa 3: saque e
inventário"), depois de testar e aprovar a Etapa 2 (PR #2 mergeado na
main, 292e93f). Branch: `etapa3-saque-inventario`, a partir da main.
**Não mergear** antes do teste/aprovação dele (regra: uma etapa por vez).

## O que entrou

- **Saque em móveis**: `E` (ou botão) num armário, geladeira ou prateleira
  do mercado abre o painel de saque. O conteúdo é determinístico por móvel
  (mesma partida, mesmo loot): geladeira rende água/comida, prateleira do
  mercado é farta (comida, água, às vezes munição/curativo), armário de
  casa rende curativo e suprimentos. Pegar item a item ou "Pegar tudo",
  sempre respeitando o peso — o que não couber fica no móvel. Móvel
  esvaziado fica apagado e marcado "(vazio)"; não rende de novo. Remexer
  faz barulho (raio 3): zumbi perto vem investigar, como na Etapa 2.
- **Mochila de verdade** (`I` ou botão): itens empilháveis com ícone,
  quantidade e peso; barra de peso total/capacidade (**12 kg**). Acima de
  8 kg o jogador anda mais lento (até ~62% da velocidade no limite) e
  acima de 12 kg não pega mais nada. Botões por item: **Usar** (comer/
  beber/curativo restaura vida por enquanto — fome/sede são a Etapa 4;
  pacote de munição soma +6 à reserva), **Equipar** (armas) e **Largar**
  (cai no chão e dá para repegar com `E`). Painéis usáveis no toque; o
  jogo continua em tempo real com painel aberto (saquear com zumbi por
  perto é risco, como deve ser). `Esc`/`E`/`I` fecham.
- **Armas do chão**: o jogador começa **só com o taco**. Faca (2ª casa),
  machado (floresta), pistola (mercado, vem com o pente cheio) e caixa de
  munição (+12 de reserva) são pegáveis com `E` e entram na mochila/
  arsenal, equipando na hora. Troca `1-4`/`Q`/`⇄` só entre armas possuídas;
  HUD mostra arma, munição, zumbis restantes e peso da mochila.
- **Ícones que faltavam** (lata, barra de cereal, garrafa de água,
  curativo, balas, mochila) desenhados por código em pixel art na paleta
  das imagens (contorno escuro, cores chapadas) — sem emoji nem imagem
  externa. Armas usam os sprites originais do Rodrigo.
- **Sons novos** gerados via WebAudio: remexer/pegar, pegar arma, comer/
  usar curativo.

Tudo das Etapas 1–2 foi mantido: mapa, portas com barulho, paredes
transparentes, IA dos zumbis (visão/audição/grupo), combate, HUD de
vida/arma/munição/zumbis, tela de morte, joystick/botões, noite-prévia
(`N`), boot resiliente com status visível e sprites via Image/addImage
(loader do Phaser continua fora).

## Fora do escopo (Etapas 4–5)

Fome/sede/cansaço/sono, ferimentos/sangramento/infecção, noite completa,
barricadas/base, morte permanente e salvamento. Por isso comer/beber/
curativo restaura vida diretamente nesta etapa.

## Controles

- **PC:** `WASD`/setas andam · mouse mira · **clique** (ou espaço)
  ataca/atira · `E` saqueia/pega/interage · `I` mochila · `1-4`/`Q` troca
  de arma (só as possuídas) · `R` recarrega · `N` noite-prévia · `Esc`
  fecha painéis
- **Celular:** joystick anda · botão vermelho ⚔ ataca com mira automática ·
  `E` saqueia/pega · `I` mochila · `⇄` troca de arma

## Teste

`node --check js/main.js` OK. `?autotest=1` cobre Etapas 1–2 (mover,
colisão, porta, perseguição, melee, tiro, dano) e a Etapa 3: começa só
com taco, saquear móvel rende item e esvazia o móvel, peso limita a
mochila e deixa lento, pegar a faca do chão habilita a troca, curativo
restaura vida, largar e repegar item. Resultado em `AUTOTEST {...}` no
`#test-result`/console. **Teste no navegador real pendente**: trocar a
fonte do GitHub Pages para `etapa3-saque-inventario` e jogar (menu
"Pronto!", saquear, mochila, pegar arma) antes de entregar como pronto.
