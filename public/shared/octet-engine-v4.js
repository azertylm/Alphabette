/**
 * Octet Engine V4 — les planches illustrées d'Octet (48 poses, 2 images) mises en scène à 60 images/s :
 * ombre portée sur la page, élan, écrasement, poussière, rebords des cartes, réactions à la page.
 * Zéro bibliothèque • zéro cookie • trois images du site : la base tout de suite, les deux d'extras ensuite.
 * Le cerveau reste public/shared/octet-widget.js (carnet, déplacements, secrets, sieste, confort) :
 * il appelle frame(dt, vue) à chaque image avec la position et l'état d'Octet.
 * Planches : scripts/build-octet-atlas.mjs (cases de 224 px, pieds à y = 210), qui recopie la table ci-dessous.
 */
(function (global) {
  'use strict';

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const PI2 = Math.PI * 2;
  const CASE = 224, SOL = 210;

  /* ATLAS:debut — écrit par scripts/build-octet-atlas.mjs, ne pas modifier à la main */
  const FRAMES = {"walk_0":{"atlas":"core","x":0,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"walk_1":{"atlas":"core","x":224,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"walk_2":{"atlas":"core","x":448,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"walk_3":{"atlas":"core","x":672,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"sprint":{"atlas":"core","x":0,"y":224,"anchorX":112,"anchorY":210,"scaleComp":0.998,"type":"sol"},"brake":{"atlas":"core","x":224,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"idle":{"atlas":"core","x":448,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"crouch":{"atlas":"core","x":672,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"jump":{"atlas":"core","x":0,"y":448,"anchorX":112,"anchorY":112,"scaleComp":0.912,"type":"air"},"wave":{"atlas":"core","x":224,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"sit_edge":{"atlas":"core","x":448,"y":448,"anchorX":112,"anchorY":150,"scaleComp":1,"type":"assise"},"panting":{"atlas":"core","x":672,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"applause":{"atlas":"extras1","x":0,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"sign_blank":{"atlas":"extras1","x":224,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"proud_hips":{"atlas":"extras1","x":448,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"puzzled":{"atlas":"extras1","x":672,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"tiptoe":{"atlas":"extras1","x":896,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"duck":{"atlas":"extras1","x":1120,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"wave_both":{"atlas":"extras1","x":0,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"startled":{"atlas":"extras1","x":224,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"stretch_yawn":{"atlas":"extras1","x":448,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"coffee_mug":{"atlas":"extras1","x":672,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"tummy_kick":{"atlas":"extras1","x":896,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"sit_relaxed":{"atlas":"extras1","x":1120,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"thumbs_up":{"atlas":"extras1","x":0,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"shy":{"atlas":"extras1","x":224,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"wink":{"atlas":"extras1","x":448,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"cogwheel":{"atlas":"extras1","x":672,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"spyglass":{"atlas":"extras1","x":896,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"present":{"atlas":"extras1","x":1120,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"push_card":{"atlas":"extras2","x":0,"y":0,"anchorX":204,"anchorY":210,"scaleComp":1,"type":"pousse"},"somersault":{"atlas":"extras2","x":224,"y":0,"anchorX":112,"anchorY":112,"scaleComp":1,"type":"air"},"dash":{"atlas":"extras2","x":448,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"victory_jump":{"atlas":"extras2","x":672,"y":0,"anchorX":112,"anchorY":112,"scaleComp":1,"type":"air"},"dizzy":{"atlas":"extras2","x":896,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"read_book":{"atlas":"extras2","x":1120,"y":0,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"listen_ear":{"atlas":"extras2","x":0,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"lantern_night":{"atlas":"extras2","x":224,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol","lumiere":[142,146]},"write_quill":{"atlas":"extras2","x":448,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"surprised_run":{"atlas":"extras2","x":672,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"laugh":{"atlas":"extras2","x":896,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"think":{"atlas":"extras2","x":1120,"y":224,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"eureka":{"atlas":"extras2","x":0,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"hang_ledge":{"atlas":"extras2","x":224,"y":448,"anchorX":112,"anchorY":12,"scaleComp":1,"type":"suspendu"},"climb_ledge":{"atlas":"extras2","x":448,"y":448,"anchorX":112,"anchorY":70,"scaleComp":1,"type":"grimpe"},"peek_ledge":{"atlas":"extras2","x":672,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"tightrope":{"atlas":"extras2","x":896,"y":448,"anchorX":112,"anchorY":210,"scaleComp":1,"type":"sol"},"leap":{"atlas":"extras2","x":1120,"y":448,"anchorX":112,"anchorY":112,"scaleComp":0.991,"type":"air"}};
  /* ATLAS:fin */

  const JOUR = { shadow: 'rgba(53,31,18,.24)', dust: '#9b7756', accent: '#8c4a27' };
  const NUIT = { shadow: 'rgba(10,6,3,.55)', dust: '#d9ba96', accent: '#f7d290' };

  /* Humeur du carnet (réactions, activités) → pose. */
  const HUMEURS = {
    joy: 'victory_jump', dizzy: 'dizzy', shrug: 'puzzled', thumb: 'thumbs_up', hello: 'wave', idea: 'eureka', surprise: 'startled',
    peek: 'peek_ledge', umbrella: 'duck', dandelion: 'wave_both', flag: 'proud_hips', gift: 'present', bell: 'applause', push: 'push_card',
    rope: 'climb_ledge', coil: 'climb_ledge', lantern: 'lantern_night', candle: 'lantern_night', tea: 'coffee_mug', snack: 'coffee_mug',
    acorns: 'coffee_mug', book: 'read_book', spyglass: 'spyglass', hammer: 'cogwheel', saw: 'cogwheel', toolbox: 'cogwheel', bigkey: 'cogwheel',
    carry: 'cogwheel', wrench: 'cogwheel', plan: 'write_quill', notebook: 'write_quill', files: 'write_quill', paint: 'write_quill',
    zen: 'sit_relaxed', stretch: 'stretch_yawn', flute: 'laugh', watch: 'think', loupe: 'think', scarf: 'shy', plane: 'leap',
    spool: 'tightrope', map: 'sign_blank', point: 'present', tiptoe: 'tiptoe'
  };
  /* Repos : la vitrine accueille, le laboratoire cherche. */
  const REPOS = {
    fr: ['present', 'proud_hips', 'wave', 'read_book', 'coffee_mug', 'sit_relaxed', 'think'],
    eu: ['think', 'spyglass', 'cogwheel', 'write_quill', 'eureka', 'puzzled', 'applause']
  };
  const COSY = ['coffee_mug', 'read_book', 'tummy_kick', 'sit_relaxed', 'stretch_yawn'];
  const SALUT = { fr: ['wave', 'present', 'wink'], eu: ['wave', 'wink', 'thumbs_up'] };
  const AU_SOL_SANS_OMBRE = new Set(['peek_ledge', 'hang_ledge', 'climb_ledge']);
  const hasard = (l) => l[Math.floor(Math.random() * l.length)];

  class OctetEngineV4 {
    constructor(options = {}) {
      this.opts = Object.assign({
        parent: null,
        hitbox: null,
        zIndex: 9990,
        atlas: { core: '/assets/img/octet-core.webp', extras1: '/assets/img/octet-extras-1.webp', extras2: '/assets/img/octet-extras-2.webp' },
        site: /(^|\.)alphabette\.eu$/i.test(location.hostname) ? 'eu' : 'fr',
        isNightCheck: () => {
          const h = document.documentElement;
          return h.dataset.abTheme === 'nuit' || h.dataset.theme === 'dark' || h.classList.contains('dark') ||
            !!document.querySelector('.ab-shell[data-ab-theme="nuit"]');
        },
        onToggleMenu: null,
        onCloseMenu: null,
        onDebugPose: null
      }, options);
      this.destroyed = false;
      this.debugFrozen = false;
      this.particles = [];
      this.sale = null;
      this.parle = false;
      this.images = { core: this._charger(this.opts.atlas.core) };
      /* Les extras arrivent quand la page a fini son travail. */
      const plusTard = () => { if (!this.destroyed) this._chargerExtras(); };
      this._extrasId = setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(plusTard, { timeout: 1500 }) : plusTard()), 1200);
      this.o = {
        x: -300, y: -300, vx: 0, vy: 0, facing: 1, facingVisual: 1, taille: 104,
        state: 'IDLE', mood: null, groundY: -300, visible: false, calme: false, chute: false, grandSaut: false, progression: 0, esquive: false,
        sx: 1, sy: 1, sxVel: 0, syVel: 0, t: 0, debut: 0, pas: 0, lean: 0, hop: 0, surprisePop: 0,
        variante: 'idle', apresFrein: -9, funambule: false, envol: 'jump', forcee: null
      };
      this._createElements();
      this._bindEvents();
      this._resize();
    }

    _charger(src) {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => { if (!this.destroyed) this._draw(); };
      /* Planche AVIF (plus légère) ; navigateur ancien ou variante absente : la planche .webp. */
      im.onerror = () => { im.onerror = null; if (!this.destroyed) im.src = src; };
      im.src = src.replace(/\.webp$/, '.avif');
      return im;
    }

    _chargerExtras() {
      for (const cle of ['extras1', 'extras2']) if (!this.images[cle]) this.images[cle] = this._charger(this.opts.atlas[cle]);
    }

    _createElements() {
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'octet-v4-canvas';
      this.canvas.setAttribute('aria-hidden', 'true');
      Object.assign(this.canvas.style, { position: 'fixed', left: '0', top: '0', pointerEvents: 'none', zIndex: String(this.opts.zIndex) });
      const parent = this.opts.parent || document.body;
      parent.insertBefore(this.canvas, parent.firstChild);
      this.ctx = this.canvas.getContext('2d');
    }

    _bindEvents() {
      this._onResize = () => this._resize();
      this._onAudio = (e) => { this.parle = !!(e.detail && e.detail.etat && e.detail.etat !== 'repos'); };
      window.addEventListener('resize', this._onResize, { passive: true });
      window.addEventListener('alphabette:audio', this._onAudio);
    }

    _resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = document.documentElement.clientWidth || window.innerWidth, h = window.innerHeight;
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.sale = null;
    }

    /* ------------------------------------------------------------ API */
    squash(sx, sy) { this.o.sx = sx; this.o.sy = sy; }

    dust(x, y, dir = 0, count = 6, scale = 1) {
      if (this.o.calme) return;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          type: 'dust', x: x + (Math.random() - 0.5) * 16, y: y - Math.random() * 4,
          vx: dir * (30 + Math.random() * 55) + (Math.random() - 0.5) * 42, vy: -12 - Math.random() * 30,
          r: (2.5 + Math.random() * 3.5) * scale, life: 1, decay: 1.7 + Math.random() * 0.9
        });
      }
    }

    surprise() {
      const o = this.o;
      o.surprisePop = 1;
      if (o.calme) return;
      for (let i = 0; i < 4; i++) {
        const a = -Math.PI * 0.85 + i * 0.45;
        this.particles.push({ type: 'spark', x: o.x + Math.cos(a) * 14, y: o.y - o.taille * 0.7 + Math.sin(a) * 10, vx: Math.cos(a) * 45, vy: Math.sin(a) * 45, r: 4, life: 1, decay: 2.6 });
      }
    }

    toggleMenu() { if (typeof this.opts.onToggleMenu === 'function') this.opts.onToggleMenu({ x: this.o.x, y: this.o.y }); }
    closeMenu() { if (typeof this.opts.onCloseMenu === 'function') this.opts.onCloseMenu(); }

    /** Studio photo (Playwright) : fige un état, ou une pose précise avec options.pose. */
    debugSetPose(state, x = window.innerWidth * 0.5, y = window.innerHeight * 0.55, options = {}) {
      const o = this.o;
      this.debugFrozen = true;
      this.particles.length = 0;
      if (options.extras) this._chargerExtras();
      Object.assign(o, {
        x, y, groundY: options.groundY != null ? options.groundY : state === 'JUMP' ? y + 72 : y,
        facing: 1, facingVisual: 1, state, mood: null, visible: true, chute: false, calme: false, grandSaut: false, progression: 0.5,
        t: 0, debut: 0, pas: 0, hop: 0, surprisePop: 0, sx: 1, sy: 1, vx: state === 'JUMP' ? 260 : 0, vy: state === 'JUMP' ? -120 : 0, lean: 0,
        taille: options.taille || o.taille || 104, forcee: options.pose || null, variante: options.pose || 'idle', envol: 'jump'
      });
      if (typeof this.opts.onDebugPose === 'function') this.opts.onDebugPose(x, y);
      this._draw();
    }

    resume() { this.debugFrozen = false; this.o.forcee = null; }

    destroy() {
      this.destroyed = true;
      clearTimeout(this._extrasId);
      window.removeEventListener('resize', this._onResize);
      window.removeEventListener('alphabette:audio', this._onAudio);
      this.canvas.remove();
    }

    /**
     * Une image. vue = { x, y, facing, state, mood, groundY, scale, visible, calme, chute, grandSaut, progression, esquive, surCarte }
     * états : IDLE, WALK, RUN, BRAKE, ANTICIPATE, JUMP, LAND, CLIMB, SIT_EDGE, GROOM, MENU_OPEN, SLEEP, DRAG, CHEER, STRETCH, WORK
     */
    frame(dt, vue) {
      if (this.destroyed || this.debugFrozen) return;
      const o = this.o;
      const dx = vue.x - o.x, dy = vue.y - o.y;
      const saut = Math.hypot(dx, dy) > 140; // apparition ou défilement brusque : pas d'élan fantôme
      o.vx = saut || dt <= 0 ? 0 : lerp(o.vx, dx / dt, Math.min(1, dt * 18));
      o.vy = saut || dt <= 0 ? 0 : lerp(o.vy, dy / dt, Math.min(1, dt * 18));
      o.x = vue.x; o.y = vue.y;
      o.mood = vue.mood; o.calme = vue.calme; o.surCarte = !!vue.surCarte;
      if (vue.state !== o.state) { const avant = o.state; o.state = vue.state; this._entrer(avant, vue.state); }
      o.facing = vue.facing || 1;
      o.taille = 92 * (vue.scale || 1.1);
      o.groundY = vue.groundY; o.visible = vue.visible; o.chute = !!vue.chute;
      o.grandSaut = !!vue.grandSaut; o.progression = vue.progression || 0; o.esquive = !!vue.esquive;
      this._animate(o.calme ? 0 : dt, dt);
      this._draw();
    }

    _entrer(avant, apres) {
      const o = this.o;
      o.debut = o.t;
      if (apres === 'ANTICIPATE') this.squash(1.08, 0.92);
      else if (apres === 'JUMP') { this.squash(0.9, 1.12); this.dust(o.x, o.y, -o.facing, 6, 1); o.envol = Math.random() < 0.3 ? 'leap' : 'jump'; }
      else if (apres === 'LAND' || apres === 'CLIMB') {
        const k = clamp(o.vy / 900, 0, 1); // plus elle tombe vite, plus elle s'écrase
        this.squash(1.1 + 0.12 * k, 0.9 - 0.1 * k);
        if (apres === 'LAND') this.dust(o.x, o.groundY, 0, 5 + Math.round(5 * k), 1);
      }
      else if (apres === 'BRAKE') { this.squash(1.08, 0.93); this.dust(o.x + o.facing * 14, o.y, o.facing, 8, 1.1); }
      else if (apres === 'MENU_OPEN') { o.hop = 1; this.squash(1.1, 0.9); o.variante = hasard(SALUT[this.opts.site] || SALUT.fr); }
      else if (apres === 'CHEER' || apres === 'STRETCH') this.squash(0.94, 1.08);
      else if (apres === 'WALK') o.funambule = o.surCarte && Math.random() < 0.22;
      if (avant === 'BRAKE') o.apresFrein = o.t;
      if (apres === 'IDLE') {
        if (avant === 'SIT_EDGE' || avant === 'SLEEP') this.squash(0.95, 1.06);
        o.variante = this._repos();
      }
      if (apres === 'GROOM') o.variante = hasard(COSY);
      if (apres === 'SIT_EDGE') o.variante = Math.random() < 0.35 ? 'peek_ledge' : 'sit_edge';
    }

    /* Pose de repos d'un nouvel épisode : la nuit, souvent la lanterne ; sinon selon le site. */
    _repos() {
      const o = this.o, h = HUMEURS[o.mood];
      if (h && FRAMES[h] && !/^(compass|watering|hourglass|lock|shield|scales|flask|wrench|notebook|files|loupe)$/.test(o.mood)) return h;
      if (this.opts.isNightCheck() && Math.random() < 0.45) return 'lantern_night';
      if (Math.random() < 0.5) return 'idle';
      return hasard(REPOS[this.opts.site] || REPOS.fr);
    }

    _animate(dt, reel) {
      const o = this.o, s = o.state;
      if (o.surprisePop > 0) o.surprisePop = Math.max(0, o.surprisePop - reel * 2.2);
      if (!dt) { o.sx = o.sy = 1; o.sxVel = o.syVel = 0; o.lean = 0; o.hop = 0; o.facingVisual = o.facing; this.particles.length = 0; return; }
      o.t += dt;
      o.hop = Math.max(0, o.hop - dt * 2.8);
      if (s === 'WALK' || s === 'RUN') o.pas += dt * (s === 'RUN' ? 13 : 10);
      if (s === 'RUN' && Math.random() < dt * 8) this.dust(o.x - o.facing * 12, o.y, -o.facing, 1, 0.6);

      /* Respiration : ±2 % en hauteur, ∓1 % en largeur, autour des pieds ; plus lente en sieste. */
      const souffle = Math.sin(o.t * (s === 'SLEEP' ? 1.5 : 2.6)) * 0.02;
      let tsx = 1 - souffle * 0.5, tsy = 1 + souffle, lean = 0;
      if (s === 'JUMP' || s === 'DRAG' || o.chute) { const k = clamp(Math.abs(o.vy) / 900, 0, 0.12); tsx = 1 - k * 0.6; tsy = 1 + k; }
      else if (s === 'ANTICIPATE' || s === 'LAND') { tsx = 1.08; tsy = 0.92; }
      else if (s === 'BRAKE') { tsx = 1.05; tsy = 0.95; lean = -0.06; }
      else if (s === 'RUN') lean = 0.05;
      else if (s === 'WALK' && o.funambule) lean = Math.sin(o.t * 3.2) * 0.09; // funambule sur le bord de la carte
      else if (s === 'CHEER' && o.mood === 'dizzy') lean = Math.sin(o.t * 8) * 0.1;
      else if (this.parle && (s === 'IDLE' || s === 'SIT_EDGE' || s === 'GROOM')) lean = Math.sin(o.t * 4.2) * 0.035; // hoche la tête en écoutant
      o.lean = lerp(o.lean, lean, Math.min(1, dt * 10));
      o.sxVel += ((tsx - o.sx) * 190 - o.sxVel * 14) * dt;
      o.syVel += ((tsy - o.sy) * 190 - o.syVel * 14) * dt;
      o.sx = clamp(o.sx + o.sxVel * dt, 0.8, 1.25);
      o.sy = clamp(o.sy + o.syVel * dt, 0.8, 1.25);
      o.facingVisual = lerp(o.facingVisual, o.facing, Math.min(1, dt * 16)); // demi-tour rapide

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.93; p.vy *= 0.93;
        if (p.type === 'dust') p.r += dt * 6;
        p.life -= p.decay * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    _pose() {
      const o = this.o, s = o.state, depuis = o.t - o.debut;
      if (o.forcee) return o.forcee;
      if (o.calme) return s === 'SIT_EDGE' ? 'sit_edge' : s === 'MENU_OPEN' ? 'wave' : 'idle';
      switch (s) {
        case 'WALK':
          if (o.mood === 'tiptoe') return 'tiptoe';
          return o.funambule ? 'tightrope' : 'walk_' + (Math.floor(o.pas) % 4);
        case 'RUN': return depuis < 0.22 ? 'dash' : 'walk_' + (Math.floor(o.pas) % 4);
        case 'BRAKE': return 'brake';
        case 'ANTICIPATE': return o.esquive ? 'duck' : 'crouch';
        case 'JUMP': return o.chute || o.grandSaut ? 'somersault' : o.envol;
        case 'LAND': return 'crouch';
        case 'CLIMB': return depuis < 0.6 ? 'hang_ledge' : 'climb_ledge';
        case 'DRAG': return 'hang_ledge';
        case 'SLEEP': return 'sit_relaxed';
        case 'STRETCH': return 'stretch_yawn';
        case 'WORK': return 'cogwheel';
        case 'SIT_EDGE': return o.variante === 'peek_ledge' ? 'peek_ledge' : 'sit_edge';
        case 'CHEER': return HUMEURS[o.mood] || 'wave';
        case 'MENU_OPEN': case 'GROOM': return o.variante;
        default:
          if (this.parle) return 'listen_ear';
          if (o.t - o.apresFrein < 0.7) return 'panting';
          return o.variante || 'idle';
      }
    }

    /* Une pose des extras pas encore chargée cède la place à la plus proche de la base. */
    _frame(nom) {
      let f = FRAMES[nom] || FRAMES.idle;
      const im = f && this.images[f.atlas];
      if (!f || !im || !im.complete || !im.naturalWidth) {
        nom = f && f.type === 'air' ? 'jump' : f && f.type === 'assise' ? 'sit_edge' : 'idle';
        f = FRAMES[nom];
      }
      const img = f && this.images[f.atlas];
      return img && img.complete && img.naturalWidth ? { nom, f, img } : null;
    }

    /* ------------------------------------------------------------ Dessin */
    _draw() {
      const ctx = this.ctx, o = this.o;
      if (this.sale) ctx.clearRect(this.sale.x, this.sale.y, this.sale.w, this.sale.h);
      else ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.sale = { x: 0, y: 0, w: 0, h: 0 };
      const choix = o.visible && this._frame(this._pose());
      if (!choix) return;
      const { nom, f, img } = choix;
      const night = Boolean(this.opts.isNightCheck());
      const pal = night ? NUIT : JOUR;
      const D = o.taille, k = D / CASE / (f.scaleComp || 1);

      let x1 = o.x - D * 1.2, x2 = o.x + D * 1.2, y1 = o.y - D * 1.4, y2 = Math.max(o.y, o.groundY) + D * 0.9;
      for (const p of this.particles) { x1 = Math.min(x1, p.x - 20); x2 = Math.max(x2, p.x + 20); y1 = Math.min(y1, p.y - 20); y2 = Math.max(y2, p.y + 20); }
      this.sale = { x: Math.floor(x1), y: Math.floor(y1), w: Math.ceil(x2 - x1) + 2, h: Math.ceil(y2 - y1) + 2 };

      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(p.life * 0.55, 0, 1);
        if (p.type === 'dust') { ctx.fillStyle = pal.dust; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, PI2); ctx.fill(); }
        else { ctx.strokeStyle = pal.accent; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.vx * 0.14, p.y + p.vy * 0.14); ctx.stroke(); }
        ctx.restore();
      }

      /* Ombre portée collée au support HTML : elle reste sur la carte pendant le saut. */
      const altitude = Math.max(0, o.groundY - o.y);
      if (!AU_SOL_SANS_OMBRE.has(nom) && o.state !== 'DRAG') {
        const so = clamp(1 - altitude / 290, 0.3, 1), e = D / CASE * 4.2;
        ctx.save();
        ctx.translate(o.x, o.groundY - 0.5);
        ctx.scale(so * o.sx * e, so * e);
        ctx.fillStyle = ctx.strokeStyle = pal.shadow;
        if (f.type === 'assise') { ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(7, 0); ctx.stroke(); }
        else {
          ctx.globalAlpha = lerp(0.85, 0.3, clamp(altitude / 180, 0, 1));
          ctx.beginPath(); ctx.ellipse(o.facing * 0.5, 0, /crouch|brake|tummy|dash/.test(nom) ? 13 : 10, 2.2, 0, 0, PI2); ctx.fill();
          if (altitude < 4) { ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(0, -0.1, 5.5, 1.1, 0, 0, PI2); ctx.fill(); }
        }
        ctx.restore();
      }

      /* Lanterne la nuit : vrai halo doré qui pulse doucement. */
      const flip = Math.abs(o.facingVisual) < 0.12 ? 0.12 * Math.sign(o.facingVisual || 1) : o.facingVisual;
      if (night && f.lumiere) {
        const lx = o.x + (f.lumiere[0] - f.anchorX) * k * flip, ly = o.y + (f.lumiere[1] - f.anchorY) * k;
        const r = D * (0.42 + Math.sin(o.t * 2.4) * 0.05);
        const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
        g.addColorStop(0, 'rgba(255,214,120,.55)'); g.addColorStop(0.45, 'rgba(255,190,90,.18)'); g.addColorStop(1, 'rgba(255,170,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, r, 0, PI2); ctx.fill();
      }

      /* L'illustration. */
      let bond = o.hop > 0 ? Math.sin((1 - o.hop) * Math.PI) * 8 : 0;
      if (o.state === 'WALK' || o.state === 'RUN') bond += Math.abs(Math.sin(o.pas * Math.PI)) * (o.state === 'RUN' ? 3 : 1.6);
      if (o.state === 'CHEER' && o.mood === 'joy') bond += Math.abs(Math.sin(o.t * 8)) * 9;
      if (o.state === 'CLIMB' && nom === 'hang_ledge') bond -= Math.sin(o.t * 6) * 1.5; // léger balancement
      ctx.save();
      if (night) { ctx.shadowColor = 'rgba(255,224,175,.45)'; ctx.shadowBlur = 14; if ('filter' in ctx) ctx.filter = 'brightness(1.12) contrast(1.04)'; }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (f.type === 'air') {
        /* En vol : penchée selon la trajectoire ; grand saut ou chute : salto complet. */
        ctx.translate(o.x, o.y - (SOL - f.anchorY) * D / CASE - bond);
        ctx.scale(flip, 1);
        ctx.rotate(nom === 'somersault' ? o.progression * PI2 : Math.atan2(o.vy, Math.abs(o.vx) + 1) * 0.25);
        ctx.scale(o.sx, o.sy);
      } else {
        const y = o.state === 'DRAG' ? o.y - D * 0.62 : o.y;
        ctx.translate(o.x, y - bond);
        ctx.scale(flip * o.sx, o.sy);
        ctx.rotate(o.lean);
      }
      ctx.drawImage(img, f.x, f.y, CASE, CASE, -f.anchorX * k, -f.anchorY * k, CASE * k, CASE * k);
      ctx.restore();

      if (o.surprisePop > 0.05) {
        ctx.save();
        ctx.globalAlpha = clamp(o.surprisePop, 0, 1);
        ctx.fillStyle = pal.accent; ctx.font = 'bold 18px Georgia, serif';
        ctx.fillText('!', o.x + 10 * o.facing, o.y - D * 0.82 - (1 - o.surprisePop) * 8);
        ctx.restore();
      }
    }
  }

  global.OctetEngineV4 = OctetEngineV4;
})(window);
