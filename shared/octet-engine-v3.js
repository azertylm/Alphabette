/**
 * Octet Engine V3 — la vraie planche illustrée d'Octet (8 poses, /assets/img/octet-atlas.webp)
 * animée à 60 images/s : ombre portée sur la page, élan, écrasement, poussière.
 * Zéro bibliothèque • zéro cookie • une seule image du site, chargée une fois.
 * Le cerveau reste public/shared/octet-widget.js (carnet, déplacements, secrets, sieste, confort) :
 * il appelle frame(dt, vue) à chaque image avec la position et l'état d'Octet.
 * Planche : scripts/build-octet-atlas.mjs (cases de 256 px, pieds à y = 242).
 */
(function (global) {
  'use strict';

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const PI2 = Math.PI * 2;
  const CASE = 256, SOL = 242;

  /* Position de chaque pose dans l'atlas et point d'ancrage (identiques à public/assets/img/octet-atlas.json). */
  const POSES = {
    walk_0: [0, 0, 128, 242], walk_1: [256, 0, 128, 242], walk_2: [512, 0, 128, 242], walk_3: [768, 0, 128, 242],
    idle: [0, 256, 128, 242], crouch: [256, 256, 128, 242], jump: [512, 256, 128, 135], sit_edge: [768, 256, 128, 192]
  };
  const JOUR = { shadow: 'rgba(53,31,18,.24)', dust: '#9b7756', accent: '#8c4a27' };
  const NUIT = { shadow: 'rgba(10,6,3,.55)', dust: '#d9ba96', accent: '#f7d290' };

  class OctetEngineV3 {
    constructor(options = {}) {
      this.opts = Object.assign({
        parent: null,
        hitbox: null,
        zIndex: 9990,
        atlas: '/assets/img/octet-atlas.webp',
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
      this.atlas = new Image();
      this.atlas.decoding = 'async';
      this.atlas.onload = () => { if (!this.destroyed) this._draw(); };
      this.atlas.src = this.opts.atlas;
      this.o = {
        x: -300, y: -300, vx: 0, vy: 0, facing: 1, facingVisual: 1, taille: 104,
        state: 'IDLE', mood: null, groundY: -300, visible: false, calme: false, chute: false,
        sx: 1, sy: 1, sxVel: 0, syVel: 0, t: 0, pas: 0, lean: 0, hop: 0, surprisePop: 0
      };
      this._createElements();
      this._bindEvents();
      this._resize();
    }

    _createElements() {
      this.canvas = document.createElement('canvas');
      this.canvas.id = 'octet-v3-canvas';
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

    /** Studio photo (Playwright) : fige une pose précise (IDLE, WALK, SIT_EDGE, ANTICIPATE, JUMP, BRAKE, MENU_OPEN…). */
    debugSetPose(pose, x = window.innerWidth * 0.5, y = window.innerHeight * 0.55, options = {}) {
      const o = this.o;
      this.debugFrozen = true;
      this.particles.length = 0;
      Object.assign(o, {
        x, y, groundY: options.groundY != null ? options.groundY : pose === 'JUMP' ? y + 72 : y,
        facing: 1, facingVisual: 1, state: pose, mood: null, visible: true, chute: false, calme: false,
        t: 0, pas: options.pas || 0, hop: 0, surprisePop: 0, sx: 1, sy: 1,
        vx: pose === 'JUMP' ? 260 : 0, vy: pose === 'JUMP' ? -120 : 0, lean: 0,
        taille: options.taille || o.taille || 104
      });
      if (typeof this.opts.onDebugPose === 'function') this.opts.onDebugPose(x, y);
      this._draw();
    }

    resume() { this.debugFrozen = false; }

    destroy() {
      this.destroyed = true;
      window.removeEventListener('resize', this._onResize);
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
      if (vue.state !== o.state) this._entrer(o.state, vue.state);
      o.state = vue.state; o.mood = vue.mood; o.facing = vue.facing || 1;
      o.taille = 92 * (vue.scale || 1.1);
      o.groundY = vue.groundY; o.visible = vue.visible; o.calme = vue.calme; o.chute = !!vue.chute;
      this._animate(o.calme ? 0 : dt, dt);
      this._draw();
    }

    _entrer(avant, apres) {
      const o = this.o;
      if (apres === 'ANTICIPATE') this.squash(1.08, 0.92);
      else if (apres === 'JUMP') { this.squash(0.9, 1.12); this.dust(o.x, o.y, -o.facing, 6, 1); }
      else if (apres === 'LAND') {
        const k = clamp(o.vy / 900, 0, 1); // plus elle tombe vite, plus elle s'écrase
        this.squash(1.1 + 0.12 * k, 0.9 - 0.1 * k);
        this.dust(o.x, o.groundY, 0, 5 + Math.round(5 * k), 1);
      }
      else if (apres === 'BRAKE') { this.squash(1.08, 0.93); this.dust(o.x + o.facing * 14, o.y, o.facing, 7, 1); }
      else if (apres === 'MENU_OPEN') { o.hop = 1; this.squash(1.1, 0.9); }
      else if (apres === 'CHEER' || apres === 'STRETCH') this.squash(0.94, 1.08);
      else if (apres === 'IDLE' && (avant === 'SIT_EDGE' || avant === 'SLEEP')) this.squash(0.95, 1.06);
    }

    _animate(dt, reel) {
      const o = this.o, s = o.state;
      if (o.surprisePop > 0) o.surprisePop = Math.max(0, o.surprisePop - reel * 2.2);
      if (!dt) { o.sx = o.sy = 1; o.sxVel = o.syVel = 0; o.lean = 0; o.hop = 0; o.facingVisual = o.facing; this.particles.length = 0; return; }
      o.t += dt;
      o.hop = Math.max(0, o.hop - dt * 2.8);
      if (s === 'WALK' || s === 'RUN' || s === 'WORK') o.pas += dt * (s === 'RUN' ? 13 : s === 'WORK' ? 5 : 10);
      if (s === 'RUN' && Math.random() < dt * 8) this.dust(o.x - o.facing * 12, o.y, -o.facing, 1, 0.6);

      /* Respiration : ±1,8 % autour des pieds ; plus lente en sieste. */
      const souffle = Math.sin(o.t * (s === 'SLEEP' ? 1.6 : 2.6)) * 0.018;
      let tsx = 1 - souffle * 0.5, tsy = 1 + souffle, lean = 0;
      if (s === 'JUMP' || s === 'DRAG' || o.chute) { const k = clamp(Math.abs(o.vy) / 900, 0, 0.12); tsx = 1 - k * 0.6; tsy = 1 + k; }
      else if (s === 'ANTICIPATE' || s === 'LAND') { tsx = 1.08; tsy = 0.92; }
      else if (s === 'BRAKE') { tsx = 1.06; tsy = 0.94; lean = -0.12; }
      else if (s === 'RUN') lean = 0.05;
      else if (s === 'STRETCH') { tsx = 0.95; tsy = 1.07; }
      else if (s === 'CHEER' && o.mood === 'dizzy') lean = Math.sin(o.t * 8) * 0.12;
      else if (s === 'GROOM' || (s === 'IDLE' && this.parle)) lean = Math.sin(o.t * 5) * 0.03;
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
      const o = this.o, s = o.state;
      if (s === 'WALK' || s === 'RUN' || s === 'WORK') return 'walk_' + (Math.floor(o.pas) % 4);
      if (s === 'JUMP' || s === 'DRAG' || o.chute || (s === 'CHEER' && o.mood === 'joy')) return 'jump';
      if (s === 'ANTICIPATE' || s === 'LAND' || s === 'BRAKE' || s === 'SLEEP') return 'crouch';
      if (s === 'SIT_EDGE') return 'sit_edge';
      return 'idle';
    }

    /* ------------------------------------------------------------ Dessin */
    _draw() {
      const ctx = this.ctx, o = this.o;
      if (this.sale) ctx.clearRect(this.sale.x, this.sale.y, this.sale.w, this.sale.h);
      else ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.sale = { x: 0, y: 0, w: 0, h: 0 };
      if (!o.visible || !this.atlas.complete || !this.atlas.naturalWidth) return;

      const night = Boolean(this.opts.isNightCheck());
      const pal = night ? NUIT : JOUR;
      const D = o.taille, k = D / CASE;

      let x1 = o.x - D * 0.75, x2 = o.x + D * 0.75, y1 = o.y - D * 1.15, y2 = Math.max(o.y, o.groundY) + D * 0.5;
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
      const nom = this._pose(), altitude = Math.max(0, o.groundY - o.y);
      const so = clamp(1 - altitude / 290, 0.3, 1);
      ctx.save();
      ctx.translate(o.x, o.groundY - 0.5);
      ctx.scale(so * o.sx * k * 4.2, so * k * 4.2);
      ctx.fillStyle = ctx.strokeStyle = pal.shadow;
      if (nom === 'sit_edge') { ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(7, 0); ctx.stroke(); }
      else {
        ctx.globalAlpha = lerp(0.85, 0.3, clamp(altitude / 180, 0, 1));
        ctx.beginPath(); ctx.ellipse(o.facing * 0.5, 0, nom === 'crouch' ? 12 : 10, 2.2, 0, 0, PI2); ctx.fill();
        if (altitude < 4) { ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(0, -0.1, 5.5, 1.1, 0, 0, PI2); ctx.fill(); }
      }
      ctx.restore();

      /* L'illustration. */
      const [fx, fy, ax, ay] = POSES[nom];
      const flip = Math.abs(o.facingVisual) < 0.12 ? 0.12 * Math.sign(o.facingVisual || 1) : o.facingVisual;
      let bond = o.hop > 0 ? Math.sin((1 - o.hop) * Math.PI) * 8 : 0;
      if (o.state === 'WALK' || o.state === 'RUN') bond += Math.abs(Math.sin(o.pas * Math.PI)) * (o.state === 'RUN' ? 3 : 1.6);
      if (o.state === 'CHEER' && o.mood === 'joy' && !o.calme) bond += Math.abs(Math.sin(o.t * 8)) * 9;
      ctx.save();
      if (night) { ctx.shadowColor = 'rgba(255,224,175,.45)'; ctx.shadowBlur = 14; if ('filter' in ctx) ctx.filter = 'brightness(1.12) contrast(1.04)'; }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (nom === 'jump') {
        /* En vol : penchée selon la trajectoire, tournée autour du corps. */
        ctx.translate(o.x, o.y - (SOL - ay) * k - bond);
        ctx.scale(flip, 1);
        ctx.rotate(Math.atan2(o.vy, Math.abs(o.vx) + 1) * 0.25);
        ctx.scale(o.sx, o.sy);
      } else {
        ctx.translate(o.x, o.y - bond);
        ctx.scale(flip * o.sx, o.sy);
        ctx.rotate(o.lean);
      }
      ctx.drawImage(this.atlas, fx, fy, CASE, CASE, -ax * k, -ay * k, D, D);
      ctx.restore();

      if (o.surprisePop > 0.05) {
        ctx.save();
        ctx.globalAlpha = clamp(o.surprisePop, 0, 1);
        ctx.fillStyle = pal.accent; ctx.font = 'bold 18px Georgia, serif';
        ctx.fillText('!', o.x + 10 * o.facing, o.y - D * 0.78 - (1 - o.surprisePop) * 8);
        ctx.restore();
      }
    }
  }

  global.OctetEngineV3 = OctetEngineV3;
})(window);
