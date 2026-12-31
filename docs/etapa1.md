# Etapa 1 — imagens, mapa e movimento

Registro do que foi feito, das adaptações e do que falta para as próximas
etapas. Escopo entregue: **só a Etapa 1** (aguardando aprovação do Rodrigo
antes da Etapa 2; não mergear ainda).

## Imagens: conferência

As 24 imagens (JPG 1024×1024, fundo branco) foram abertas uma a uma:
**todas abriram, nenhuma faltou e nenhuma falhou.** A lista completa, com o
uso de cada uma no jogo, está no `README.md`.

## Processamento das imagens

1. **Fundo branco removido por flood-fill a partir das bordas**: só sai o
   branco conectado à borda da imagem, então os brancos internos ficam
   (geladeira, reboco das paredes, jaleco do zumbi médico). Bolsões de branco
   puro fechados pelo desenho (entre os galhos da árvore, no guarda-mato da
   pistola, entre braço e corpo) também foram removidos, e a franja clara do
   JPEG foi suavizada para não deixar halo.
2. **Recorte** na caixa do desenho e **redimensionamento** proporcional
   (personagens ~224px de altura no arquivo; armas ~176px de largura).
3. **Tiles de chão** (grama, asfalto, madeira): recortada só a **face
   superior em losango**, sem as laterais de terra do bloco, para o chão
   isométrico encaixar casa a casa (losango 2:1, exibido a 128×64).
4. **Paleta de 160 cores** por sprite: a identidade pixel art se mantém e o
   total cai de ~1,27 MB para ~282 KB.
5. Os sprites processados vão **embutidos como data URIs base64** em
   `js/assets.js` (~377 KB), porque o envio ao GitHub pelo conector aceita só
   arquivos UTF-8, sem binários. Os PNGs processados também ficam guardados
   localmente (`sprites-processados/`) para conferência.

## Mapa e movimento

- Grade isométrica 28×28, ruas de asfalto cruzando no meio, grama com
  variação de tom/espelho, floresta de árvores mortas a sudoeste (e algumas
  a nordeste), 2 casas e 1 mercado.
- **Paredes** são segmentos de 2 casas. O sprite da parede só existe numa
  orientação (diagonal descendo para a direita); nos lados oeste/leste ele é
  **espelhado**, o que dá a outra diagonal. A porta ocupa um segmento inteiro
  (2 casas) para o desenho da porta alinhar com a passagem.
- **Profundidade** ordenada por `x+y` da grade: o personagem passa atrás e na
  frente de paredes, árvores, carro e móveis corretamente.
- **Paredes da frente** (sul e leste) ficam transparentes quando o jogador
  está dentro do prédio, para enxergar o interior (não há telhado ainda).
- **Porta aberta**: sem imagem de porta aberta, o segmento fica quase
  transparente ao abrir e volta ao fechar. Só bloqueia fechada.
- **Colisão** por círculo contra as casas sólidas da grade (paredes, janela,
  árvores, carro 2×2, móveis, NPC, zumbis e bordas), com movimento separado
  por eixo para deslizar ao longo das paredes.
- **Movimento** em eixos de tela (W sobe na tela etc.), convertido para a
  grade isométrica; balanço (bob) e leve inclinação ao andar, espelho pela
  direção e pelo mouse parado, sombra elíptica nos pés, câmera seguindo com
  limites do mapa e zoom menor no celular em retrato.
- **Zumbis e NPC** parados, balançando e espelhando de tempos em tempos
  (prévia visual). Sem perseguição, ataque ou combate — Etapa 2.
- **E** perto de porta/móvel/item/NPC/corpo/carro mostra o prompt e interage
  (móvel e item avisam que o saque é a Etapa 3). **I** abre a prévia do
  inventário com os ícones das armas e da munição. **N** mostra uma prévia
  visual de noite (o ciclo completo é a Etapa 5).
- Celular: joystick virtual esquerdo (arrastar) e botões E/I à direita, sem
  rolar a página. A tela usa o modo RESIZE do Phaser (tela inteira também em
  retrato; revisão de 31/12 corrigiu o FIT 1280×720, que viraria uma faixa
  pequena deitada no celular em pé, e a porta aberta das paredes da frente,
  que voltava a ficar opaca sozinha).

## Testes feitos

- Sintaxe do `js/main.js` conferida (`node --check`) e os 24 data URIs do
  `js/assets.js` decodificados e validados como PNG; todos os 24 sprites são
  referenciados no código.
- Lógica do mapa replicada e testada por busca em largura: com as portas
  fechadas nenhum interior é alcançável; com as portas abertas **todas** as
  casas livres do mapa (683) são alcançáveis, incluindo interiores e itens.
- Prévia visual do mapa renderizada com a mesma matemática isométrica e os
  mesmos tamanhos do jogo (início, casa, mercado e retrato de celular),
  conferida visualmente: sem fundo branco, escala coerente, chão encaixado,
  profundidade certa. As prévias ficam em `testes/` na cópia local (fora do
  envio ao GitHub).
- O jogo tem um modo de autoteste embutido (`index.html?autotest=1`) que
  simula andar, colisão, abrir a porta com E e entrar na casa, escrevendo o
  resultado na página. **Pendente:** rodar esse autoteste e os screenshots
  num navegador de verdade — a instalação do Playwright/Chromium headless
  ficou aguardando aprovação nesta sessão e o Chromium local não inicia sem
  a política de domínios do ambiente. Rodar antes de considerar a etapa
  validada no navegador.

## Imagens que faltam (para as próximas etapas)

- Frames de animação (andar/atacar) do sobrevivente e dos zumbis — hoje o
  movimento é balanço + espelho do sprite parado.
- Parede na outra orientação desenhada (hoje é o mesmo sprite espelhado) e
  porta aberta / janela aberta ou quebrada de vez.
- Telhado das casas e do mercado.
- Cama, mesa, cadeira, fogão/pia e prateleiras de mercado.
- Ícones de comida, água, curativo, remédio e mochila (Etapas 3 e 4).
- Barricada de tábuas, cerca e portão (Etapa 5).

## Próximas etapas (não feitas agora)

2. Zumbis e combate · 3. Saque e inventário · 4. Necessidades e ferimentos ·
5. Noite, base e salvamento. Cada uma só depois da aprovação da anterior.
