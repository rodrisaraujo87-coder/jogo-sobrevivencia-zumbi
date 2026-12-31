# Etapa 2 — zumbis e combate

Autorizada por Rodrigo em 2026-12-31 ("Começa a Etapa 2: zumbis e combate"),
depois de testar e aprovar a Etapa 1 (PR #1 mergeado na main, c33e3fd).
Branch: `etapa2-zumbis-combate`, a partir da main. **Não mergear** antes do
teste/aprovação dele (regra: uma etapa por vez).

## O que entrou

- **Zumbis com IA**: enxergam num cone de visão (~5,5 casas, ~65° para cada
  lado, com linha de visão bloqueada por parede/móvel), perdem o jogador
  depois de ~4s sem ver e investigam o último lugar; ouvem barulho — tiro
  atrai num raio de 14 casas, golpe corpo a corpo 3,5, passos 2,8, porta —
  e andam em grupo com separação simples (sem empilhar). Perseguem com a
  mesma colisão do jogador e desvio básico (tenta direto, perpendiculares,
  desliza). Atacam de perto com cooldown de ~0,95s tirando 9 de vida.
  Cada tipo tem vida/velocidade próprios (gordo lento e tanque, magro rápido).
- **Combate**: taco (20 dano, alcance 1,4), faca (13, rápida), machado
  (36, lento) e pistola (48, alcance 9,5, pente 8 + 16 de reserva, `R`
  recarrega em 0,9s). Caixa de munição no mercado dá +12 de reserva ao
  interagir com `E`. Zumbi pisca branco ao apanhar, leva empurrão, cai como
  corpo (sprite corpo-morto) e some devagar depois de 25s.
- **Controles**: PC — clique ataca/atira mirando no mouse, `1-4`/`Q` troca
  de arma, espaço também ataca. Celular — botão vermelho ⚔ ataca com mira
  automática no zumbi mais próximo, `⇄` troca de arma, além de joystick/E/I.
- **HUD**: barra de vida, arma atual com munição e zumbis restantes.
  Dano no jogador tem flash vermelho + tremida de câmera.
- **Morte do jogador**: tela "VOCÊ MORREU" com botão de tentar de novo
  (recarrega já jogando). Morte permanente e salvamento são a Etapa 5.
- **Sons** gerados via WebAudio (tiro, golpe, dano, recarga), sem arquivos
  externos, inicializados só no clique em Jogar — boot continua resiliente
  (CDN reserva, Canvas, status visível, sprites via Image/addImage).

Tudo da Etapa 1 foi mantido: mapa, portas, paredes transparentes,
inventário-prévia (`I`), noite-prévia (`N`), joystick.

## Fora do escopo (Etapas 3–5)

Saque/inventário com peso, fome/sede/cansaço/sono, ferimentos/sangramento/
curativo/infecção, noite completa, barricadas/base, morte permanente e
salvamento. O jogador já começa com as 4 armas; pegar do chão é a Etapa 3.

## Teste

`?autotest=1` cobre a Etapa 1 (mover, colisão, porta, entrar na casa) e a
Etapa 2: zumbi enxerga e persegue (distância diminui), machado mata, tiro
gasta munição e mata, zumbi colado tira vida do jogador. Resultado em
`AUTOTEST {...}` no `#test-result`/console.
