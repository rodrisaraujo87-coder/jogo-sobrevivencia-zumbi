// TERRA MORTA — Etapa 3: saque e inventário (sobre Etapas 1-2 aprovadas).
// Sobrevivência zumbi estilo Project Zomboid, com nome, mapa e arte próprios
// (as 24 imagens do Rodrigo, embutidas em js/assets.js).
//
// Zumbis enxergam, ouvem, perseguem em grupo e atacam; jogador saqueia
// móveis, carrega mochila com peso e pega armas do chão. Necessidades,
// noite completa, base e salvamento entram nas Etapas 4-5, nesta ordem:
//   1) imagens, mapa e movimento   2) zumbis e combate
//   3) saque e inventário          4) necessidades e ferimentos
//   5) noite, base e salvamento

'use strict';

// ---------------------------------------------------------------- constantes
const TILE_W = 128;          // largura do losango isométrico na tela
const TILE_H = 64;           // altura do losango (proporção 2:1)
const MAP = 28;              // grade 28x28
const PLAYER_SPEED = 3.4;    // casas por segundo
const PLAYER_RADIUS = 0.30;  // raio de colisão, em casas
const params = new URLSearchParams(location.search);

// Grade -> tela. +x desce para a direita, +y desce para a esquerda.
function iso(x, y) {
  return { x: (x - y) * (TILE_W / 2), y: (x + y) * (TILE_H / 2) };
}
// Profundidade: quem está mais "para baixo" no mapa (x+y maior) fica na frente.
function depthOf(x, y, layer = 0) {
  return 100 + (x + y) * 10 + layer;
}

// ------------------------------------------------------------------- o mapa
// Prédios: retângulo de piso de madeira com paredes no perímetro.
// A porta ocupa um segmento de 2 casas (o sprite da porta é um segmento).
const BUILDINGS = [
  { name: 'Casa', x0: 3, y0: 3, x1: 10, y1: 8,
    door: { side: 'S', at: 5 }, windows: [{ side: 'N', at: 5 }, { side: 'W', at: 5 }] },
  { name: 'Casa', x0: 18, y0: 3, x1: 23, y1: 8,
    door: { side: 'S', at: 20 }, windows: [{ side: 'N', at: 20 }] },
  { name: 'Mercado', x0: 18, y0: 17, x1: 25, y1: 24,
    door: { side: 'W', at: 19 }, windows: [{ side: 'N', at: 19 }, { side: 'N', at: 23 }] },
];
const TREES = [
  [1, 19], [3, 18], [5, 20], [2, 22], [4, 24], [1, 25], [6, 23], [3, 27],
  [6, 26], [0, 21], [5, 17], [25, 1], [27, 3], [24, 4], [26, 6], [2, 11], [25, 11],
];
const FURNITURE = [ // [sprite, x, y, rótulo]
  ['armario', 4, 4, 'Armário'], ['geladeira', 8, 4, 'Geladeira'],
  ['armario', 19, 4, 'Armário'],
  ['geladeira', 19, 18, 'Geladeira do mercado'], ['geladeira', 20, 18, 'Geladeira do mercado'],
  ['armario', 22, 18, 'Prateleira do mercado'], ['armario', 19, 21, 'Prateleira do mercado'],
];
const ITEMS = [ // [sprite, x, y, rótulo]
  ['taco', 7, 6, 'Taco de beisebol'], ['faca', 21, 6, 'Faca'],
  ['machado', 4, 21, 'Machado'], ['pistola', 21, 22, 'Pistola'],
  ['municao', 22, 20, 'Caixa de munição'],
];
const ZOMBIES = [ // [sprite, x, y, vida, velocidade]
  ['zumbi-homem', 16, 11, 90, 1.55], ['zumbi-mulher', 8, 19, 80, 1.65],
  ['zumbi-gordo', 21, 12, 150, 1.12], ['zumbi-magro', 6, 21, 70, 1.95],
  ['zumbi-policial', 15, 19, 115, 1.5], ['zumbi-medico', 24, 9, 95, 1.45],
];
// Armas (Etapa 2); na Etapa 3 começam no chão, só o taco vem na mão.
const WEAPONS = [
  { id: 'taco',    name: 'Taco',    type: 'melee', dmg: 20, range: 1.4,  cd: 430 },
  { id: 'faca',    name: 'Faca',    type: 'melee', dmg: 13, range: 1.1,  cd: 260 },
  { id: 'machado', name: 'Machado', type: 'melee', dmg: 36, range: 1.3,  cd: 780 },
  { id: 'pistola', name: 'Pistola', type: 'gun',   dmg: 48, range: 9.5,  cd: 400 },
];
const MAG_SIZE = 8;
// Etapa 3: itens da mochila. Comer/beber/curativo restaura vida por
// enquanto (fome/sede de verdade são a Etapa 4).
const ITEM_DEFS = {
  lata:     { name: 'Lata de comida',   weight: 0.5, heal: 12, icon: 'icon-lata' },
  barra:    { name: 'Barra de cereal',  weight: 0.2, heal: 6,  icon: 'icon-barra' },
  agua:     { name: 'Garrafa de água',  weight: 0.6, heal: 8,  icon: 'icon-agua' },
  curativo: { name: 'Curativo',         weight: 0.3, heal: 35, icon: 'icon-curativo' },
  balas:    { name: 'Munição (6 balas)', weight: 0.4, ammo: 6, icon: 'icon-balas' },
  taco:     { name: 'Taco',    weight: 1.2, weapon: 0, icon: 'taco' },
  faca:     { name: 'Faca',    weight: 0.4, weapon: 1, icon: 'faca' },
  machado:  { name: 'Machado', weight: 2.0, weapon: 2, icon: 'machado' },
  pistola:  { name: 'Pistola', weight: 1.0, weapon: 3, icon: 'pistola' },
};
const BAG_CAPACITY = 12;   // kg; acima disso não pega mais nada
const BAG_COMFORT = 8;     // acima disso o peso começa a deixar lento
const NPC = { sprite: 'sobrevivente-mulher', x: 7, y: 10 };
const CAR = { x: 13.5, y: 9.5 };
const CORPSE = { x: 10, y: 17 };

// --------------------------------------------------------------------- cena
class GameScene extends Phaser.Scene {
  constructor() {
    super('game');
    this.playing = false;
    this.keysDown = new Set();
    this.joy = { x: 0, y: 0 };
    this.blocked = new Set();     // casas sólidas "x,y"
    this.doors = [];              // {tiles:[[x,y],[x,y]], open, sprite, label}
    this.interactables = [];      // {x, y, label, action}
    this.actors = [];             // NPC + zumbis (balanço/espelho)
    this.frontWalls = [];         // paredes da frente (somem com jogador dentro)
    this.near = null;             // interagível mais próximo
    this.mouseWorld = null;
    this.walkTime = 0;
    // Etapa 2
    this.zombies = [];
    this.hp = 100; this.maxHp = 100;
    this.weaponIdx = 0;
    this.ammo = 0; this.reserve = 0; // pistola do mercado vem com pente cheio
    // Etapa 3: começa só com o taco; o resto pega do chão/saqueia.
    this.bag = { taco: 1 };
    this.furniture = [];   // móveis saqueáveis {key,x,y,label,spr,loot,looted}
    this.groundItems = []; // itens largados/pegáveis no chão
    this.lootOpen = null;  // móvel com painel de saque aberto
    this.iconUrls = {};    // ícones gerados por código (data URL p/ DOM)
    this.lastAttack = 0; this.reloadingUntil = 0;
    this.dead = false;
    this.noiseTimer = 0;
    this.audioCtx = null;
  }

  preload() {
    // Sprites são data URIs embutidas: carregar via Image + addImage,
    // sem o loader do Phaser (que pode travar com data URI em alguns
    // navegadores e nunca chamar o create).
    if (window.__bootStatus) window.__bootStatus('Carregando as imagens…');
  }

