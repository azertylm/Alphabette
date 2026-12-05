/**
 * Octet Engine V2 — le corps dessin animé d'Octet (plume et lavis sépia, ombre portée sur la page).
 * Zéro dépendance • zéro cookie • zéro image • une seule queue • aucun crayon.
 * Le cerveau reste public/shared/octet-widget.js (menu, déplacements, secrets, sieste, confort) :
 * il appelle frame(dt, vue) à chaque image avec la position et l'état d'Octet.
 */
(function (global) {
  'use strict';

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const PI2 = Math.PI * 2;

  /* Palette carnet de Léonard : sépia chaud le jour, parchemin lumineux la nuit. */
  const JOUR = {
    ink: '#351f12', furLight: '#cf9660', furMid: '#9f683a', furDark: '#6b3e1f', belly: '#f8edd8',
    innerEar: '#e3a88d', blush: 'rgba(205,98,74,.30)', hatch: 'rgba(53,31,18,.40)', shadow: 'rgba(53,31,18,.23)',
    dust: '#9b7756', eyeWhite: '#fffdf7', pupil: '#23130b', nose: '#2d160c', accent: '#8c4a27', metal: '#c9b595', paper: '#f6ead0', verre: 'rgba(190,214,205,.55)'
  };
  const NUIT = {
    ink: '#f5e4ca', furLight: '#dfad77', furMid: '#b57b47', furDark: '#7d4d27', belly: '#f9ecd7',
    innerEar: '#e8ae95', blush: 'rgba(240,134,102,.36)', hatch: 'rgba(245,228,202,.44)', shadow: 'rgba(25,14,7,.40)',
    dust: '#d9ba96', eyeWhite: '#fffcf5', pupil: '#1d1008', nose: '#2a140a', accent: '#f7d290', metal: '#d8c6a4', paper: '#efe0c2', verre: 'rgba(200,230,222,.5)'
  };

  /* Chaque humeur du carnet devient un petit objet tenu dans la patte (jamais près de l'oreille). */
  const OBJETS = {
    loupe: 'loupe', peek: 'loupe', spyglass: 'longuevue', wrench: 'cle', bigkey: 'cle', hammer: 'marteau', toolbox: 'coffre',
    saw: 'scie', flask: 'fiole', notebook: 'carnet', book: 'carnet', files: 'carnet', plan: 'plan', map: 'plan',
    compass: 'boussole', watering: 'arrosoir', hourglass: 'sablier', watch: 'montre', lock: 'cadenas', shield: 'bouclier',
    scales: 'balance', umbrella: 'parapluie', lantern: 'lanterne', candle: 'bougie', tea: 'tasse', snack: 'gland', acorns: 'gland',
    gift: 'cadeau', flag: 'drapeau', dandelion: 'pissenlit', plane: 'avion', flute: 'flute', paint: 'pinceau', bell: 'cloche',
    coil: 'corde', rope: 'corde', spool: 'corde', carry: 'engrenage', idea: 'ampoule', scarf: 'echarpe'
  };

  class OctetEngineV2 {
    constructor(options = {}) {
      this.opts = Object.assign({
        parent: null,
        hitbox: null,          // zone tactile existante (le bouton qui ouvre le carnet)
        zIndex: 9990,
        isNightCheck: () => {
          const h = document.documentElement;
          return h.dataset.abTheme === 'nuit' || h.dataset.theme === 'dark' || h.classList.contains('dark') ||
            !!document.querySelector('.ab-shell[data-ab-theme="nuit"]');
        },
        onToggleMenu: null,    // ouvre ou ferme le menu existant
        onCloseMenu: null,
        onDebugPose: null      // studio photo : le cerveau déplace la zone tactile
      }, options);
      this.destroyed = false;
      this.debugFrozen = false;
      this.particles = [];
      this.sale = null;
      this.parle = false;
      this._createElements();
      this._initState();
      this._bindEvents();
      this._resize();
    }

    _createElements() {
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'octet-v2-canvas';
      this.canvas.setAttribute('aria-hidden', 'true');
      Object.assign(this.canvas.style, { position: 'fixed', left: '0', top: '0', pointerEvents: 'none', zIndex: String(this.opts.zIndex) });
      const parent = this.opts.parent || document.body;
      parent.insertBefore(this.canvas, parent.firstChild);
      this.ctx = this.canvas.getContext('2d');
    }

    _initState() {
      this.o = {
        x: -200, y: -200, vx: 0, vy: 0, facing: 1, facingVisual: 1, scale: 1.1,
        state: 'IDLE', mood: null, groundY: -200, visible: false, calme: false, chute: false,
        sx: 1, sy: 1, sxVel: 0, syVel: 0, targetSx: 1, targetSy: 1,
        t: 0, walkPhase: 0, bodyLean: 0, headTilt: 0, earLag: 0, earVel: 0, tuftLag: 0, tuftVel: 0,
        groomPhase: 0, danglePhase: 0, surprisePop: 0, hop: 0, blinkTimer: 2.2, blinkProgress: 0, expression: 'happy',
        mouseX: window.innerWidth * 0.5, mouseY: window.innerHeight * 0.5, lookX: 1, lookY: 0,
        tail: Array.from({ length: 10 }, () => ({ x: -200, y: -200 }))
      };
    }

    _bindEvents() {
      this._onResize = () => this._resize();
      this._onPointerMove = (e) => { this.o.mouseX = e.clientX; this.o.mouseY = e.clientY; };
      this._onAudio = (e) => { this.parle = !!(e.detail && e.detail.etat && e.detail.etat !== 'repos'); };
      window.addEventListener('resize', this._onResize, { passive: true });
      window.addEventListener('pointermove', this._onPointerMove, { passive: true });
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
          type: 'dust', x: x + (Math.random() - 0.5) * 16, y: y - Math.random() * 5,
          vx: dir * (30 + Math.random() * 55) + (Math.random() - 0.5) * 42, vy: -14 - Math.random() * 34,
          r: (3 + Math.random() * 4) * scale, life: 1, decay: 1.6 + Math.random() * 0.9
        });
      }
    }

    surprise() {
      const o = this.o;
      o.surprisePop = 1;
      if (o.calme) return;
      for (let i = 0; i < 4; i++) {
        const a = -Math.PI * 0.85 + i * 0.45;
        this.particles.push({ type: 'spark', x: o.x + Math.cos(a) * 14, y: o.y - 62 + Math.sin(a) * 10, vx: Math.cos(a) * 45, vy: Math.sin(a) * 45, r: 4, life: 1, decay: 2.6 });
      }
    }

    toggleMenu() { if (typeof this.opts.onToggleMenu === 'function') this.opts.onToggleMenu({ x: this.o.x, y: this.o.y }); }
    closeMenu() { if (typeof this.opts.onCloseMenu === 'function') this.opts.onCloseMenu(); }

    /** Studio photo (Playwright) : fige une pose précise. */
    debugSetPose(pose, x = window.innerWidth * 0.5, y = window.innerHeight * 0.55) {
      const o = this.o;
      this.debugFrozen = true;
      this.particles.length = 0;
      Object.assign(o, {
        x, y, groundY: pose === 'JUMP' ? y + 72 : y, facing: 1, facingVisual: 1, state: pose, mood: pose === 'MENU_OPEN' ? 'compass' : null,
        visible: true, chute: false, calme: false, t: 1.3, walkPhase: 1.1, surprisePop: 0, hop: 0,
        vx: pose === 'BRAKE' ? 95 : pose === 'JUMP' ? 140 : 0, vy: pose === 'JUMP' ? -240 : 0,
        sx: pose === 'JUMP' ? 0.84 : pose === 'BRAKE' ? 1.12 : 1, sy: pose === 'JUMP' ? 1.22 : pose === 'BRAKE' ? 0.88 : 1,
        expression: pose === 'GROOM' ? 'cozy' : pose === 'JUMP' ? 'focused' : 'happy',
        earLag: pose === 'JUMP' ? 0.25 : pose === 'BRAKE' ? -0.22 : 0.04, tuftLag: pose === 'JUMP' ? 0.22 : 0.05,
        bodyLean: pose === 'BRAKE' ? -0.22 : pose === 'JUMP' ? 0.16 : 0, headTilt: 0,
        blinkProgress: 0, groomPhase: 1.4, danglePhase: 0.8, lookX: 0.7, lookY: 0.05
      });
      this._resetTail();
      if (typeof this.opts.onDebugPose === 'function') this.opts.onDebugPose(x, y);
      this._draw();
    }

    resume() { this.debugFrozen = false; }

    destroy() {
      this.destroyed = true;
      window.removeEventListener('resize', this._onResize);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('alphabette:audio', this._onAudio);
      this.canvas.remove();
    }

    /**
     * Une image. vue = { x, y, facing, state, mood, groundY, scale, visible, calme, chute }
     * états : IDLE, WALK, RUN, BRAKE, ANTICIPATE, JUMP, LAND, SIT_EDGE, GROOM, MENU_OPEN, SLEEP, DRAG, CHEER, STRETCH, WORK
     */
    frame(dt, vue) {
      if (this.destroyed || this.debugFrozen) return;
      const o = this.o;
      const dx = vue.x - o.x, dy = vue.y - o.y;
      const saut = Math.hypot(dx, dy) > 140; // apparition ou défilement brusque : pas d'élan fantôme
      o.vx = saut || dt <= 0 ? 0 : lerp(o.vx, dx / dt, Math.min(1, dt * 18));
      o.vy = saut || dt <= 0 ? 0 : lerp(o.vy, dy / dt, Math.min(1, dt * 18));
      o.x = vue.x; o.y = vue.y;
      if (saut) this._resetTail();
      else for (const n of o.tail) { n.x += dx * 0.82; n.y += dy * 0.82; } // la queue suit, avec un léger retard
      if (vue.state !== o.state) this._entrer(o.state, vue.state);
      o.state = vue.state; o.mood = vue.mood; o.facing = vue.facing; o.scale = vue.scale;
      o.groundY = vue.groundY; o.visible = vue.visible; o.calme = vue.calme; o.chute = !!vue.chute;
      this._animate(o.calme ? 0 : dt, dt);
      this._draw();
    }

    _entrer(avant, apres) {
      const o = this.o;
      if (apres === 'ANTICIPATE') this.squash(1.12, 0.88);
      else if (apres === 'JUMP') { this.squash(0.76, 1.3); this.dust(o.x, o.y, -o.facing, 6, 1); }
      else if (apres === 'LAND') {
        const k = clamp(o.vy / 900, 0, 1); // plus elle tombe vite, plus elle s'écrase
        this.squash(1.12 + 0.16 * k, 0.88 - 0.14 * k);
        this.dust(o.x, o.groundY, 0, 4 + Math.round(5 * k), 1);
      }
      else if (apres === 'BRAKE') { this.squash(1.14, 0.88); this.dust(o.x + o.facing * 12, o.y, o.facing, 7, 1); }
      else if (apres === 'MENU_OPEN') { o.hop = 1; this.squash(1.22, 0.78); o.earVel += 3.5; }
      else if (apres === 'CHEER' || apres === 'STRETCH') this.squash(0.9, 1.14);
      else if (apres === 'IDLE' && (avant === 'SIT_EDGE' || avant === 'SLEEP')) this.squash(0.92, 1.1);
    }

    _resetTail() {
      const o = this.o;
      for (let i = 0; i < o.tail.length; i++) {
        o.tail[i].x = o.x - o.facing * (12 + i * 5) * o.scale;
        o.tail[i].y = o.y - (13 - Math.sin(i * 0.45) * 9 + Math.max(0, i - 6) * 5) * o.scale;
      }
    }

    _expression() {
      const o = this.o;
      if (o.state === 'GROOM' || o.state === 'SLEEP' || (o.state === 'CHEER' && o.mood === 'zen')) return 'cozy';
      if (o.state === 'DRAG' || o.chute || (o.state === 'CHEER' && (o.mood === 'surprise' || o.mood === 'dizzy'))) return 'surprised';
      if (o.state === 'JUMP' || o.state === 'ANTICIPATE' || o.state === 'BRAKE' || o.state === 'WORK' || o.state === 'RUN') return 'focused';
      const pres = Math.hypot(o.mouseX - o.x, o.mouseY - (o.y - 30)) < 100;
      return pres && (o.state === 'IDLE' || o.state === 'SIT_EDGE') ? 'curious' : 'happy';
    }

    _animate(dt, reel) {
      const o = this.o;
      o.t += dt;
      o.expression = this._expression();
      if (o.surprisePop > 0) o.surprisePop = Math.max(0, o.surprisePop - reel * 2.2);
      o.hop = o.calme ? 0 : Math.max(0, o.hop - reel * 2.8);

      const s = o.state;
      const souffle = Math.sin(o.t * 3.0) * 0.024;
      let lean = 0, tsx = 1 + souffle, tsy = 1 - souffle;
      if (s === 'WALK' || s === 'RUN') { o.walkPhase += dt * (s === 'RUN' ? 19 : 13.5); lean = s === 'RUN' ? 0.16 : 0.08; tsx = s === 'RUN' ? 1.08 : 1.03; tsy = s === 'RUN' ? 0.93 : 0.97; if (s === 'RUN' && dt && Math.random() < dt * 9) this.dust(o.x - o.facing * 10, o.y, -o.facing, 1, 0.65); }
      else if (s === 'BRAKE') { lean = -0.24; tsx = 1.1; tsy = 0.9; }
      else if (s === 'SIT_EDGE') { o.danglePhase += dt * 4.2; lean = 0.06; tsx = 1.04 + souffle; tsy = 0.95 - souffle; }
      else if (s === 'GROOM') { o.groomPhase += dt * 10.5; lean = -0.05; tsx = 1.05; tsy = 0.95; }
      else if (s === 'LAND') { tsx = 1.1; tsy = 0.9; }
      else if (s === 'ANTICIPATE') { lean = 0.18; tsx = 1.26; tsy = 0.74; }
      else if (s === 'JUMP') { const k = clamp(Math.abs(o.vy) / 920, 0, 0.28); tsx = 1 - k * 0.65; tsy = 1 + k; lean = clamp(o.vy * 0.00042 * o.facing, -0.25, 0.25); }
      else if (s === 'SLEEP') { const r = Math.sin(o.t * 1.6) * 0.035; lean = 0.1; tsx = 1.1 + r; tsy = 0.84 - r; }
      else if (s === 'MENU_OPEN') { const r = Math.sin(o.t * 4.2) * 0.03; tsx = 1 + r; tsy = 1 - r; }
      else if (s === 'CHEER') { const r = Math.sin(o.t * 9) * 0.05; tsx = 1 - r; tsy = 1 + r; if (o.mood === 'dizzy') lean = Math.sin(o.t * 8) * 0.2; }
      else if (s === 'STRETCH') { tsx = 0.9; tsy = 1.14; lean = -0.1; }
      else if (s === 'DRAG') { tsx = 0.92; tsy = 1.1; lean = clamp(o.vx * 0.0006 * o.facing, -0.3, 0.3); }
      else if (s === 'WORK') { lean = 0.1 + Math.sin(o.t * 14) * 0.05; }

      if (!dt) { o.sx = o.sy = 1; o.sxVel = o.syVel = 0; o.bodyLean = 0; o.headTilt = 0; o.earLag = o.tuftLag = 0; o.blinkProgress = 0; o.facingVisual = o.facing; this._resetTail(); this.particles.length = 0; return; }

      o.bodyLean = lerp(o.bodyLean, lean, Math.min(1, dt * 10));
      o.sxVel += ((tsx - o.sx) * 195 - o.sxVel * 13.5) * dt;
      o.syVel += ((tsy - o.sy) * 195 - o.syVel * 13.5) * dt;
      o.sx = clamp(o.sx + o.sxVel * dt, 0.6, 1.45);
      o.sy = clamp(o.sy + o.syVel * dt, 0.6, 1.45);
      o.facingVisual = lerp(o.facingVisual, o.facing, Math.min(1, dt * 14));

      const vx = clamp(o.vx, -700, 700), vy = clamp(o.vy, -700, 700);
      const oreille = clamp(-vy * 0.00075 - vx * 0.00095 * o.facing, -0.48, 0.48) + (s === 'SLEEP' ? -0.3 : 0);
      o.earVel += ((oreille - o.earLag) * 145 - o.earVel * 9.5) * dt;
      o.earLag += o.earVel * dt;
      const touffe = clamp(-vx * 0.0014 * o.facing - vy * 0.0008, -0.5, 0.5);
      o.tuftVel += ((touffe - o.tuftLag) * 170 - o.tuftVel * 8.5) * dt;
      o.tuftLag += o.tuftVel * dt;

      const penche = s === 'GROOM' ? -0.1 + Math.sin(o.groomPhase) * 0.09
        : s === 'JUMP' ? clamp(vy * 0.0005, -0.32, 0.32)
        : s === 'SLEEP' ? 0.34 : s === 'STRETCH' ? -0.28 : s === 'MENU_OPEN' ? 0.14
        : o.expression === 'curious' ? 0.16 : 0;
      o.headTilt = lerp(o.headTilt, penche, Math.min(1, dt * 9));

      if (o.expression === 'cozy') o.blinkProgress = lerp(o.blinkProgress, Math.PI * 0.5, Math.min(1, dt * 12));
      else {
        o.blinkTimer -= dt;
        if (o.blinkTimer <= 0) {
          o.blinkProgress += dt * 12;
          if (o.blinkProgress >= Math.PI) { o.blinkProgress = 0; o.blinkTimer = 2.4 + Math.random() * 3.6; }
        }
      }

      const ex = (o.mouseX - o.x) * o.facing, ey = o.mouseY - (o.y - 40), el = Math.hypot(ex, ey) || 1;
      o.lookX = lerp(o.lookX, clamp(ex / el, -0.55, 1), Math.min(1, dt * 10));
      o.lookY = lerp(o.lookY, clamp(ey / el, -0.75, 0.75), Math.min(1, dt * 10));

      /* La queue, unique : 10 nœuds souples. */
      const sc = o.scale, q = o.tail;
      q[0].x = o.x - o.facingVisual * 11 * sc;
      q[0].y = o.y - (s === 'SIT_EDGE' ? 10 : 14) * o.sy * sc;
      const seg = 5.4 * sc, roule = s === 'SLEEP';
      const freq = s === 'SIT_EDGE' ? 3.2 : s === 'MENU_OPEN' || s === 'CHEER' ? 6.2 : roule ? 1.2 : 4.0;
      const ampl = s === 'IDLE' || s === 'SIT_EDGE' ? 22 : roule ? 3 : 10;
      for (let i = 1; i < q.length; i++) {
        const p = q[i - 1], c = q[i];
        const sway = Math.sin(o.t * freq - i * 0.55) * ampl;
        const rx = roule ? (i < 5 ? -40 : 70) * o.facingVisual : -o.facingVisual * (44 + i * 6.5);
        const ry = roule ? (i < 5 ? 40 : -4) : -10 + Math.sin(i * 0.48) * 16 + sway - (i > 6 ? (i - 6) * 22 : 0);
        c.x += rx * dt * 0.62;
        c.y += ry * dt * 0.62;
        if (s !== 'SIT_EDGE' && s !== 'JUMP' && s !== 'DRAG') c.y = Math.min(c.y, o.y - 2 * sc); // posée sur la corniche, pas au travers
        const tx = c.x - p.x, ty = c.y - p.y, d = Math.hypot(tx, ty) || 0.001;
        c.x = p.x + (tx / d) * seg;
        c.y = p.y + (ty / d) * seg;
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.93; p.vy *= 0.93;
        if (p.type === 'dust') p.r += dt * 7.5;
        p.life -= p.decay * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    /* ------------------------------------------------------------ Dessin */
    _draw() {
      const ctx = this.ctx, o = this.o;
      if (this.sale) ctx.clearRect(this.sale.x, this.sale.y, this.sale.w, this.sale.h);
      else ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      if (!o.visible) { this.sale = { x: 0, y: 0, w: 0, h: 0 }; return; }

      const night = Boolean(this.opts.isNightCheck());
      const pal = this.pal = night ? NUIT : JOUR;
      const sc = o.scale;

      /* Zone salie : Octet, son ombre, sa queue et la poussière (le reste du calque n'est pas retouché). */
      let x1 = o.x - 90, x2 = o.x + 90, y1 = o.y - 120, y2 = Math.max(o.y, o.groundY) + 40;
      for (const p of this.particles) { x1 = Math.min(x1, p.x - 20); x2 = Math.max(x2, p.x + 20); y1 = Math.min(y1, p.y - 20); y2 = Math.max(y2, p.y + 20); }
      for (const n of o.tail) { x1 = Math.min(x1, n.x - 10); x2 = Math.max(x2, n.x + 10); y1 = Math.min(y1, n.y - 10); y2 = Math.max(y2, n.y + 10); }
      this.sale = { x: Math.floor(x1), y: Math.floor(y1), w: Math.ceil(x2 - x1) + 2, h: Math.ceil(y2 - y1) + 2 };

      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(p.life * 0.55, 0, 1);
        if (p.type === 'dust') { ctx.fillStyle = pal.dust; this._rond(p.x, p.y, p.r); }
        else { ctx.strokeStyle = pal.accent; ctx.lineWidth = 2; ctx.lineCap = 'round'; this._trait(p.x, p.y, p.x + p.vx * 0.14, p.y + p.vy * 0.14); }
        ctx.restore();
      }

      /* Ombre portée collée au support : c'est elle qui pose Octet sur la page. */
      const altitude = Math.max(0, o.groundY - o.y);
      const so = clamp(1 - altitude / 290, 0.25, 1);
      ctx.save();
      ctx.translate(o.x, o.groundY + 1.5);
      ctx.scale(so * o.sx * sc, so * sc);
      ctx.fillStyle = ctx.strokeStyle = pal.shadow;
      if (o.state === 'SIT_EDGE') { ctx.lineWidth = 2.4; ctx.lineCap = 'round'; this._trait(-17, 0, 7, 0); } // arête sous les fesses
      else {
        ctx.globalAlpha = lerp(0.8, 0.25, clamp(altitude / 180, 0, 1)); // pâlit avec la hauteur
        ctx.beginPath(); ctx.ellipse(1, 0, o.state === 'SLEEP' ? 28 : 23, 5.4, 0, 0, PI2); ctx.fill();
        if (altitude < 4) { ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(0, -0.3, 13, 2.5, 0, 0, PI2); ctx.fill(); } // contact au sol
      }
      ctx.restore();

      this._queue(ctx, pal, sc);
      this._corps(ctx, pal, night, sc);
    }

    _queue(ctx, pal, sc) {
      /* Une seule chaîne, dessinée comme une forme effilée aux courbes continues. */
      const q = this.o.tail, n = q.length, haut = [], bas = [];
      for (let i = 0; i < n; i++) {
        const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)];
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = lerp(5.2, 0.7, i / (n - 1)) * sc / 2;
        const nx = -(b.y - a.y) / d * w, ny = (b.x - a.x) / d * w;
        haut.push([q[i].x + nx, q[i].y + ny]); bas.push([q[i].x - nx, q[i].y - ny]);
      }
      const suivre = (pts) => {
        for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
        ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
      };
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.fillStyle = pal.innerEar; ctx.strokeStyle = pal.ink;
      ctx.beginPath(); ctx.moveTo(haut[0][0], haut[0][1]); suivre(haut);
      const retour = bas.slice().reverse();
      ctx.lineTo(retour[0][0], retour[0][1]); suivre(retour); ctx.closePath();
      ctx.fill(); this._plume(1.15);
      ctx.strokeStyle = pal.hatch;
      for (let i = 1; i <= 4; i++) { ctx.lineWidth = 0.8; this._trait(haut[i][0], haut[i][1], (bas[i][0] + bas[i + 1][0]) / 2, (bas[i][1] + bas[i + 1][1]) / 2); }
      ctx.restore();
    }

    _corps(ctx, pal, night, sc) {
      const o = this.o, s = o.state;
      ctx.save();
      ctx.translate(o.x, o.y);
      const flip = Math.abs(o.facingVisual) < 0.14 ? 0.14 * Math.sign(o.facingVisual || 1) : o.facingVisual;
      ctx.scale(flip * o.sx * sc, o.sy * sc);
      ctx.rotate(o.bodyLean);
      if (o.hop > 0) ctx.translate(0, -Math.sin((1 - o.hop) * Math.PI) * 9); // petit bond à l’ouverture du carnet
      if (night) { ctx.shadowColor = 'rgba(247,206,148,.34)'; ctx.shadowBlur = 12; }

      const marche = s === 'WALK' || s === 'RUN';
      const assis = s === 'SIT_EDGE';
      const pendu = s === 'DRAG' || o.chute;
      const rebond = marche ? Math.abs(Math.sin(o.walkPhase)) * (s === 'RUN' ? 5.5 : 3.6) : s === 'CHEER' && o.mood === 'joy' ? Math.abs(Math.sin(o.t * 9)) * 9 : 0;

      if (assis || pendu) {
        const a = Math.sin(o.danglePhase + (pendu ? o.t * 8 : 0)) * 0.35;
        this._patteQuiPend(4, -2, a, pal.furDark);
        this._patteQuiPend(10, -1, -a, pal.innerEar);
      } else {
        const bx = marche ? Math.cos(o.walkPhase + Math.PI) * 10 : s === 'BRAKE' ? 5 : -5;
        const by = marche ? Math.min(0, Math.sin(o.walkPhase + Math.PI) * 6) : s === 'JUMP' ? -5 : 0;
        this._pied(bx - 2, by - 1.5, s === 'JUMP' ? 0.35 : 0, pal.furDark);
      }

      ctx.save();
      ctx.translate(0, assis ? 2 : -rebond);

      ctx.fillStyle = this._lavis(-3, -24, 3, -1, -16, 23, 0.62);
      ctx.strokeStyle = pal.ink; ctx.lineWidth = 2.05;
      ctx.beginPath();
      ctx.moveTo(-12.5, -7);
      ctx.bezierCurveTo(-17.5, -14, -15, -21, -12.5, -24);
      ctx.lineTo(-14.5, -25.5);
      ctx.bezierCurveTo(-10, -32, -2, -34, 4, -32.5);
      ctx.bezierCurveTo(15.5, -30, 17.5, -14, 11.5, -6.5);
      ctx.bezierCurveTo(5, -2.5, -6, -2.5, -12.5, -7);
      ctx.closePath(); ctx.fill();
      ctx.save();
      ctx.shadowBlur = 0; ctx.clip();
      ctx.globalAlpha = 0.22; ctx.fillStyle = pal.furDark; ctx.beginPath(); ctx.ellipse(-9, -11, 8, 6, 0.3, 0, PI2); ctx.fill();
      ctx.globalAlpha = 0.35; ctx.fillStyle = pal.furLight; ctx.beginPath(); ctx.ellipse(-3, -27, 8, 4, -0.2, 0, PI2); ctx.fill();
      ctx.restore();
      ctx.beginPath(); /* contour retracé après le découpage */
      ctx.moveTo(-12.5, -7);
      ctx.bezierCurveTo(-17.5, -14, -15, -21, -12.5, -24);
      ctx.lineTo(-14.5, -25.5);
      ctx.bezierCurveTo(-10, -32, -2, -34, 4, -32.5);
      ctx.bezierCurveTo(15.5, -30, 17.5, -14, 11.5, -6.5);
      ctx.bezierCurveTo(5, -2.5, -6, -2.5, -12.5, -7);
      ctx.closePath(); this._plume(2.05);
      ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.moveTo(-12.5, -6.2); ctx.bezierCurveTo(-6, -1.7, 5, -1.7, 11.5, -5.7); ctx.lineWidth = 1; ctx.stroke();

      ctx.fillStyle = pal.belly;
      ctx.beginPath(); ctx.ellipse(5.5, -15, 6.8, 9.8, -0.14, 0, PI2); ctx.fill();
      this._hachures(pal.hatch, [[-13, -12, -9, -10.5], [-13.5, -14.5, -9, -13], [-13.5, -17, -9, -15.5], [-12.5, -19.5, -8, -17.5], [-12, -22, -8, -20], [-10.5, -24.5, -7, -22], [-9, -27, -6, -24.5], [-8, -9, -4, -7.5], [-9.5, -30, -6.5, -28], [-6, -31.5, -3.5, -29]]);

      if (!assis && !pendu) {
        const fx = marche ? Math.cos(o.walkPhase) * 11 : s === 'BRAKE' ? 9 : 3;
        const fy = marche ? Math.min(0, Math.sin(o.walkPhase) * 6.5) : s === 'JUMP' ? -6 : 0;
        this._pied(fx, fy + rebond - 1, s === 'BRAKE' ? -0.35 : s === 'JUMP' ? 0.42 : 0, pal.innerEar);
      }
      if (s === 'GROOM') this._patte(14, -29 + Math.sin(o.groomPhase) * 2.5, -0.95, pal.furDark);
      if (o.mood === 'scarf') this._objet('echarpe');

      this._tete(ctx, pal, night);
      this._bras(pal, marche);

      if (o.surprisePop > 0.05) {
        ctx.save();
        ctx.globalAlpha = clamp(o.surprisePop, 0, 1);
        ctx.fillStyle = pal.accent; ctx.font = 'bold 16px Georgia, serif';
        ctx.fillText('!', 12, -66 - (1 - o.surprisePop) * 8);
        ctx.restore();
      }
      if (s === 'CHEER' && o.mood === 'dizzy') {
        ctx.strokeStyle = pal.accent; ctx.lineWidth = 1.4;
        for (let i = 0; i < 3; i++) { const a = o.t * 5 + i * 2.1; this._croix(6 + Math.cos(a) * 17, -60 + Math.sin(a) * 5, 2.6); }
      }
      ctx.restore();
      ctx.restore();
    }

    _tete(ctx, pal, night) {
      const o = this.o;
      ctx.save();
      ctx.translate(4.5, -31.5);
      ctx.rotate(o.headTilt);

      this._oreille(7, -12.5, 0.38 + o.earLag * 0.78, 0.82, pal.furDark);

      ctx.fillStyle = this._lavis(3, -9, 2, 2, -4, 21, 0.72);
      ctx.strokeStyle = pal.ink; ctx.lineWidth = 2.05;
      ctx.beginPath();
      ctx.moveTo(-13, -3);
      ctx.bezierCurveTo(-15.5, -15.5, -3.5, -21.5, 8.5, -15);
      ctx.bezierCurveTo(15, -11.5, 21, -8, 25.5, -4.6);
      ctx.bezierCurveTo(25, -1.6, 18, 3, 8, 5.6);
      ctx.lineTo(5, 6.2);
      ctx.lineTo(-1, 6.8);
      ctx.lineTo(0.5, 4.8);
      ctx.bezierCurveTo(-7.5, 5.5, -12, 2.5, -13, -3);
      ctx.closePath(); ctx.fill(); this._plume(2.05);

      ctx.save();
      ctx.translate(-0.5, -18); ctx.rotate(o.tuftLag); ctx.scale(0.75, 0.75);
      ctx.fillStyle = pal.furLight; ctx.lineWidth = 1.65;
      ctx.beginPath(); ctx.moveTo(-2, 1); ctx.quadraticCurveTo(1, -7, 6.5, -4.5); ctx.quadraticCurveTo(3.5, -2.5, 4, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = pal.belly;
      ctx.beginPath(); ctx.ellipse(11, 0.6, 8.2, 4, -0.2, 0, PI2); ctx.fill();
      ctx.fillStyle = pal.blush;
      ctx.beginPath(); ctx.ellipse(4.2, 0.8, 4.4, 2.8, 0, 0, PI2); ctx.fill();
      this._hachures(pal.hatch, [[-9, 1, -5.5, 3], [-7, 2.5, -3.5, 4.2]]);

      const cligne = Math.sin(o.blinkProgress), clos = o.expression === 'cozy';
      this._oeil(13, -8.6, 2.7, 3.8, cligne, clos, night);
      this._oeil(6.4, -7.8, 3.8, 4.9, cligne, clos, night);

      ctx.strokeStyle = pal.ink; ctx.lineWidth = 1.15; ctx.lineCap = 'round';
      ctx.beginPath();
      if (o.expression === 'focused') { ctx.moveTo(2.5, -15.2); ctx.lineTo(10, -14); }
      else if (o.expression === 'surprised') { ctx.moveTo(2, -16.4); ctx.quadraticCurveTo(6, -19, 10, -16); }
      else { ctx.moveTo(2.5, -15.2); ctx.quadraticCurveTo(6, -16.8, 9.5, -15.4); }
      ctx.stroke();

      const frisson = Math.sin(o.t * 11.5) * (o.state === 'IDLE' || o.state === 'GROOM' ? 0.55 : 0.15);
      ctx.fillStyle = pal.nose;
      ctx.beginPath(); ctx.ellipse(25, -4.4 + frisson, 2.5, 2, -0.18, 0, PI2); ctx.fill();
      ctx.fillStyle = '#fff'; this._rond(25.6, -5.1 + frisson, 0.7);

      ctx.strokeStyle = pal.ink; ctx.lineWidth = 1.55;
      ctx.beginPath();
      if (this.parle && !o.calme) { ctx.fillStyle = pal.nose; ctx.ellipse(16.5, 1.6, 2.4, 0.8 + Math.abs(Math.sin(o.t * 12)) * 2, 0, 0, PI2); ctx.fill(); }
      else if (o.expression === 'surprised' || o.state === 'STRETCH') ctx.arc(16, 1.4, 2, 0, PI2);
      else if (o.state === 'MENU_OPEN' || o.state === 'CHEER') { ctx.moveTo(13, 0.8); ctx.quadraticCurveTo(16.8, 4.6, 20.2, 0); }
      else { ctx.moveTo(13.5, 0.8); ctx.quadraticCurveTo(16.5, 2.8, 19.5, 0); }
      ctx.stroke();

      for (let m = -1; m <= 1; m++) {
        ctx.beginPath(); ctx.moveTo(19.5, -1.8 + m * 1.2);
        ctx.quadraticCurveTo(26, -3 + m * 3.4 + frisson, 34, -1 + m * 4.6 + frisson * 1.6);
        this._plume(0.8, 0.8);
      }
      ctx.globalAlpha = 1;

      this._oreille(-9.2, -10.5, -0.34 + o.earLag, 1.08, pal.furMid);
      ctx.restore();
    }

    _bras(pal, marche) {
      const o = this.o, s = o.state, nom = OBJETS[o.mood];
      const tient = nom && nom !== 'echarpe' && s !== 'GROOM' && s !== 'SLEEP' && s !== 'SIT_EDGE';
      if (s === 'GROOM') this._patte(12 + Math.cos(o.groomPhase) * 2.2, -27 + Math.sin(o.groomPhase) * 2.8, -1.15, pal.innerEar);
      else if (tient) { this._objet(nom); this._patte(9.5, -19, 0.1, pal.innerEar); }
      else if (s === 'MENU_OPEN' || (s === 'CHEER' && o.mood !== 'zen')) this._patte(10, -21, -0.65 + Math.sin(o.t * 9.5) * 0.32, pal.innerEar);
      else if (s === 'SIT_EDGE') this._patte(9, -15, 0.45, pal.innerEar);
      else if (s === 'SLEEP') this._patte(9, -9, 0.2, pal.innerEar);
      else if (s === 'STRETCH' || s === 'DRAG') this._patte(12, -27, -1.1, pal.innerEar);
      else this._patte(9.5, -20, s === 'JUMP' ? -0.78 : marche ? Math.sin(o.walkPhase) * 0.42 : 0.15, pal.innerEar);
    }

    /* Petits accessoires à la plume, tenus devant la patte (repère local : 19,-21). */
    _objet(nom) {
      const c = this.ctx, p = this.pal;
      c.save();
      c.strokeStyle = p.ink; c.fillStyle = p.paper; c.lineWidth = 1.5; c.lineCap = 'round'; c.lineJoin = 'round';
      if (nom === 'echarpe') { c.fillStyle = p.accent; this._forme([[-6, -30], [12, -27], [10, -23], [-7, -25]]); this._forme([[-5, -26], [-11, -14], [-6, -13], [-1, -25]]); c.restore(); return; }
      c.translate(20, -20);
      switch (nom) {
        case 'loupe': c.fillStyle = p.verre; this._disque(5, -5, 6.5); this._trait(0.5, -0.5, -5, 5); break;
        case 'longuevue': c.fillStyle = p.metal; this._forme([[-5, -1], [11, -9], [14, -4], [-3, 3]]); this._trait(3, -5, 5, -1); break;
        case 'cle': c.lineWidth = 3; this._trait(-3, 4, 6, -5); c.lineWidth = 1.5; c.fillStyle = p.metal; this._disque(8, -7, 4); this._trait(8, -7, 12, -11); break;
        case 'marteau': c.lineWidth = 2.4; this._trait(-2, 5, 6, -7); c.fillStyle = p.metal; this._forme([[1, -11], [4, -14], [13, -6], [10, -3]]); break;
        case 'scie': c.fillStyle = p.metal; this._forme([[0, -2], [16, -8], [14, -4], [12, -5], [10, -2], [8, -3], [6, 0], [4, -1], [2, 2]]); break;
        case 'coffre': c.fillStyle = p.accent; this._forme([[-2, -5], [14, -5], [14, 6], [-2, 6]]); this._trait(3, -9, 9, -9); this._trait(3, -9, 3, -5); this._trait(9, -9, 9, -5); break;
        case 'fiole': c.fillStyle = p.verre; this._forme([[3, -11], [7, -11], [7, -5], [12, 4], [-2, 4], [3, -5]]); c.fillStyle = p.accent; this._rond(5, 0, 2); break;
        case 'carnet': this._forme([[-2, -9], [6, -7], [6, 5], [-2, 3]]); this._forme([[6, -7], [14, -9], [14, 3], [6, 5]]); this._trait(0, -4, 4, -3); this._trait(8, -3, 12, -4); break;
        case 'plan': this._forme([[-2, -8], [14, -9], [13, 5], [-1, 6]]); c.setLineDash([2, 2]); this._trait(1, 2, 10, -5); c.setLineDash([]); this._croix(10, -5, 2); break;
        case 'boussole': this._disque(5, -3, 7); c.strokeStyle = p.accent; c.lineWidth = 2; this._trait(2, 1, 8, -7); break;
        case 'arrosoir': c.fillStyle = p.metal; this._forme([[-2, -7], [8, -7], [9, 5], [-3, 5]]); this._trait(8, -2, 15, -9); this._trait(13, -11, 17, -7); break;
        case 'sablier': this._forme([[0, -10], [10, -10], [0, 5], [10, 5]]); this._trait(-1, -10, 11, -10); this._trait(-1, 5, 11, 5); break;
        case 'montre': this._disque(5, -2, 6.5); this._trait(5, -2, 5, -6); this._trait(5, -2, 8, -1); this._disque(5, -10, 1.8); break;
        case 'cadenas': c.beginPath(); c.arc(5, -4, 4, Math.PI, 0); c.stroke(); c.fillStyle = p.metal; this._forme([[-1, -4], [11, -4], [11, 5], [-1, 5]]); this._trait(5, -1, 5, 2); break;
        case 'bouclier': c.fillStyle = p.metal; this._forme([[-1, -10], [12, -10], [11, 0], [5.5, 6], [0, 0]]); this._trait(5.5, -8, 5.5, 3); break;
        case 'balance': this._trait(5, -11, 5, 5); this._trait(-3, -9, 13, -9); for (const x of [-3, 13]) { this._trait(x, -9, x - 3, -2); this._trait(x, -9, x + 3, -2); this._trait(x - 3, -2, x + 3, -2); } break;
        case 'parapluie': c.fillStyle = p.accent; c.beginPath(); c.arc(-8, -38, 26, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); this._trait(-8, -38, -2, 4); break;
        case 'lanterne': c.fillStyle = '#f2c14e'; this._forme([[0, -5], [10, -5], [11, 6], [-1, 6]]); c.beginPath(); c.arc(5, -5, 4.5, Math.PI, 0); c.stroke(); break;
        case 'bougie': this._forme([[2, -5], [8, -5], [8, 6], [2, 6]]); c.fillStyle = '#f2a33c'; c.beginPath(); c.ellipse(5, -10, 2.2, 4 + Math.sin(this.o.t * 13) * 0.6, 0, 0, PI2); c.fill(); break;
        case 'tasse': this._forme([[-1, -4], [11, -4], [9, 5], [1, 5]]); c.beginPath(); c.arc(11, -1, 3, -1.4, 1.4); c.stroke(); this._trait(3, -8, 5, -12); this._trait(7, -8, 9, -12); break;
        case 'gland': c.fillStyle = p.furMid; this._disque(5, 0, 5); c.fillStyle = p.furDark; this._forme([[-1, -2], [11, -2], [8, -7], [2, -7]]); this._trait(5, -7, 6, -10); break;
        case 'cadeau': c.fillStyle = p.accent; this._forme([[-1, -6], [12, -6], [12, 6], [-1, 6]]); c.strokeStyle = p.paper; this._trait(5.5, -6, 5.5, 6); c.strokeStyle = p.ink; this._disque(3, -8, 2.2); this._disque(8, -8, 2.2); break;
        case 'drapeau': this._trait(0, 7, 3, -22); c.fillStyle = p.accent; this._forme([[3, -22], [18, -18], [2, -12]]); break;
        case 'pissenlit': this._trait(-1, 5, 6, -24); c.lineWidth = 0.9; for (let a = 0; a < PI2; a += 0.52) this._trait(6, -24, 6 + Math.cos(a) * 9, -24 + Math.sin(a) * 9); break;
        case 'avion': this._forme([[-2, -4], [18, -13], [8, 3], [6, -3]]); this._trait(6, -3, 18, -13); break;
        case 'flute': c.fillStyle = p.furLight; this._forme([[-4, -9], [17, -1], [16, 2], [-5, -6]]); for (const x of [2, 7, 12]) this._rond(x, -5 + x * 0.38, 0.9); break;
        case 'pinceau': c.lineWidth = 2.2; this._trait(-3, 6, 8, -8); c.fillStyle = p.accent; this._forme([[6, -9], [14, -17], [11, -6]]); break;
        case 'cloche': c.fillStyle = '#d9a441'; c.beginPath(); c.moveTo(-1, 3); c.quadraticCurveTo(0, -11, 5.5, -11); c.quadraticCurveTo(11, -11, 12, 3); c.closePath(); c.fill(); c.stroke(); this._disque(5.5, 5, 1.8); break;
        case 'corde': c.strokeStyle = p.furDark; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(5, -2 + i * 1.5, 8 - i, 5 - i, 0.2, 0, PI2); c.stroke(); } break;
        case 'engrenage': c.fillStyle = p.metal; for (let a = 0; a < PI2; a += 0.785) this._trait(5, -3, 5 + Math.cos(a) * 9, -3 + Math.sin(a) * 9); this._disque(5, -3, 6); this._disque(5, -3, 2); break;
        case 'ampoule': c.translate(-6, -42); c.fillStyle = '#f7d774'; this._disque(0, 0, 6); this._forme([[-3, 5], [3, 5], [2, 9], [-2, 9]]); for (const a of [-2.6, -1.57, -0.5]) this._trait(Math.cos(a) * 9, Math.sin(a) * 9, Math.cos(a) * 13, Math.sin(a) * 13); break;
      }
      c.restore();
    }

    _lavis(x0, y0, r0, x1, y1, r1, mi) {
      const g = this.ctx.createRadialGradient(x0, y0, r0, x1, y1, r1), p = this.pal;
      g.addColorStop(0, p.furLight); g.addColorStop(mi, p.furMid); g.addColorStop(1, p.furDark);
      return g;
    }
    _rond(x, y, r) { const c = this.ctx; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); }
    _disque(x, y, r) { this._rond(x, y, r); this.ctx.stroke(); }
    _trait(x1, y1, x2, y2) { const c = this.ctx; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    _croix(x, y, r) { this._trait(x - r, y, x + r, y); this._trait(x, y - r, x, y + r); }
    _forme(pts) { const c = this.ctx; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); c.stroke(); }

    _hachures(color, lines) {
      const c = this.ctx;
      c.save(); c.strokeStyle = color; c.lineWidth = 0.75; c.lineCap = 'round';
      for (const [x1, y1, x2, y2] of lines) { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2 - 0.7, (y1 + y2) / 2 + 0.9, x2, y2); c.stroke(); }
      c.restore();
    }

    _pied(x, y, angle, fill) {
      const c = this.ctx;
      c.save(); c.translate(x, y); c.rotate(angle);
      c.fillStyle = fill; c.strokeStyle = this.pal.ink; c.lineWidth = 1.75;
      c.beginPath(); c.ellipse(3.5, -1.6, 7.6, 3.5, 0, 0, PI2); c.fill(); c.stroke();
      this._trait(8.5, -2.2, 10.5, -2); this._trait(8.2, -0.5, 10.2, -0.3);
      c.restore();
    }
    _patteQuiPend(x, y, angle, fill) {
      const c = this.ctx;
      c.save(); c.translate(x, y); c.rotate(angle);
      c.fillStyle = fill; c.strokeStyle = this.pal.ink; c.lineWidth = 1.75;
      c.beginPath(); c.ellipse(1, 6.5, 3.6, 7.4, -0.15, 0, PI2); c.fill(); c.stroke();
      c.restore();
    }
    _patte(x, y, angle, fill) {
      const c = this.ctx;
      c.save(); c.translate(x, y); c.rotate(angle);
      c.fillStyle = fill; c.strokeStyle = this.pal.ink; c.lineWidth = 1.65;
      c.beginPath(); c.ellipse(4.2, 0.8, 5.4, 3.1, 0.18, 0, PI2); c.fill(); c.stroke();
      c.restore();
    }
    _oreille(x, y, angle, scale, outer) {
      const c = this.ctx, p = this.pal;
      c.save(); c.translate(x, y); c.rotate(angle); c.scale(scale, scale);
      c.fillStyle = outer; c.strokeStyle = p.ink;
      c.beginPath(); c.ellipse(-2, -6.5, 10.2, 11.6, -0.22, 0, PI2); c.fill(); this._plume(1.9);
      const g = c.createLinearGradient(0, -13, 0, 3);
      g.addColorStop(0, p.innerEar); g.addColorStop(0.65, p.innerEar); g.addColorStop(1, 'rgba(227,168,141,0)');
      c.fillStyle = g;
      c.beginPath(); c.ellipse(-1.2, -5.8, 6.4, 7.6, -0.22, 0, PI2); c.fill();
      c.lineWidth = 0.9; c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(-6.5, -10, -1.5, -12); c.stroke();
      this._hachures(p.hatch, [[-5.5, -2, -3, -0.5], [-6.5, -6, -4.4, -4.2]]);
      c.restore();
    }
    /* Trait de plume ; la nuit, un liseré sombre le détache de n'importe quel fond. */
    _plume(w, alpha = 1) {
      const c = this.ctx, avant = c.strokeStyle;
      if (this.pal === NUIT) { c.save(); c.shadowBlur = 0; c.globalCompositeOperation = 'destination-over'; c.strokeStyle = 'rgba(25,14,7,.75)'; c.lineWidth = w + 1.8; c.stroke(); c.restore(); }
      c.globalAlpha = alpha; c.strokeStyle = avant; c.lineWidth = w; c.stroke(); c.globalAlpha = 1;
    }
    _oeil(x, y, rx, ry, cligne, clos, night) {
      const c = this.ctx, p = this.pal;
      c.save(); c.translate(x, y);
      if (clos || cligne > 0.72) {
        c.strokeStyle = p.ink; c.lineWidth = 1.85; c.lineCap = 'round';
        c.beginPath(); c.arc(0, 1, rx * 0.92, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
        c.restore(); return;
      }
      const h = ry * (1 - cligne * 0.85);
      c.fillStyle = p.eyeWhite; c.strokeStyle = p.ink; c.lineWidth = 1.55;
      c.beginPath(); c.ellipse(0, 0, rx, h, 0, 0, PI2); c.fill(); c.stroke();
      const k = night ? 0.68 : 0.64, px = this.o.lookX * rx * 0.34, py = this.o.lookY * h * 0.28;
      c.fillStyle = p.pupil;
      c.beginPath(); c.ellipse(px, py, rx * k, h * (k + 0.05), 0, 0, PI2); c.fill();
      c.fillStyle = '#fff';
      this._rond(px + rx * 0.22, py - h * 0.26, rx * 0.25);
      this._rond(px - rx * 0.18, py + h * 0.24, rx * 0.12);
      c.restore();
    }
  }

  global.OctetEngineV2 = OctetEngineV2;
})(window);