  create() {
    const entries = Object.entries(window.SPRITES);
    let done = 0;
    const jobs = entries.map(([key, uri]) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (!this.textures.exists(key)) this.textures.addImage(key, img);
        done += 1;
        if (window.__bootStatus) window.__bootStatus('Carregando as imagens… ' + done + '/' + entries.length);
        resolve();
      };
      img.onerror = () => { done += 1; resolve(); };
      img.src = uri;
    }));
    Promise.all(jobs).then(() => this.buildAll());
  }

  buildAll() {
    this.makeShadowTexture();
    this.makeIconTextures();
    this.buildGround();
    this.buildBuildings();
    this.buildProps();
    this.buildActors();
    this.buildPlayer();
    this.setupCamera();
    this.setupInput();
    this.setupHud();
    window.TERRA_MORTA = { scene: this }; // gancho para testes automatizados
    if (window.__bootStatus) window.__bootStatus('Pronto! Toque em Jogar.');
    if (params.has('shot') || params.has('autotest') || params.has('play') || window.__playQueued) this.startGame(true);
    if (params.has('autotest')) this.runAutotest();
  }

  // ------------------------------------------------------------- construção
  makeShadowTexture() {
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x000000, 0.32);
    g.fillEllipse(32, 12, 62, 22);
    g.generateTexture('sombra', 64, 24);
    g.destroy();
  }

  shadow(x, y, scale = 1, layer = -1) {
    const p = iso(x, y);
    return this.add.image(p.x, p.y + 6, 'sombra')
      .setScale(scale).setDepth(depthOf(x, y, layer));
  }

  groundType(x, y) {
    for (const b of BUILDINGS) {
      if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return 'tile-madeira';
    }
    if (x === 13 || x === 14 || y === 13 || y === 14) return 'tile-asfalto';
    return 'tile-grama';
  }

  buildGround() {
    // Variação determinística de tom/espelho para o chão não parecer carimbo.
    const rand = (x, y) => {
      const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return n - Math.floor(n);
    };
    for (let y = 0; y < MAP; y++) {
      for (let x = 0; x < MAP; x++) {
        const p = iso(x, y);
        const type = this.groundType(x, y);
        const tile = this.add.image(p.x, p.y, type)
          .setDisplaySize(TILE_W + 2, TILE_H + 1) // +2px evita frestas
          .setDepth(x + y);
        if (type === 'tile-asfalto' && rand(x, y) > 0.5) tile.setFlipX(true);
        if (type === 'tile-grama') {
          if (rand(x, y) > 0.5) tile.setFlipX(true);
          const tone = 0.92 + rand(y, x) * 0.14;
          tile.setTint(Phaser.Display.Color.GetColor(
            Math.min(255, 255 * tone), Math.min(255, 255 * tone), Math.min(255, 245 * tone)));
        }
      }
    }
  }

  // Segmentos de parede de 2 casas ao redor de cada prédio.
  // Lado N/S usa o sprite como veio; lado W/E usa espelhado (outra diagonal).
  buildBuildings() {
    for (const b of BUILDINGS) {
      const sides = [
        { side: 'N', front: false, fixed: b.y0, from: b.x0, to: b.x1, horiz: true },
        { side: 'S', front: true, fixed: b.y1, from: b.x0, to: b.x1, horiz: true },
        { side: 'W', front: false, fixed: b.x0, from: b.y0, to: b.y1, horiz: false },
        { side: 'E', front: true, fixed: b.x1, from: b.y0, to: b.y1, horiz: false },
      ];
      for (const s of sides) {
        for (let at = s.from; at < s.to; at += 2) {
          const tiles = s.horiz ? [[at, s.fixed], [at + 1, s.fixed]]
                                : [[s.fixed, at], [s.fixed, at + 1]];
          const mid = s.horiz ? { x: at + 0.5, y: s.fixed } : { x: s.fixed, y: at + 0.5 };
          let key = 'parede';
          let door = null;
          if (b.door.side === s.side && b.door.at === at) key = 'parede-porta';
          if (b.windows.some(w => w.side === s.side && w.at === at)) key = 'parede-janela';
          const p = iso(mid.x, mid.y);
          const spr = this.add.image(p.x, p.y + 20, key)
            .setOrigin(0.5, 0.92)
            .setDisplaySize(152, 194)
            .setFlipX(!s.horiz)
            .setDepth(depthOf(mid.x, mid.y));
          if (key === 'parede-porta') {
            door = { tiles, open: false, sprite: spr, x: mid.x, y: mid.y, name: b.name };
            this.doors.push(door);
            this.interactables.push({
              x: mid.x, y: mid.y, door,
              label: () => (door.open ? 'Fechar a porta' : `Abrir a porta (${b.name.toLowerCase()})`),
              action: () => this.toggleDoor(door),
            });
          } else {
            for (const [tx, ty] of tiles) this.blocked.add(tx + ',' + ty);
          }
          if (s.front) this.frontWalls.push({ sprite: spr, building: b, door });
        }
      }
    }
  }

  toggleDoor(door) {
    door.open = !door.open;
    // Porta aberta: sprite some de leve (sem frame de porta aberta nas imagens).
    this.tweens.add({
      targets: door.sprite, alpha: door.open ? 0.12 : 1, duration: 220,
    });
    this.toast(door.open ? 'Porta aberta.' : 'Porta fechada.');
    if (this.zombies) this.emitNoise(door.x, door.y, 4); // porta range e atrai
  }

  buildProps() {
    for (const [x, y] of TREES) {
      this.shadow(x, y, 1.5);
      const p = iso(x, y);
      this.add.image(p.x, p.y + 8, 'arvore')
        .setOrigin(0.5, 0.96).setDisplaySize(150, 194)
        .setFlipX((x + y) % 2 === 0)
        .setDepth(depthOf(x, y));
      this.blocked.add(x + ',' + y);
    }
    // Carro abandonado na rua (bloqueia 2x2).
    this.shadow(CAR.x, CAR.y, 3.4);
    const cp = iso(CAR.x, CAR.y);
    this.add.image(cp.x, cp.y + 10, 'carro')
      .setOrigin(0.5, 0.82).setDisplaySize(292, 193)
      .setDepth(depthOf(CAR.x, CAR.y));
    for (const [x, y] of [[13, 9], [14, 9], [13, 10], [14, 10]]) this.blocked.add(x + ',' + y);
    this.interactables.push({
      x: CAR.x, y: CAR.y, label: () => 'Carro abandonado',
      action: () => this.toast('Tanque vazio e vidros quebrados. Saquear veículos chega em etapa futura.'),
    });
    // Corpo morto no chão (não bloqueia).
    const bp = iso(CORPSE.x, CORPSE.y);
    this.add.image(bp.x, bp.y, 'corpo-morto')
      .setDisplaySize(168, 78).setDepth(depthOf(CORPSE.x, CORPSE.y, -2));
    this.interactables.push({
      x: CORPSE.x, y: CORPSE.y, label: () => 'Corpo no chão',
      action: () => this.toast('Alguém não teve sorte. Nada de útil nos bolsos.'),
    });
    // Móveis saqueáveis (Etapa 3): loot determinístico por móvel.
    FURNITURE.forEach(([key, x, y, label], idx) => {
      this.shadow(x, y, 1.1);
      const p = iso(x, y);
      const spr = this.add.image(p.x, p.y + 8, key)
        .setOrigin(0.5, 0.94).setDisplaySize(key === 'armario' ? 74 : 76, 128)
        .setDepth(depthOf(x, y));
      this.blocked.add(x + ',' + y);
      const furn = { key, x, y, label, spr, loot: this.rollLoot(key, label, idx), looted: false };
      this.furniture.push(furn);
      this.interactables.push({
        x, y, furn,
        label: () => furn.loot.length ? `Saquear ${label.toLowerCase()}` : `${label} (vazio)`,
        action: () => this.openLoot(furn),
      });
    });
    // Armas e caixa de munição no chão: pegáveis com E (Etapa 3).
    for (const [key, x, y, label] of ITEMS) {
      this.spawnGroundItem(key === 'municao' ? 'caixa-municao' : key, x, y, 1, label);
    }
  }

  buildActors() {
    const addActor = (key, x, y, isNpc) => {
      const sh = this.shadow(x, y, 0.95);
      const p = iso(x, y);
      const spr = this.add.image(p.x, p.y + 4, key)
        .setOrigin(0.5, 0.94).setDisplaySize(62, 118)
        .setDepth(depthOf(x, y));
      this.blocked.add(x + ',' + y);
      this.actors.push({ spr, sh, x, y, baseY: p.y + 4, phase: Math.random() * 6.28, isNpc });
      return spr;
    };
    addActor(NPC.sprite, NPC.x, NPC.y, true);
    this.interactables.push({
      x: NPC.x, y: NPC.y, label: () => 'Falar com a sobrevivente',
      action: () => this.toast('“Não fica parado na rua… eles ouvem.” (diálogos em etapa futura)'),
    });
    for (const [key, x, y, hp, speed] of ZOMBIES) {
      const sh = this.shadow(x, y, 0.95);
      const p = iso(x, y);
      const spr = this.add.image(p.x, p.y + 4, key)
        .setOrigin(0.5, 0.94).setDisplaySize(62, 118)
        .setDepth(depthOf(x, y));
      this.zombies.push({
        spr, sh, key, x, y, spawnX: x, spawnY: y, hp, maxHp: hp, speed,
        state: 'wander', faceX: 0, faceY: 1, // olhando p/ baixo: não aggam no spawn
        targetX: x, targetY: y, lastSeenX: x, lastSeenY: y, loseTimer: 0,
        wanderTimer: Math.random() * 2, attackCd: 0, flashUntil: 0,
        phase: Math.random() * 6.28, dead: false, deadAt: 0,
      });
    }
  }

  buildPlayer() {
    const startX = Number(params.get('x') ?? 11);
    const startY = Number(params.get('y') ?? 16);
    this.player = { x: startX, y: startY, flip: false };
    this.playerShadow = this.shadow(startX, startY, 0.95);
    const p = iso(startX, startY);
    this.playerSpr = this.add.image(p.x, p.y + 4, 'sobrevivente')
      .setOrigin(0.5, 0.94).setDisplaySize(56, 118)
      .setDepth(depthOf(startX, startY));
  }

  setupCamera() {
    const cam = this.cameras.main;
    cam.setBackgroundColor('#3d4a30');
    const corners = [iso(0, 0), iso(MAP - 1, 0), iso(0, MAP - 1), iso(MAP - 1, MAP - 1)];
    const minX = Math.min(...corners.map(c => c.x)) - 220;
    const maxX = Math.max(...corners.map(c => c.x)) + 220;
    const maxY = Math.max(...corners.map(c => c.y)) + 160;
    cam.setBounds(minX, -260, maxX - minX, maxY + 260);
    cam.startFollow(this.playerSpr, true, 0.12, 0.12);
    this.applyZoom();
    this.scale.on('resize', (gameSize) => {
      // Modo RESIZE: a câmera acompanha o tamanho real da tela (celular
      // em retrato usa a tela inteira, sem faixa pequena no meio).
      this.cameras.resize(gameSize.width, gameSize.height);
      this.applyZoom();
    });
  }

  applyZoom() {
    const { width, height } = this.scale;
    // Celular em retrato enxerga um pouco mais longe; paisagem baixa também.
    const zoom = width < height ? 0.72 : (height < 500 ? 0.8 : 1);
    this.cameras.main.setZoom(zoom);
  }

  // ---------------------------------------------------------------- entrada
  setupInput() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (e.repeat) return;
      this.keysDown.add(k);
      if (!this.playing && (k === 'enter' || k === ' ')) this.startGame();
      else if (this.playing && k === ' ') this.attack();
      else if (this.playing && ['1', '2', '3', '4'].includes(k)) this.equip(Number(k) - 1);
      else if (this.playing && k === 'q') this.cycleWeapon();
      else if (this.playing && k === 'r') this.reload();
      else if (this.playing && k === 'e') this.interact();
      else if (this.playing && k === 'i') this.toggleInventory();
      else if (this.playing && k === 'n') document.getElementById('night').classList.toggle('hidden');
      else if (k === 'escape') { this.toggleInventory(false); this.closeLoot(); }
    });
    window.addEventListener('keyup', (e) => this.keysDown.delete(e.key.toLowerCase()));
    this.input.on('pointermove', (pointer) => {
      this.mouseWorld = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    });
    document.getElementById('btn-play').addEventListener('click', () => this.startGame());
    document.getElementById('btn-restart').addEventListener('click', () => {
      location.href = location.pathname + '?play=1';
    });
    this.input.on('pointerdown', (pointer) => {
      if (this.playing && pointer.pointerType !== 'touch') this.attack();
    });
    document.getElementById('inv-close').addEventListener('click', () => this.toggleInventory(false));
    document.getElementById('loot-close').addEventListener('click', () => this.closeLoot());
    document.getElementById('loot-all').addEventListener('click', () => this.takeAllLoot());
    document.getElementById('btn-e').addEventListener('touchstart', (e) => {
      e.preventDefault(); if (this.playing) this.interact();
    }, { passive: false });
    document.getElementById('btn-i').addEventListener('touchstart', (e) => {
      e.preventDefault(); if (this.playing) this.toggleInventory();
    }, { passive: false });
    const atk = document.getElementById('btn-atk');
    atk.addEventListener('touchstart', (e) => {
      e.preventDefault(); if (this.playing) this.attack();
    }, { passive: false });
    document.getElementById('btn-troca').addEventListener('touchstart', (e) => {
      e.preventDefault(); if (this.playing) this.cycleWeapon();
    }, { passive: false });
    this.setupJoystick();
    this.isTouch = 'ontouchstart' in window || innerWidth < 820;
    if (this.isTouch) {
      document.getElementById('joystick').classList.remove('hidden');
      document.getElementById('touch-buttons').classList.remove('hidden');
    }
  }

  setupJoystick() {
    const base = document.getElementById('joystick');
    const knob = document.getElementById('joy-knob');
    let activeId = null;
    const setKnob = (dx, dy) => {
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    };
    const move = (touch) => {
      const r = base.getBoundingClientRect();
      let dx = touch.clientX - (r.left + r.width / 2);
      let dy = touch.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy);
      const max = r.width / 2 - 8;
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      setKnob(dx, dy);
      this.joy.x = dx / max;
      this.joy.y = dy / max;
    };
    base.addEventListener('touchstart', (e) => {
      e.preventDefault();
      activeId = e.changedTouches[0].identifier;
      move(e.changedTouches[0]);
    }, { passive: false });
    base.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === activeId) move(t);
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === activeId) {
          activeId = null; this.joy.x = 0; this.joy.y = 0; setKnob(0, 0);
        }
      }
    };
    base.addEventListener('touchend', end);
    base.addEventListener('touchcancel', end);
  }

  setupHud() {
    const invIcon = document.getElementById('inv-icon');
    if (invIcon && this.iconUrls['icon-mochila']) invIcon.src = this.iconUrls['icon-mochila'];
    this.fpsEl = document.getElementById('hud-fps');
    this.pesoEl = document.getElementById('hud-peso');
    this.hpBarEl = document.getElementById('hud-vida-fill');
    this.hpTextEl = document.getElementById('hud-vida-texto');
    this.weaponEl = document.getElementById('hud-arma');
    this.updateCombatHud();
    this.renderInventory();
    this.promptEl = document.getElementById('prompt');
    this.toastEl = document.getElementById('toast');
    this.toastTimer = null;
    setInterval(() => {
      this.fpsEl.textContent = Math.round(this.game.loop.actualFps) + ' FPS';
    }, 500);
  }

  startGame(skipMenu = false) {
    if (this.playing) return;
    this.playing = true;
    document.getElementById('menu').classList.add('hidden');
    this.initAudio(); // só após gesto do jogador: não trava o boot
    if (!skipMenu) this.toast(this.isTouch
      ? 'Você só tem o taco. Saqueie móveis com E e pegue armas do chão!'
      : 'Você só tem o taco. Saqueie móveis com E, pegue armas do chão, I abre a mochila.');
  }

  // ------------------------------------------------------------ combate
  weapon() { return WEAPONS[this.weaponIdx]; }

  ownsWeapon(idx) { return (this.bag[WEAPONS[idx].id] || 0) > 0; }

  cycleWeapon() {
    for (let i = 1; i <= WEAPONS.length; i++) {
      const idx = (this.weaponIdx + i) % WEAPONS.length;
      if (this.ownsWeapon(idx)) { this.equip(idx); return; }
    }
    this.toast('Você só tem o ' + this.weapon().name.toLowerCase() + ' por enquanto.');
  }

  equip(idx) {
    if (!this.ownsWeapon(idx)) {
      this.toast('Você ainda não tem ' + WEAPONS[idx].name.toLowerCase() + '. Procure no mapa e saqueie!');
      return;
    }
    this.weaponIdx = idx;
    this.updateCombatHud();
    this.toast('Arma: ' + this.weapon().name +
      (this.weapon().type === 'gun' ? ` (${this.ammo}/${this.reserve})` : ''));
    this.playSound('click');
  }

  updateCombatHud() {
    if (!this.hpBarEl) return;
    const pct = Math.max(0, Math.round(this.hp / this.maxHp * 100));
    this.hpBarEl.style.width = pct + '%';
    this.hpBarEl.style.background = pct > 50 ? '#7da453' : (pct > 25 ? '#c9a13b' : '#b03a2e');
    this.hpTextEl.textContent = 'Vida ' + Math.max(0, Math.ceil(this.hp));
    const w = this.weapon();
    const alive = this.zombies.filter(z => !z.dead).length;
    this.weaponEl.textContent = w.name +
      (w.type === 'gun' ? ` · ${this.ammo}/${this.reserve} balas` : '') +
      ` · zumbis: ${alive}`;
    if (this.pesoEl) {
      const kg = this.bagWeight();
      this.pesoEl.textContent = `Mochila ${kg.toFixed(1)}/${BAG_CAPACITY} kg` +
        (kg > BAG_COMFORT ? ' · pesado, você está lento!' : '');
      this.pesoEl.style.color = kg > BAG_COMFORT ? '#e0a458' : '';
    }
  }

  aimDir() {
    if (this.aimOverride) return this.aimOverride;
    // Celular (ou sem mouse): mira automática no zumbi vivo mais próximo.
    if (this.isTouch || !this.mouseWorld) {
      let best = null; let bd = 1e9;
      for (const z of this.zombies) {
        if (z.dead) continue;
        const d = Math.hypot(z.x - this.player.x, z.y - this.player.y);
        if (d < bd) { bd = d; best = z; }
      }
      if (best && bd < this.weapon().range + 1.5) {
        const d = Math.max(bd, 0.001);
        return { x: (best.x - this.player.x) / d, y: (best.y - this.player.y) / d };
      }
      return { x: this.player.flip ? -1 : 1, y: 0 };
    }
    // Mouse: mundo da tela -> direção na grade isométrica.
    const p = iso(this.player.x, this.player.y);
    const dx = (this.mouseWorld.x - p.x) / (TILE_W / 2);
    const dy = (this.mouseWorld.y - p.y) / (TILE_H / 2);
    let gx = (dx + dy) / 2; let gy = (dy - dx) / 2;
    const len = Math.hypot(gx, gy) || 1;
    return { x: gx / len, y: gy / len };
  }

  emitNoise(x, y, radius) {
    for (const z of this.zombies) {
      if (z.dead || z.state === 'chase') continue;
      if (Math.hypot(z.x - x, z.y - y) <= radius) {
        z.state = 'investigate'; z.targetX = x; z.targetY = y;
      }
    }
  }

  attack() {
    if (!this.playing || this.dead || this.lootOpen) return;
    if (!document.getElementById('inventory').classList.contains('hidden')) return;
    const now = this.time.now;
    const w = this.weapon();
    if (now - this.lastAttack < w.cd || now < this.reloadingUntil) return;
    const aim = this.aimDir();
    this.player.flip = (aim.x - aim.y) < 0; // lado na tela
    if (w.type === 'gun') {
      if (this.ammo <= 0) {
        this.lastAttack = now;
        this.playSound('empty');
        this.toast(this.reserve > 0 ? 'Sem balas no pente! Aperte R para recarregar.'
                                    : 'Sem munição! Saqueie móveis e pegue a caixa no mercado.');
        return;
      }
      this.lastAttack = now;
      this.ammo -= 1;
      this.shoot(aim, w);
      this.emitNoise(this.player.x, this.player.y, 14); // tiro atrai de longe
      this.updateCombatHud();
    } else {
      this.lastAttack = now;
      this.swingVisual(aim, w);
      this.playSound('swing');
      let hitAny = false;
      for (const z of this.zombies) {
        if (z.dead) continue;
        const dx = z.x - this.player.x; const dy = z.y - this.player.y;
        const d = Math.hypot(dx, dy);
        if (d > w.range) continue;
        const dot = d < 0.4 ? 1 : (dx * aim.x + dy * aim.y) / d;
        if (dot < 0.35) continue; // fora do arco do golpe
        hitAny = true;
        this.damageZombie(z, w.dmg, aim, 0.28);
      }
      if (hitAny) { this.playSound('hit'); this.emitNoise(this.player.x, this.player.y, 3.5); }
    }
  }

  shoot(aim, w) {
    this.playSound('shot');
    this.cameras.main.shake(70, 0.0022);
    let hitDist = w.range;
    let hitZombie = null;
    for (let d = 0.3; d <= w.range; d += 0.1) {
      const x = this.player.x + aim.x * d;
      const y = this.player.y + aim.y * d;
      if (this.isBlockedTile(Math.round(x), Math.round(y))) { hitDist = d; break; }
      for (const z of this.zombies) {
        if (!z.dead && Math.hypot(z.x - x, z.y - y) < 0.45) { hitZombie = z; hitDist = d; break; }
      }
      if (hitZombie) break;
    }
    // Traçante + clarão
    const a = iso(this.player.x, this.player.y);
    const b = iso(this.player.x + aim.x * hitDist, this.player.y + aim.y * hitDist);
    const g = this.add.graphics().setDepth(9999);
    g.lineStyle(3, 0xffd98a, 0.95);
    g.lineBetween(a.x, a.y - 62, b.x, b.y - 62);
    g.fillStyle(0xffe9a8, 1); g.fillCircle(a.x + (b.x - a.x) * 0.06, a.y - 62 + (b.y - a.y) * 0.06, 9);
    this.tweens.add({ targets: g, alpha: 0, duration: 130, onComplete: () => g.destroy() });
    if (hitZombie) this.damageZombie(hitZombie, w.dmg, aim, 0.22);
  }

  swingVisual(aim, w) {
    const p = iso(this.player.x, this.player.y);
    const spr = this.add.image(p.x, p.y - 58, w.id)
      .setDisplaySize(64, 64).setDepth(9998);
    const screenAngle = Math.atan2((aim.x + aim.y) * 0.5, (aim.x - aim.y)) ;
    spr.rotation = screenAngle - 1.1;
    this.tweens.add({
      targets: spr, rotation: screenAngle + 1.1, duration: 170,
      onComplete: () => spr.destroy(),
    });
  }

  damageZombie(z, dmg, dir, knock) {
    z.hp -= dmg;
    z.flashUntil = this.time.now + 140;
    z.spr.setTintFill(0xffffff);
    // Empurrão sem atravessar parede
    const nx = z.x + dir.x * knock; const ny = z.y + dir.y * knock;
    if (!this.collides(nx, z.y)) z.x = nx;
    if (!this.collides(z.x, ny)) z.y = ny;
    if (z.hp <= 0 && !z.dead) this.killZombie(z);
    else { z.state = 'chase'; z.lastSeenX = this.player.x; z.lastSeenY = this.player.y; z.loseTimer = 0; }
  }

  killZombie(z) {
    z.dead = true; z.deadAt = this.time.now;
    z.spr.clearTint();
    z.spr.setTexture('corpo-morto');
    z.spr.setOrigin(0.5, 0.5).setDisplaySize(158, 74).setRotation(0);
    z.sh.setVisible(false);
    this.playSound('zdown');
    const alive = this.zombies.filter(o => !o.dead).length;
    this.toast(alive > 0 ? `Zumbi morto! Restam ${alive}.` : 'Todos os zumbis mortos. A cidadezinha é sua… por enquanto.');
    this.updateCombatHud();
  }

  reload() {
    const w = this.weapon();
    if (w.type !== 'gun' || this.ammo >= MAG_SIZE || this.reserve <= 0) return;
    if (this.time.now < this.reloadingUntil) return;
    this.reloadingUntil = this.time.now + 900;
    this.playSound('reload');
    this.toast('Recarregando…');
    this.time.delayedCall(900, () => {
      const take = Math.min(MAG_SIZE - this.ammo, this.reserve);
      this.ammo += take; this.reserve -= take;
      this.updateCombatHud();
      this.toast(`Pente cheio: ${this.ammo}/${this.reserve}.`);
    });
  }

  hurtPlayer(dmg) {
    if (this.dead || !this.playing) return;
    this.hp -= dmg;
    this.playSound('hurt');
    const flash = document.getElementById('hurt-flash');
    flash.classList.remove('hidden');
    setTimeout(() => flash.classList.add('hidden'), 180);
    this.cameras.main.shake(120, 0.0035);
    this.updateCombatHud();
    if (this.hp <= 0) {
      this.hp = 0; this.dead = true; this.playing = false;
      this.playerSpr.setTint(0x8a2f26);
      document.getElementById('death').classList.remove('hidden');
      this.playSound('zdown');
    }
  }

  // ------------------------------------------------------------- zumbis
  lineOfSight(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / 0.25));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.isBlockedTile(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t))) return false;
    }
    return true;
  }

  canSeePlayer(z) {
    const dx = this.player.x - z.x; const dy = this.player.y - z.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 5.5) return false;
    if (dist > 1.6) {
      const dot = (dx * z.faceX + dy * z.faceY) / (dist || 1);
      if (dot < 0.42) return false; // cone de visão ~65° para cada lado
    }
    return this.lineOfSight(z.x, z.y, this.player.x, this.player.y);
  }

  moveZombie(z, tx, ty, speed, dt) {
    let dx = tx - z.x; let dy = ty - z.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.08) return true;
    dx /= dist; dy /= dist;
    // Separação: não empilha um no outro (andam em grupo, sem virar um só)
    for (const o of this.zombies) {
      if (o === z || o.dead) continue;
      const sx = z.x - o.x; const sy = z.y - o.y;
      const sd = Math.hypot(sx, sy);
      if (sd > 0.001 && sd < 0.75) { dx += (sx / sd) * 0.9; dy += (sy / sd) * 0.9; }
    }
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    z.faceX = dx; z.faceY = dy;
    const step = speed * dt;
    // Desvio básico: tenta direto, depois perpendiculares, depois desliza.
    const tries = [[dx, dy], [-dy, dx], [dy, -dx]];
    for (const [mx, my] of tries) {
      const nx = z.x + mx * step; const ny = z.y + my * step;
      if (!this.collides(nx, ny)) { z.x = nx; z.y = ny; return dist < 0.35; }
    }
    if (!this.collides(z.x + dx * step, z.y)) z.x += dx * step;
    else if (!this.collides(z.x, z.y + dy * step)) z.y += dy * step;
    return false;
  }

  updateZombies(time, dt) {
    for (const z of this.zombies) {
      if (z.dead) {
        // Corpo fica no chão e some devagar depois de 25s.
        if (time - z.deadAt > 25000 && z.spr.alpha > 0) {
          z.spr.alpha = Math.max(0, z.spr.alpha - dt * 0.25);
          if (z.spr.alpha === 0) z.spr.setVisible(false);
        }
        continue;
      }
      if (z.flashUntil && time > z.flashUntil) { z.spr.clearTint(); z.flashUntil = 0; }
      z.attackCd -= dt;
      const distPlayer = Math.hypot(this.player.x - z.x, this.player.y - z.y);
      const sees = this.playing && !this.dead && this.canSeePlayer(z);
      if (sees) {
        z.state = 'chase';
        z.lastSeenX = this.player.x; z.lastSeenY = this.player.y; z.loseTimer = 0;
      }
      let moving = false;
      if (z.state === 'chase') {
        if (!sees) {
          z.loseTimer += dt;
          if (z.loseTimer > 4) { z.state = 'investigate'; z.targetX = z.lastSeenX; z.targetY = z.lastSeenY; }
        }
        if (distPlayer > 0.78) { this.moveZombie(z, z.lastSeenX, z.lastSeenY, z.speed, dt); moving = true; }
        else if (this.playing && !this.dead && z.attackCd <= 0) {
          z.attackCd = 0.95;
          z.faceX = (this.player.x - z.x) / (distPlayer || 1);
          z.faceY = (this.player.y - z.y) / (distPlayer || 1);
          this.tweens.add({ targets: z.spr, scaleX: z.spr.scaleX * 1.12, duration: 110, yoyo: true });
          this.hurtPlayer(9);
        }
      } else if (z.state === 'investigate') {
        if (this.moveZombie(z, z.targetX, z.targetY, z.speed * 0.72, dt)) z.state = 'wander';
        moving = true;
      } else { // wander perto de onde nasceu
        z.wanderTimer -= dt;
        if (z.wanderTimer <= 0) {
          z.wanderTimer = 2.5 + Math.random() * 3;
          z.targetX = z.spawnX + (Math.random() * 4 - 2);
          z.targetY = z.spawnY + (Math.random() * 4 - 2);
        }
        if (Math.hypot(z.targetX - z.x, z.targetY - z.y) > 0.3) {
          this.moveZombie(z, z.targetX, z.targetY, 0.42, dt); moving = true;
        }
      }
      // Visual: posição, balanço ao andar, lado que encara, profundidade
      const p = iso(z.x, z.y);
      const bob = moving ? Math.abs(Math.sin(time / 130 + z.phase)) * 4.5
                         : Math.sin(time / 620 + z.phase) * 2.2;
      z.spr.setPosition(p.x, p.y + 4 - bob);
      z.spr.rotation = Math.sin(time / (moving ? 130 : 620) + z.phase) * (moving ? 0.045 : 0.022);
      z.spr.setFlipX((z.faceX - z.faceY) < 0);
      z.spr.setDepth(depthOf(z.x, z.y));
      z.sh.setPosition(p.x, p.y + 6);
      z.sh.setDepth(depthOf(z.x, z.y, -1));
    }
  }

  // --------------------------------------------------------------- sons
  initAudio() {
    if (this.audioCtx) { if (this.audioCtx.resume) this.audioCtx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.audioCtx = new AC();
    } catch (e) { this.audioCtx = null; }
  }

  playSound(kind) {
    const ctx = this.audioCtx;
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      const noise = (dur, freq, vol) => {
        const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
        const src = ctx.createBufferSource(); src.buffer = buf;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(f); f.connect(gain); src.start(t);
      };
      const tone = (freq0, freq1, dur, vol, type) => {
        const o = ctx.createOscillator(); o.type = type || 'sine';
        o.frequency.setValueAtTime(freq0, t);
        o.frequency.exponentialRampToValueAtTime(Math.max(freq1, 1), t + dur);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(gain); o.start(t); o.stop(t + dur);
      };
      if (kind === 'shot') { noise(0.22, 3200, 0.5); tone(150, 40, 0.18, 0.4, 'triangle'); }
      else if (kind === 'swing') noise(0.12, 900, 0.12);
      else if (kind === 'hit') { noise(0.1, 500, 0.35); tone(90, 45, 0.12, 0.35, 'triangle'); }
      else if (kind === 'hurt') tone(220, 90, 0.2, 0.3, 'sawtooth');
      else if (kind === 'zdown') tone(140, 35, 0.5, 0.3, 'sawtooth');
      else if (kind === 'empty') tone(900, 700, 0.05, 0.12, 'square');
      else if (kind === 'reload') { tone(500, 300, 0.06, 0.15, 'square'); setTimeout(() => this.playSound('click'), 350); }
      else if (kind === 'click') tone(700, 500, 0.04, 0.1, 'square');
      else if (kind === 'loot') { noise(0.16, 1400, 0.14); tone(420, 640, 0.09, 0.08, 'square'); }
      else if (kind === 'pickup') tone(520, 880, 0.09, 0.12, 'square');
      else if (kind === 'eat') { tone(300, 180, 0.14, 0.16, 'triangle'); setTimeout(() => this.playSound('click'), 160); }
    } catch (e) { /* som é enfeite: nunca quebra o jogo */ }
  }

  toast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.add('hidden'), 3400);
  }

  toggleInventory(force) {
    const el = document.getElementById('inventory');
    const show = force !== undefined ? force : el.classList.contains('hidden');
    if (show) { this.closeLoot(); this.renderInventory(); }
    el.classList.toggle('hidden', !show);
  }

  interact() {
    if (this.lootOpen && this.near && this.near.furn === this.lootOpen) { this.closeLoot(); return; }
    if (this.near) this.near.action();
  }

  // --------------------------------------------------------------- colisão
  isBlockedTile(x, y) {
    if (x < 0 || y < 0 || x >= MAP || y >= MAP) return true;
    if (this.blocked.has(x + ',' + y)) return true;
    for (const d of this.doors) {
      if (!d.open && d.tiles.some(([tx, ty]) => tx === x && ty === y)) return true;
    }
    return false;
  }

  collides(px, py) {
    const r = PLAYER_RADIUS;
    for (let ty = Math.floor(py - r); ty <= Math.floor(py + r); ty++) {
      for (let tx = Math.floor(px - r); tx <= Math.floor(px + r); tx++) {
        if (!this.isBlockedTile(tx, ty)) continue;
        const cx = Math.max(tx - 0.5, Math.min(px, tx + 0.5));
        const cy = Math.max(ty - 0.5, Math.min(py, ty + 0.5));
        if (Math.hypot(px - cx, py - cy) < r) return true;
      }
    }
    return false;
  }

  // ----------------------------------------------------------------- loop
  update(time, deltaMs) {
    const dt = Math.min(deltaMs, 50) / 1000;
    this.animateActors(time);
    if (!this.playing) return;
    this.movePlayer(dt);
    // Andar faz barulho curto: zumbi perto investiga.
    const { ix, iy } = this.inputVector();
    if (Math.hypot(ix, iy) > 0.35) {
      this.noiseTimer -= dt;
      if (this.noiseTimer <= 0) {
        this.noiseTimer = 0.45;
        this.emitNoise(this.player.x, this.player.y, 2.8);
      }
    }
    this.updateZombies(time, dt);
    this.updateInteractPrompt();
    this.fadeFrontWalls();
  }

  animateActors(time) {
    for (const a of this.actors) {
      const sway = Math.sin(time / 620 + a.phase);
      a.spr.y = a.baseY + sway * 2.2;                    // balanço de respiração
      a.spr.rotation = sway * 0.022;
      // Espelha de tempos em tempos, como quem olha para os lados.
      a.spr.setFlipX(Math.sin(time / 3400 + a.phase * 2) > 0);
      a.spr.setDepth(depthOf(a.x, a.y));
    }
  }

  inputVector() {
    let ix = this.joy.x;
    let iy = this.joy.y;
    const k = this.keysDown;
    if (k.has('a') || k.has('arrowleft')) ix -= 1;
    if (k.has('d') || k.has('arrowright')) ix += 1;
    if (k.has('w') || k.has('arrowup')) iy -= 1;
    if (k.has('s') || k.has('arrowdown')) iy += 1;
    if (this.simInput) { ix += this.simInput.x; iy += this.simInput.y; }
    const len = Math.hypot(ix, iy);
    if (len > 1) { ix /= len; iy /= len; }
    return { ix, iy };
  }

  movePlayer(dt) {
    const { ix, iy } = this.inputVector();
    const moving = Math.hypot(ix, iy) > 0.08;
    if (moving) {
      // Tela -> grade: D = (+x,-y), S = (+x,+y) em eixos isométricos.
      const gx = (ix + iy) / 2;
      const gy = (iy - ix) / 2;
      const gl = Math.hypot(gx, gy) || 1;
      const step = PLAYER_SPEED * this.speedFactor() * dt * Math.min(1, Math.hypot(ix, iy));
      const nx = this.player.x + (gx / gl) * step;
      const ny = this.player.y + (gy / gl) * step;
      if (!this.collides(nx, this.player.y)) this.player.x = nx;
      if (!this.collides(this.player.x, ny)) this.player.y = ny;
      this.walkTime += dt;
      if (Math.abs(ix) > 0.15) this.player.flip = ix < 0;
    }
    // Mouse manda no lado que o personagem encara (mirar vem na Etapa 2).
    if (this.mouseWorld && !moving) {
      const p = iso(this.player.x, this.player.y);
      this.player.flip = this.mouseWorld.x < p.x;
    }
    const p = iso(this.player.x, this.player.y);
    const bob = moving ? Math.abs(Math.sin(this.walkTime * 11)) * 5 : Math.sin(this.walkTime * 2) * 1.2;
    this.playerSpr.setPosition(p.x, p.y + 4 - bob);
    this.playerSpr.rotation = moving ? Math.sin(this.walkTime * 11) * 0.035 : 0;
    this.playerSpr.setFlipX(this.player.flip);
    this.playerSpr.setDepth(depthOf(this.player.x, this.player.y));
    this.playerShadow.setPosition(p.x, p.y + 6);
    this.playerShadow.setDepth(depthOf(this.player.x, this.player.y, -1));
    this.playerShadow.setScale(0.95 - bob * 0.012);
  }

  updateInteractPrompt() {
    let best = null;
    let bestDist = 1.8;
    for (const it of this.interactables) {
      const d = Math.hypot(it.x - this.player.x, it.y - this.player.y);
      if (d < bestDist) { best = it; bestDist = d; }
    }
    this.near = best;
    if (best) {
      this.promptEl.textContent = this.isTouch ? `Botão E: ${best.label()}` : `[E] ${best.label()}`;
      this.promptEl.classList.remove('hidden');
    } else {
      this.promptEl.classList.add('hidden');
    }
  }

  fadeFrontWalls() {
    for (const w of this.frontWalls) {
      const b = w.building;
      const inside = this.player.x > b.x0 && this.player.x < b.x1 &&
                     this.player.y > b.y0 && this.player.y < b.y1;
      // Porta aberta continua transparente mesmo vista de fora.
      const target = inside ? 0.16 : (w.door && w.door.open ? 0.12 : 1);
      w.sprite.alpha += (target - w.sprite.alpha) * 0.18;
    }
  }

  // ------------------------------------------------- Etapa 3: saque/inventário
  // Loot determinístico por móvel (seed pelo índice/posição): cada partida
  // o mesmo móvel rende o mesmo; saqueado, fica vazio e marcado.
  rollLoot(key, label, idx) {
    let seed = (idx + 1) * 2654435761 % 4294967296;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    const loot = [];
    const add = (id, qty) => { if (qty > 0) loot.push({ id, qty }); };
    const mercado = label.toLowerCase().includes('mercado');
    if (key === 'geladeira') {
      add('agua', mercado ? 3 : 2);
      add('lata', mercado ? 2 : 1);
      if (rnd() > 0.55) add('barra', 1);
    } else if (mercado) { // prateleira do mercado: farta, mas barulhenta
      add('lata', 2); add('barra', 2); add('agua', 1);
      if (rnd() > 0.35) add('balas', 1);
      if (rnd() > 0.6) add('curativo', 1);
    } else { // armário de casa
      add('curativo', 1); add('barra', 1);
      if (rnd() > 0.5) add('lata', 1);
      if (rnd() > 0.65) add('balas', 1);
      if (rnd() > 0.8) add('agua', 1);
    }
    return loot;
  }

  bagWeight() {
    let kg = 0;
    for (const [id, qty] of Object.entries(this.bag)) {
      if (ITEM_DEFS[id]) kg += ITEM_DEFS[id].weight * qty;
    }
    return Math.round(kg * 10) / 10;
  }

  // Sobrepeso: acima do conforto desacelera até ~62% no limite.
  speedFactor() {
    const kg = this.bagWeight();
    if (kg <= BAG_COMFORT) return 1;
    const t = Math.min(1, (kg - BAG_COMFORT) / (BAG_CAPACITY - BAG_COMFORT));
    return 1 - t * 0.38;
  }

  canCarry(id, qty = 1) {
    return this.bagWeight() + ITEM_DEFS[id].weight * qty <= BAG_CAPACITY + 0.001;
  }

  addItem(id, qty = 1, quiet = false) {
    if (!this.canCarry(id, qty)) {
      if (!quiet) this.toast(`Mochila cheia (${this.bagWeight().toFixed(1)}/${BAG_CAPACITY} kg)! Largue algo com I.`);
      return false;
    }
    this.bag[id] = (this.bag[id] || 0) + qty;
    this.updateCombatHud();
    return true;
  }

  removeItem(id, qty = 1) {
    if ((this.bag[id] || 0) < qty) return false;
    this.bag[id] -= qty;
    if (this.bag[id] <= 0) delete this.bag[id];
    this.updateCombatHud();
    return true;
  }

  openLoot(furn) {
    document.getElementById('inventory').classList.add('hidden');
    this.lootOpen = furn;
    this.renderLoot();
    document.getElementById('loot').classList.remove('hidden');
    // Remexer móvel faz barulho: zumbi próximo vem investigar.
    this.emitNoise(furn.x, furn.y, 3);
    this.playSound('loot');
  }

  closeLoot() {
    this.lootOpen = null;
    const el = document.getElementById('loot');
    if (el) el.classList.add('hidden');
  }

  renderLoot() {
    const furn = this.lootOpen;
    if (!furn) return;
    document.getElementById('loot-title').textContent = furn.label;
    document.getElementById('loot-peso').textContent =
      `Mochila ${this.bagWeight().toFixed(1)}/${BAG_CAPACITY} kg`;
    const list = document.getElementById('loot-list');
    if (!furn.loot.length) {
      list.innerHTML = '<p class="panel-empty">Vazio. Já foi saqueado.</p>';
    } else {
      list.innerHTML = furn.loot.map((entry, i) => {
        const def = ITEM_DEFS[entry.id];
        return `<div class="loot-row">
          <img src="${this.itemIconUrl(entry.id)}" alt="">
          <span class="loot-name">${def.name} ×${entry.qty}</span>
          <span class="loot-kg">${(def.weight * entry.qty).toFixed(1)} kg</span>
          <button type="button" data-loot="${i}">Pegar</button>
        </div>`;
      }).join('');
      list.querySelectorAll('button[data-loot]').forEach(btn => {
        btn.addEventListener('click', () => this.takeLoot(Number(btn.dataset.loot)));
      });
    }
    document.getElementById('loot-all').disabled = !furn.loot.length;
  }

  takeLoot(index) {
    const furn = this.lootOpen;
    if (!furn || !furn.loot[index]) return false;
    const entry = furn.loot[index];
    // Pega o que couber (unidade a unidade), respeitando o peso.
    let taken = 0;
    while (entry.qty > 0 && this.addItem(entry.id, 1, true)) { entry.qty -= 1; taken += 1; }
    if (!taken) {
      this.toast(`Mochila cheia (${this.bagWeight().toFixed(1)}/${BAG_CAPACITY} kg)! Largue algo com I.`);
      return false;
    }
    if (entry.qty <= 0) furn.loot.splice(index, 1);
    this.afterLootChange(furn);
    this.toast(`Pegou ${ITEM_DEFS[entry.id].name} ×${taken}.`);
    return true;
  }

  takeAllLoot() {
    const furn = this.lootOpen;
    if (!furn || !furn.loot.length) return;
    let taken = 0;
    for (let i = furn.loot.length - 1; i >= 0; i--) {
      const entry = furn.loot[i];
      while (entry.qty > 0 && this.addItem(entry.id, 1, true)) { entry.qty -= 1; taken += 1; }
      if (entry.qty <= 0) furn.loot.splice(i, 1);
    }
    this.afterLootChange(furn);
    this.toast(taken ? `Pegou ${taken} ${taken === 1 ? 'item' : 'itens'}.` +
      (furn.loot.length ? ' O resto não coube na mochila.' : '')
      : 'Nada coube: mochila cheia!');
  }

  afterLootChange(furn) {
    if (!furn.loot.length && !furn.looted) {
      furn.looted = true;
      furn.spr.setTint(0x8a8a7a); // móvel remexido/vazio fica apagado
    }
    this.emitNoise(furn.x, furn.y, 3);
    this.playSound('loot');
    this.updateCombatHud();
    this.renderLoot();
  }

  itemIconUrl(id) {
    const def = ITEM_DEFS[id];
    if (def && this.iconUrls[def.icon]) return this.iconUrls[def.icon];
    if (def && window.SPRITES[def.icon]) return window.SPRITES[def.icon];
    return window.SPRITES[id] || '';
  }

  renderInventory() {
    const grid = document.getElementById('inv-grid');
    if (!grid) return;
    const kg = this.bagWeight();
    document.getElementById('inv-peso').textContent =
      `Peso ${kg.toFixed(1)}/${BAG_CAPACITY} kg` + (kg > BAG_COMFORT ? ' — pesado, você anda mais lento' : '');
    document.getElementById('inv-peso-fill').style.width =
      Math.min(100, kg / BAG_CAPACITY * 100) + '%';
    const entries = Object.entries(this.bag).filter(([, q]) => q > 0);
    if (!entries.length) {
      grid.innerHTML = '<p class="panel-empty">Mochila vazia. Saqueie móveis com E.</p>';
      return;
    }
    grid.innerHTML = entries.map(([id, qty]) => {
      const def = ITEM_DEFS[id];
      const equipped = def.weapon !== undefined && this.weaponIdx === def.weapon;
      const mainBtn = def.weapon !== undefined
        ? `<button type="button" data-act="equip" data-id="${id}" ${equipped ? 'disabled' : ''}>${equipped ? 'Na mão' : 'Equipar'}</button>`
        : `<button type="button" data-act="use" data-id="${id}">Usar</button>`;
      return `<div class="inv-slot">
        <img src="${this.itemIconUrl(id)}" alt="${def.name}">
        <div class="inv-name">${def.name}${qty > 1 ? ' ×' + qty : ''}</div>
        <div class="inv-kg">${(def.weight * qty).toFixed(1)} kg</div>
        <div class="inv-btns">${mainBtn}<button type="button" data-act="drop" data-id="${id}">Largar</button></div>
      </div>`;
    }).join('');
    grid.querySelectorAll('button[data-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        if (btn.dataset.act === 'use') this.useItem(id);
        else if (btn.dataset.act === 'equip') { this.equip(ITEM_DEFS[id].weapon); this.renderInventory(); }
        else if (btn.dataset.act === 'drop') this.dropItem(id);
      });
    });
  }

  useItem(id) {
    const def = ITEM_DEFS[id];
    if (!def || !(this.bag[id] > 0)) return false;
    if (def.heal) {
      if (this.hp >= this.maxHp) { this.toast('Vida cheia. Guarde para depois.'); return false; }
      this.removeItem(id, 1);
      this.hp = Math.min(this.maxHp, this.hp + def.heal);
      this.playSound('eat');
      this.toast(`${def.name}: +${def.heal} de vida (${Math.ceil(this.hp)}/${this.maxHp}).`);
    } else if (def.ammo) {
      this.removeItem(id, 1);
      this.reserve += def.ammo;
      this.playSound('reload');
      this.toast(`Munição guardada: +${def.ammo} na reserva (${this.reserve}). R recarrega.`);
    } else return false;
    this.updateCombatHud();
    this.renderInventory();
    return true;
  }

  dropItem(id) {
    if (!(this.bag[id] > 0)) return false;
    // Não larga a única arma que está na mão sem ter outra? Pode: fica com
    // a próxima possuída; se for a última, continua equipada até pegar outra.
    this.removeItem(id, 1);
    const gx = Math.round(this.player.x + (this.player.flip ? -0.7 : 0.7));
    const gy = Math.round(this.player.y + 0.4);
    this.spawnGroundItem(id, gx, gy, 1);
    if (ITEM_DEFS[id].weapon !== undefined && !this.ownsWeapon(this.weaponIdx)) {
      const next = WEAPONS.findIndex((w, i) => this.ownsWeapon(i));
      if (next >= 0) this.weaponIdx = next;
    }
    this.playSound('click');
    this.toast(`Largou ${ITEM_DEFS[id].name} no chão.`);
    this.updateCombatHud();
    this.renderInventory();
    return true;
  }

  // Item pegável no chão (arma, caixa de munição ou item largado).
  spawnGroundItem(id, x, y, qty = 1, label = null) {
    const isBox = id === 'caixa-municao';
    const tex = isBox ? 'municao' : (ITEM_DEFS[id] ? ITEM_DEFS[id].icon : id);
    this.shadow(x, y, 0.8);
    const p = iso(x, y);
    const spr = this.add.image(p.x, p.y - 6, tex)
      .setDisplaySize(isBox ? 62 : 58, isBox ? 63 : 58)
      .setDepth(depthOf(x, y, -1));
    this.tweens.add({
      targets: spr, y: p.y - 12, duration: 900, yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut', delay: (Math.abs(x * 7 + y * 13) % 500),
    });
    const name = label || (isBox ? 'Caixa de munição' : ITEM_DEFS[id].name);
    const ground = { id, x, y, qty, spr, name };
    ground.interactable = {
      x, y, ground,
      label: () => `Pegar ${name.toLowerCase()}${qty > 1 ? ' ×' + qty : ''}`,
      action: () => this.pickupGround(ground),
    };
    this.groundItems.push(ground);
    this.interactables.push(ground.interactable);
    return ground;
  }

  pickupGround(ground) {
    if (ground.id === 'caixa-municao') {
      this.reserve += 12;
      this.toast('Caixa de munição: +12 balas na reserva. Aperte R para recarregar.');
      this.playSound('reload');
    } else {
      if (!this.addItem(ground.id, ground.qty)) return false;
      const def = ITEM_DEFS[ground.id];
      this.playSound('pickup');
      if (def.weapon !== undefined) {
        if (ground.id === 'pistola' && this.ammo === 0 && this.reserve === 0) {
          this.ammo = MAG_SIZE; // pistola achada vem com o pente cheio
          this.toast('Pegou a pistola (pente cheio)! Clique atira, R recarrega.');
        } else this.toast(`Pegou ${def.name.toLowerCase()}! Já está na sua mão.`);
        this.weaponIdx = def.weapon;
      } else {
        this.toast(`Pegou ${def.name.toLowerCase()}${ground.qty > 1 ? ' ×' + ground.qty : ''}.`);
      }
    }
    ground.spr.setVisible(false);
    this.groundItems = this.groundItems.filter(g => g !== ground);
    this.interactables = this.interactables.filter(it => it !== ground.interactable);
    this.near = null;
    this.updateCombatHud();
    return true;
  }

  // Ícones pixel-art desenhados por código (comida/água/curativo/munição/
  // mochila) na paleta das imagens: contorno escuro, cores chapadas.
  makeIconTextures() {
    const draw = (key, painter) => {
      if (this.textures.exists(key)) return;
      const tex = this.textures.createCanvas(key, 48, 48);
      const ctx = tex.getContext();
      const px = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x * 3, y * 3, w * 3, h * 3); };
      painter(px);
      tex.refresh();
      this.iconUrls[key] = tex.canvas.toDataURL();
    };
    const OUT = '#2a2118';
    draw('icon-lata', px => { // lata com rótulo vermelho
      px(4, 2, 8, 1, OUT); px(4, 3, 8, 10, '#9aa0a2'); px(4, 3, 2, 10, '#c8ced0');
      px(4, 6, 8, 4, '#a03a2c'); px(6, 7, 4, 2, '#e8dcc0'); px(4, 13, 8, 1, OUT);
    });
    draw('icon-barra', px => { // barra de cereal na embalagem marrom
      px(2, 6, 12, 5, OUT); px(3, 7, 10, 3, '#8a5a33'); px(3, 7, 10, 1, '#c98d4e');
      px(6, 7, 4, 3, '#e8dcc0'); px(7, 8, 2, 1, '#a03a2c');
    });
    draw('icon-agua', px => { // garrafa azul
      px(7, 1, 2, 2, '#3a5a7a'); px(6, 3, 4, 2, '#7fb2d9'); px(5, 5, 6, 9, '#4a86b8');
      px(6, 6, 2, 7, '#a8d2ee'); px(5, 9, 6, 2, '#e8dcc0'); px(5, 14, 6, 1, OUT);
    });
    draw('icon-curativo', px => { // curativo bege com cruz vermelha
      px(2, 5, 12, 6, OUT); px(3, 6, 10, 4, '#e3d3ae'); px(7, 6, 2, 4, '#b03a2e');
      px(6, 7, 4, 2, '#b03a2e'); px(3, 6, 1, 4, '#c9b586'); px(12, 6, 1, 4, '#c9b586');
    });
    draw('icon-balas', px => { // três balas de latão
      for (const x of [3, 7, 11]) {
        px(x, 3, 2, 3, '#d8b45a'); px(x, 6, 2, 6, '#b8862e'); px(x, 12, 2, 2, '#6d5a33');
      }
    });
    draw('icon-mochila', px => { // mochila verde-musgo
      px(5, 2, 6, 2, OUT); px(4, 4, 8, 10, '#5c6e3e'); px(4, 4, 8, 2, '#6d8149');
      px(6, 8, 4, 4, '#47552e'); px(7, 9, 2, 1, '#c9a13b'); px(3, 6, 1, 6, '#47552e');
      px(12, 6, 1, 6, '#47552e');
    });
  }

  // ------------------------------------------------- teste automatizado (?autotest=1)
  async runAutotest() {
    const out = { errors: [] };
    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    const done = () => {
      document.getElementById('test-result').textContent = 'AUTOTEST ' + JSON.stringify(out);
      console.log('AUTOTEST', JSON.stringify(out));
    };
    try {
      out.sprites = Object.keys(window.SPRITES).length;
      out.start = { x: this.player.x, y: this.player.y };
      this.simInput = { x: 1, y: 0 }; // segura "D"
      await wait(1000);
      this.simInput = null;
      out.afterMove = { x: +this.player.x.toFixed(2), y: +this.player.y.toFixed(2) };
      out.moved = Math.hypot(out.afterMove.x - out.start.x, out.afterMove.y - out.start.y) > 0.8;
      out.wallBlocked = this.isBlockedTile(5, 3);
      out.treeBlocked = this.isBlockedTile(1, 19);
      out.roadFree = !this.isBlockedTile(13, 12);
      const door = this.doors[0];
      out.doorClosedBlocks = this.isBlockedTile(door.tiles[0][0], door.tiles[0][1]);
      this.player.x = door.x; this.player.y = door.y + 1.4;
      this.updateInteractPrompt();
      out.promptNearDoor = !!this.near;
      this.interact();
      out.doorOpened = door.open && !this.isBlockedTile(door.tiles[0][0], door.tiles[0][1]);
      this.simInput = { x: 0, y: -1 };
      await wait(1200);
      this.simInput = null;
      out.enteredHouse = this.player.y < door.y;

      // ---- Etapa 3: saque, peso, arma do chão, curativo, largar/repegar
      out.startsOnlyTaco = this.ownsWeapon(0) && !this.ownsWeapon(1) &&
                           !this.ownsWeapon(2) && !this.ownsWeapon(3);
      const furn0 = this.furniture[0];
      const weightBeforeLoot = this.bagWeight();
      this.openLoot(furn0);
      this.takeAllLoot();
      this.closeLoot();
      out.lootGivesItems = furn0.loot.length === 0 && furn0.looted &&
                           this.bagWeight() > weightBeforeLoot;
      // Peso limita: encher de latas até recusar; pesado anda mais lento.
      let guard = 0;
      while (this.addItem('lata', 1, true) && guard++ < 60) { /* enche */ }
      out.weightLimits = this.bagWeight() <= BAG_CAPACITY && !this.canCarry('machado', 1);
      out.heavyIsSlower = this.speedFactor() < 0.85;
      this.bag = { taco: 1 }; this.updateCombatHud(); // esvazia p/ resto do teste
      // Arma do chão: faca na segunda casa habilita a troca.
      const facaGround = this.groundItems.find(g => g.id === 'faca');
      this.player.x = facaGround.x; this.player.y = facaGround.y + 1;
      this.updateInteractPrompt();
      this.interact();
      this.equip(1);
      out.groundWeaponPickup = this.ownsWeapon(1) && this.weaponIdx === 1 &&
                               !this.groundItems.includes(facaGround);
      // Curativo restaura vida.
      this.addItem('curativo', 1, true);
      this.hp = 50;
      const usedBandage = this.useItem('curativo');
      out.bandageHeals = usedBandage && this.hp > 50 && !(this.bag.curativo > 0);
      // Largar e repegar.
      this.addItem('lata', 1, true);
      const lataBefore = this.bag.lata;
      this.dropItem('lata');
      const dropped = this.groundItems.find(g => g.id === 'lata');
      out.dropWorks = !!dropped && (this.bag.lata || 0) === lataBefore - 1;
      this.player.x = dropped.x; this.player.y = dropped.y;
      this.updateInteractPrompt();
      this.interact();
      out.repickupWorks = (this.bag.lata || 0) === lataBefore &&
                          !this.groundItems.includes(dropped);
      this.hp = 100; this.updateCombatHud();

      // ---- Etapa 2: perseguição, melee, tiro, dano no jogador
      // (machado/pistola concedidos aqui: no jogo normal pega-se do chão)
      this.addItem('machado', 1, true);
      this.addItem('pistola', 1, true);
      this.ammo = MAG_SIZE; this.reserve = 16;
      // Rua livre (13,12) como arena; zumbis longe são parados no lugar.
      this.player.x = 13; this.player.y = 12;
      for (const z of this.zombies) { z.state = 'wander'; z.wanderTimer = 999; z.targetX = z.x; z.targetY = z.y; }
      const z0 = this.zombies[0];
      z0.x = 13; z0.y = 16; z0.faceX = 0; z0.faceY = -1; // olhando p/ jogador
      const distBefore = Math.hypot(z0.x - this.player.x, z0.y - this.player.y);
      await wait(900);
      const distAfter = Math.hypot(z0.x - this.player.x, z0.y - this.player.y);
      out.zombieChases = z0.state === 'chase' && distAfter < distBefore - 0.5;

      // Melee: machado mata em poucos golpes
      this.equip(2);
      z0.x = this.player.x; z0.y = this.player.y + 1;
      this.aimOverride = { x: 0, y: 1 };
      for (let i = 0; i < 6 && !z0.dead; i++) {
        z0.x = this.player.x; z0.y = this.player.y + 1;
        this.lastAttack = 0; this.attack(); await wait(120);
      }
      out.meleeKills = z0.dead;

      // Tiro: gasta munição e mata
      this.equip(3);
      const z1 = this.zombies[1];
      z1.x = this.player.x; z1.y = this.player.y + 4; z1.state = 'wander'; z1.wanderTimer = 999;
      const ammoBefore = this.ammo;
      for (let i = 0; i < 4 && !z1.dead; i++) {
        this.lastAttack = 0; this.attack(); await wait(150);
      }
      out.shotSpendsAmmo = this.ammo < ammoBefore;
      out.shotKills = z1.dead;
      this.aimOverride = null;

      // Dano no jogador: zumbi colado ataca
      const z2 = this.zombies[2];
      z2.x = this.player.x + 0.6; z2.y = this.player.y;
      z2.state = 'chase'; z2.attackCd = 0;
      z2.lastSeenX = this.player.x; z2.lastSeenY = this.player.y;
      const hpBefore = this.hp;
      await wait(700);
      out.playerTakesDamage = this.hp < hpBefore;

      out.end = { x: +this.player.x.toFixed(2), y: +this.player.y.toFixed(2) };
      out.ok = out.moved && out.wallBlocked && out.treeBlocked && out.roadFree &&
               out.doorClosedBlocks && out.promptNearDoor && out.doorOpened && out.enteredHouse &&
               out.startsOnlyTaco && out.lootGivesItems && out.weightLimits &&
               out.heavyIsSlower && out.groundWeaponPickup && out.bandageHeals &&
               out.dropWorks && out.repickupWorks &&
               out.zombieChases && out.meleeKills && out.shotSpendsAmmo && out.shotKills &&
               out.playerTakesDamage;
      done();
    } catch (err) {
      out.errors.push(String(err && err.stack || err));
      out.ok = false;
      done();
    }
  }
}

window.addEventListener('error', (e) => {
  const el = document.getElementById('test-result');
  if (el) el.textContent = 'PAGEERROR ' + e.message;
  console.error(e.message);
});

new Phaser.Game({
  type: Phaser.CANVAS, // 2D em sprites: Canvas evita falha de WebGL em aparelho/navegador fraco
  parent: 'game',
  backgroundColor: '#3d4a30',
  pixelArt: true,
  audio: { noAudio: true }, // som é WebAudio próprio, após clique em Jogar
  fps: { forceSetTimeOut: true }, // não depende de requestAnimationFrame p/ bootar
  // RESIZE (não FIT 1280x720): no celular em retrato o jogo ocupa a tela
  // inteira em vez de virar uma faixa pequena deitada no meio da tela.
  scale: { mode: Phaser.Scale.RESIZE, parent: 'game', width: window.innerWidth, height: window.innerHeight },
  scene: [GameScene],
});
