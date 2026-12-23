/** Le monde 3D de LIDARSOL : un archipel relevé au laser, sept quartiers, un objet plein par application. WebGL 2, sans bibliothèque. */
import { FS_OBJ, VS_OBJ, modele, mul, persp } from '../habit/moteur.js';

const Q = window.LIDARSOL.quartiers, n = Q.length, racine = document.documentElement;
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches || racine.dataset.calme === 'oui' || 'abSimple' in racine.dataset;
const jour = () => racine.dataset.abTheme === 'jour';
const toile = document.getElementById('monde'), mobile = Math.min(innerWidth, innerHeight) < 600;
const centres = Q.map((_, i) => [13 * Math.sin(i * 1.35), -36 * i]);
const rayon = (i) => (Q[i].applis.length > 8 ? 5.0 : Q[i].applis.length > 5 ? 4.1 : 3.3);

/* ------------------------------------------------------------------ Relief (même formule ici et dans la carte graphique) */
const HAUTEUR = `uniform vec2 ctr[${n}];
float relief(vec2 p,out float mer){float d=1e3;vec2 c=ctr[0];for(int i=0;i<${n};i++){float e=distance(p,ctr[i]);if(e<d){d=e;c=ctr[i];}}
 float bord=d+1.6*sin(atan(p.y-c.y,p.x-c.x)*5.+c.y)+.8*sin(p.x*1.7)*cos(p.y*1.3);float ile=smoothstep(17.,11.,bord),plat=smoothstep(6.2,10.,d),av=smoothstep(5.,-4.,p.y-c.y);
 float b=.5+.28*sin(p.x*.62+c.y)*cos(p.y*.55)+.14*sin(p.x*1.5-p.y*1.1)+.08*sin(p.x*3.1+p.y*2.7);
 mer=1.-smoothstep(.02,.2,ile);return ile*(.55+plat*(.12+av*6.2*b*b));}`;
const VS_TERRE = `#version 300 es
precision highp float;layout(location=0) in vec3 g;uniform mat4 vp;uniform vec3 oeil,cible;uniform float t,onde,ratio,jour;out vec4 k;${HAUTEUR}
vec3 rampe(float x){x=clamp(x,0.,1.);vec3 a=vec3(.27,.17,.80),b=vec3(.13,.44,1.),c=vec3(.07,.76,.70),d=vec3(.70,.88,.23),e=vec3(1.,.69,.10),g=vec3(1.,.32,.20);
 return x<.2?mix(a,b,x*5.):x<.4?mix(b,c,x*5.-1.):x<.6?mix(c,d,x*5.-2.):x<.8?mix(d,e,x*5.-3.):mix(e,g,x*5.-4.);}
void main(){float mer;float h=relief(g.xy,mer);vec3 p=vec3(g.x,h,g.y);
 if(mer>.5)p.y=-.05+.10*sin(g.x*.8+t*1.1)*cos(g.y*.7-t*.8)+.04*sin(g.x*2.3-t*1.7);
 float d=distance(p,oeil);float r=distance(p.xz,cible.xz);float s=smoothstep(1.3,0.,abs(r-onde))*step(.01,onde);
 vec3 sol=normalize(vec3(.16,.085,-1.));vec2 dv=normalize(p.xz-oeil.xz);float reflet=mer>.5?pow(max(dot(dv,normalize(sol.xz)),0.),90.)*(.55+.45*sin(g.x*7.+t*3.+g.y*3.)):0.;
 vec3 c=mer>.5?mix(vec3(.15,.13,.55),vec3(.13,.36,.95),.5+3.*p.y):rampe(.10+h/4.6+.16*smoothstep(10.,1.,distance(p.xz,cible.xz))*(.5+.5*sin(distance(p.xz,cible.xz)*1.1-t*.6)));
 c=mix(c,c*.62,jour);c+=reflet*vec3(1.,.66,.2)*(1.6-jour)+s*vec3(1.,.75,.35)*(1.-.5*jour);
 float f=smoothstep(95.,30.,d)*smoothstep(.8,3.,d);f*=mer>.5?.62+reflet:.95;k=vec4(c,clamp(f+s*.4,0.,1.));
 gl_Position=vp*vec4(p,1.);gl_PointSize=clamp((34.+14.*s+9.*reflet)*(.65+.7*g.z)/d,1.35,5.5)*ratio;}`;
const VS_DECOR = `#version 300 es
precision highp float;layout(location=0) in vec3 g;uniform mat4 vp,m;uniform vec3 oeil,cible;uniform float onde,ratio,jour,vis;out vec4 k;
void main(){vec4 p=m*vec4(g,1.);float d=distance(p.xyz,oeil),r=distance(p.xz,cible.xz),s=smoothstep(1.6,0.,abs(r-onde))*step(.01,onde);
 vec3 c=mix(vec3(.30,.55,1.),vec3(1.,.72,.24),smoothstep(-.6,.55,g.y));c=mix(c,c*.55,jour)+s*vec3(.7,.5,.25);float f=smoothstep(60.,22.,d)*.9*vis;k=vec4(c,clamp(f,0.,1.));
 gl_Position=vp*p;gl_PointSize=clamp(32./d,1.3,3.6)*ratio;}`;
const FS_POINT = `#version 300 es
precision mediump float;in vec4 k;out vec4 o;void main(){vec2 u=gl_PointCoord-.5;if(dot(u,u)>.25)discard;o=vec4(k.rgb*k.a,k.a);}`;
const VS_CIEL = `#version 300 es
precision highp float;out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p;gl_Position=vec4(p,1.,1.);}`;
const FS_CIEL = `#version 300 es
precision highp float;in vec2 u;uniform vec3 av,dr,ha;uniform vec2 ouv,dec;uniform float t,jour;out vec4 o;
float al(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
void main(){vec2 q=(u-dec)*ouv;vec3 d=normalize(av+dr*q.x+ha*q.y);vec3 sol=normalize(vec3(.16,.085,-1.));float a=acos(clamp(dot(d,sol),-1.,1.));float y=d.y;
 vec3 nuit=mix(vec3(.13,.07,.26),vec3(.035,.028,.105),smoothstep(-.02,.42,y));nuit+=vec3(.62,.20,.16)*exp(-abs(y)*7.)*exp(-a*1.15)+vec3(.95,.42,.10)*exp(-a*5.2)*.75;
 vec3 clair=mix(vec3(.99,.94,.89),vec3(.80,.86,.97),smoothstep(-.02,.5,y));clair+=vec3(.12,.02,-.10)*exp(-a*2.2);
 vec3 c=mix(nuit,clair,jour);
 float R=.105;float g=smoothstep(R+.003,R-.003,a);vec2 sp=(d.xy-sol.xy)/R;float gran=.5+.5*sin(sp.x*21.+4.*sin(sp.y*9.+t*.2))*sin(sp.y*19.+4.*sin(sp.x*8.-t*.17));
 vec3 so=mix(vec3(1.,.42,.12),vec3(1.,.86,.42),smoothstep(-R,R,d.y-sol.y))*(.95+.08*gran)*(1.-.22*pow(clamp(a/R,0.,1.),5.));c=mix(c,so,g);
 c+=vec3(1.,.55,.18)*(1.-g)*(.55*exp(-(a-R)*22.)+.18*pow(max(0.,.5+.5*sin(atan(d.y-sol.y,d.x-sol.x)*16.+t*.12)),6.)*exp(-(a-R)*7.))*(1.-.55*jour);
 vec3 e=floor(d*110.);float st=step(.9965,al(e))*smoothstep(.34,.0,length(fract(d*110.)-.5))*smoothstep(.06,.4,y)*(1.-jour)*(.5+.5*sin(t*1.4+al(e+3.)*20.));c+=st*vec3(.8,.85,1.);
 if(y<0.)c=mix(c,mix(vec3(.045,.035,.13),vec3(.90,.91,.97),jour),smoothstep(0.,-.10,y));
 o=vec4(c,1.);}`;

/* ------------------------------------------------------------------ Outils */
const gl = toile.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
const v3 = { moins: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], croix: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pt: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], n: (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, mix: (a, b, k) => a.map((x, i) => x + (b[i] - x) * k) };
const regarder = (e, c) => { const z = v3.n(v3.moins(e, c)), x = v3.n(v3.croix([0, 1, 0], z)), y = v3.croix(z, x); return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -v3.pt(x, e), -v3.pt(y, e), -v3.pt(z, e), 1]), x, y, z }; };
const doux = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

if (!gl) racine.classList.add('sans-3d'); else demarrer();

function demarrer() {
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('3D : ' + (gl.getProgramInfoLog(p) || gl.getError())); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  const pt = prog(VS_TERRE, FS_POINT), pd = prog(VS_DECOR, FS_POINT), pc = prog(VS_CIEL, FS_CIEL), po = prog(VS_OBJ, FS_OBJ);
  const tampon = (donnees, attributs, pas) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, donnees, gl.STATIC_DRAW); attributs.forEach(([i, t, ty, dep]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, t, ty, true, pas, dep); }); return v; };
  let graine = 11; const al = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);

  // Sol : les deux tiers des points sur les îles, le reste en mer.
  const N = mobile ? 120000 : 280000, sol = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const ile = i % 20 < 15; if (ile) { const c = centres[i % n], a = al() * 6.2832, u = al(), r = i % 20 < 8 ? 0.9 + 0.34 * Math.floor(Math.pow(u, 0.62) * 46) : 19 * Math.sqrt(u); sol.set([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), al()], i * 3); } else { const z = 34 - al() * (36 * n + 90), x = (al() - 0.5) * 120; sol.set([x, z, al()], i * 3); } }
  const vaoSol = tampon(sol, [[0, 3, gl.FLOAT, 0]], 12), ctr = new Float32Array(centres.flat());

  const objets = {}, decors = {};
  const lire = (cle) => fetch(`/m/${cle}.bin`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); });
  const charger = async (cle) => { if (objets[cle]) return; objets[cle] = {}; try { const b = await lire(cle).catch(() => lire('generique')); objets[cle] = { vao: tampon(new Uint8Array(b), [[0, 3, gl.SHORT, 0], [1, 4, gl.UNSIGNED_BYTE, 8]], 12), n: b.byteLength / 12, ne: performance.now() }; } catch { delete objets[cle]; } };
  /** Décor : on répartit des points sur la surface des triangles, comme un vrai relevé. */
  const chargerDecor = async (i) => { try {
    const b = await lire('q' + i), s = new Int16Array(b), T = b.byteLength / 36, cum = new Float32Array(T), P = (t, k, j) => s[(t * 3 + k) * 6 + j] / 32767; let tot = 0;
    for (let t = 0; t < T; t++) { const A = [0, 1, 2].map((j) => P(t, 1, j) - P(t, 0, j)), B = [0, 1, 2].map((j) => P(t, 2, j) - P(t, 0, j)); tot += Math.hypot(...v3.croix(A, B)); cum[t] = tot; }
    const M = mobile ? 7000 : 15000, o = new Float32Array(M * 3); let t = 0; for (let k = 0; k < M; k++) { const x = ((k + al()) / M) * tot; while (t < T - 1 && cum[t] < x) t++; let u = al(), w = al(); if (u + w > 1) { u = 1 - u; w = 1 - w; } for (let j = 0; j < 3; j++) o[k * 3 + j] = P(t, 0, j) + u * (P(t, 1, j) - P(t, 0, j)) + w * (P(t, 2, j) - P(t, 0, j)); }
    let bas = 0; for (let k = 1; k < M * 3; k += 3) bas = Math.min(bas, o[k]);
    decors[i] = { vao: tampon(o, [[0, 3, gl.FLOAT, 0]], 12), n: M, bas };
  } catch { /* décor facultatif */ } };

  // ------------------------------------------------------------------ État
  const etat = Q.map(() => ({ angle: 0, but: 0, choix: 0 }));
  let avance = -1, quartier = 0, onde = 0, tOnde = 0, ouverture = null, W = 0, H = 0, ratio = 1, qualite = mobile ? 1.5 : 1.75, vp = null, souris = [0, 0], sourisL = [0, 0], reveil = true, cadres = [];
  const sections = [...document.querySelectorAll('[data-etape]')];
  const taille = () => { W = innerWidth; H = innerHeight; ratio = Math.min(devicePixelRatio || 1, qualite); const z = parseFloat(getComputedStyle(racine).zoom) || 1; toile.style.zoom = 1 / z; toile.width = Math.round(W * ratio); toile.height = Math.round(H * ratio); reveil = true; };
  /** Position le long du voyage : -1 = arrivée, 0…n-1 = quartiers, n = fin. */
  const lireAvance = () => { const m = innerHeight * 0.5; let v = -1; for (const s of sections) { const r = s.getBoundingClientRect(), e = +s.dataset.etape; if (r.top <= m) { const reste = r.bottom - m, passage = innerHeight * 0.55; v = reste < passage ? e + 1 - Math.max(0, reste / passage) : e; } } return Math.min(n, v); };

  const cam = (v) => { // position, cible
    const poste = (i) => { if (i < 0) return W < H ? [[centres[0][0] - 0.9, 4.3, 15.5], [centres[0][0] - 0.75, 6.6, -6]] : [[centres[0][0] - 4.2, 4.0, 16.5], [centres[0][0] - 3.2, 3.9, -6]]; if (i >= n) { const c = centres[n - 1]; return [[c[0] + 6, 15, c[1] - 12], [c[0] + 16, 13, c[1] - 90]]; } const c = centres[i], haut = W < H; return [[c[0], haut ? 3.7 : 3.5, c[1] + rayon(i) + (haut ? 6.3 : 5.6)], [c[0], 1.55, c[1] + rayon(i) - 2.4]]; };
    const i = Math.floor(v), k = doux(v - i), A = poste(i), B = poste(i + 1), saut = 4 * k * (1 - k) * (i < 0 ? 0.5 : i >= n - 1 ? 1 : 5.5);
    const e = v3.mix(A[0], B[0], k), c = v3.mix(A[1], B[1], k); e[1] += saut; c[1] += saut * 0.35; return [e, c, k];
  };

  function dessiner(ms) {
    const t = ms / 1000, cible = lireAvance(), figee = calme(); avance += (cible - avance) * (figee ? 1 : 0.085); if (Math.abs(cible - avance) < 0.0005) avance = cible;
    const q = Math.min(n - 1, Math.max(0, Math.round(avance))); if (q !== quartier || !tOnde) { quartier = q; tOnde = t; } onde = figee ? 0 : Math.min(60, (t - tOnde) * 13);
    for (const e of etat) e.angle += (e.but - e.angle) * (figee ? 1 : 0.1);
    sourisL = sourisL.map((s, i) => s + (souris[i] - s) * 0.05);
    let [oeil, vise] = cam(avance); oeil = [oeil[0] + sourisL[0] * 0.7, oeil[1] - sourisL[1] * 0.35, oeil[2]];
    if (ouverture) { const k = doux((t - ouverture.t) / 0.75), o = ouverture.pos; oeil = v3.mix(oeil, [o[0], o[1] + 0.1, o[2] + 1.3], k); vise = v3.mix(vise, o, k); }
    const r = W / H, haut = W < H, P = persp(haut ? 0.95 : 0.72, r, 0.1, 400), dans = doux(Math.min(avance + 1, n - avance)), dec = haut ? [0, 0.40 * dans] : [0.36 * dans, 0.06 * dans]; if (avance < 0 && !haut) dec[0] = 0;
    P[8] = -dec[0]; P[9] = -dec[1]; const L = regarder(oeil, vise); vp = mul(P, L.m); const j = jour() ? 1 : 0;
    gl.viewport(0, 0, toile.width, toile.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(pc.p); gl.uniform3fv(pc.u.av, L.z.map((x) => -x)); gl.uniform3fv(pc.u.dr, L.x); gl.uniform3fv(pc.u.ha, L.y); gl.uniform2f(pc.u.ouv, 1 / P[0], 1 / P[5]); gl.uniform2fv(pc.u.dec, dec); gl.uniform1f(pc.u.t, t); gl.uniform1f(pc.u.jour, j); gl.bindVertexArray(vaoSol); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
    const cc = centres[quartier], cb = [cc[0], 0, cc[1]];
    // Objets pleins
    gl.useProgram(po.p); gl.uniformMatrix4fv(po.u.vp, false, vp); gl.uniform3fv(po.u.oeil, oeil); gl.uniform3fv(po.u.brume, j ? [0.88, 0.9, 0.97] : [0.10, 0.06, 0.2]); gl.uniform1f(po.u.jour, j); gl.uniform1f(po.u.a, 1); gl.uniform1f(po.u.ratio, ratio); gl.uniform1f(po.u.pts, 1.8);
    const trace = (o, m, scan, force) => { if (!o?.vao) return; gl.bindVertexArray(o.vao); gl.uniformMatrix4fv(po.u.m, false, m); gl.uniform1f(po.u.scan, scan); gl.uniform1f(po.u.force, force); gl.uniform1f(po.u.points, 0); gl.drawArrays(gl.TRIANGLES, 0, o.n); if (scan < 1.05) { gl.uniform1f(po.u.points, 1); gl.drawArrays(gl.POINTS, 0, o.n); } };
    Q.forEach((qr, i) => {
      if (Math.abs(avance - i) > 1.35) return; const nb = qr.applis.length, R = rayon(i), c = centres[i], pres = i === quartier ? 1 : 0;
      qr.applis.forEach((a, k) => {
        const an = etat[i].angle + (k / nb) * 6.28318, x = c[0] + R * Math.sin(an), z = c[1] + R * Math.cos(an), av = (Math.cos(an) + 1) / 2, front = Math.pow(av, 14), e = 0.62 + 0.42 * front, y = 1.62 + 0.35 * front + (figee ? 0 : 0.05 * Math.sin(t * 1.3 + k * 1.7));
        a.pos = [x, y, z]; const f = Math.max(0.3, 1 - Math.hypot(x - oeil[0], z - oeil[2]) / 34); const o = objets[a.cle];
        const scan = figee || !o?.ne ? 2 : Math.min(2, -1.1 + (pres ? Math.max(0, t - Math.max(tOnde, o.ne / 1000) - R / 13 * 0.6 - k * 0.05) * 1.9 : 3.2));
        trace(objets.socle, modele(x, 0.68, z, 0.78 * e, 0, an), 2, f);
        trace(o, modele(x, y + 0.12, z, 0.98 * e, 0.12, -0.4 + (figee ? 0 : front * Math.sin(t * 0.55) * 0.42) + an * (1 - front)), scan, f);
      });
    });
    gl.depthMask(false);
    gl.useProgram(pt.p); gl.uniformMatrix4fv(pt.u.vp, false, vp); gl.uniform2fv(pt.u.ctr, ctr); gl.uniform3fv(pt.u.oeil, oeil); gl.uniform3fv(pt.u.cible, cb); gl.uniform1f(pt.u.t, figee ? 0 : t); gl.uniform1f(pt.u.onde, onde); gl.uniform1f(pt.u.ratio, ratio); gl.uniform1f(pt.u.jour, j); gl.bindVertexArray(vaoSol); gl.drawArrays(gl.POINTS, 0, N);
    gl.useProgram(pd.p); gl.uniformMatrix4fv(pd.u.vp, false, vp); gl.uniform3fv(pd.u.oeil, oeil); gl.uniform3fv(pd.u.cible, cb); gl.uniform1f(pd.u.onde, onde); gl.uniform1f(pd.u.ratio, ratio); gl.uniform1f(pd.u.jour, j);
    Q.forEach((_, i) => { const d = decors[i]; if (!d || Math.abs(avance - i) > 1.6) return; const c = centres[i], e = 6.4; gl.uniformMatrix4fv(pd.u.m, false, modele(c[0] + (haut ? 0 : -1.5), 0.9 - d.bas * e, c[1] - rayon(i) - 5.2, e, 0, 0)); gl.uniform1f(pd.u.vis, 1); gl.bindVertexArray(d.vao); gl.drawArrays(gl.POINTS, 0, d.n); });
    gl.depthMask(true);
  }

  let encours = false, der = 0;
  function boucle(ms) {
    if (document.hidden || !encours) { encours = false; return; }
    if (calme() && !reveil && Math.abs(lireAvance() - avance) < 0.001) return void requestAnimationFrame(boucle);
    reveil = false; dessiner(ms);
    // Qualité adaptée : si l'appareil peine, on dessine moins fin plutôt que de saccader.
    if (der) { cadres.push(ms - der); if (cadres.length > 45) { const moy = cadres.sort((a, b) => a - b)[22]; cadres = []; if (moy > 30 && qualite > 0.8) { qualite = Math.max(0.8, qualite - 0.3); taille(); } } } der = ms;
    requestAnimationFrame(boucle);
  }
  const lancer = () => { if (!encours && !document.hidden) { encours = true; der = 0; requestAnimationFrame(boucle); } };

  // ------------------------------------------------------------------ Panneaux des quartiers
  Q.forEach((q, i) => {
    const sec = document.getElementById('q-' + q.cle), titre = sec.querySelector('[data-nom]'), desc = sec.querySelector('[data-desc]'), ouvrir = sec.querySelector('[data-ouvrir]'), quai = [...sec.querySelectorAll('[data-choix]')], zone = sec.querySelector('.quai');
    const choisir = (k, tourne = true) => { const nb = q.applis.length; k = ((k % nb) + nb) % nb; const a = q.applis[k]; etat[i].choix = k; if (tourne) { let d = -(k / nb) * 6.28318 - etat[i].but; d -= 6.28318 * Math.round(d / 6.28318); etat[i].but += d; } titre.textContent = a.nom; desc.textContent = a.desc; ouvrir.href = a.url; ouvrir.dataset.k = k; ouvrir.querySelector('span').textContent = a.labo ? 'Ouvrir au Laboratoire' : 'Ouvrir'; quai.forEach((b, x) => b.setAttribute('aria-pressed', String(x === k))); const b = quai[k]; if (zone && b) zone.scrollTo({ left: b.offsetLeft - zone.clientWidth / 2 + b.offsetWidth / 2, behavior: calme() ? 'auto' : 'smooth' }); reveil = true; };
    q.choisir = choisir; quai.forEach((b, k) => b.addEventListener('click', () => choisir(k)));
    sec.querySelector('[data-prec]').addEventListener('click', () => choisir(etat[i].choix - 1)); sec.querySelector('[data-suiv]').addEventListener('click', () => choisir(etat[i].choix + 1));
    ouvrir.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || calme()) return; const a = q.applis[etat[i].choix]; if (!a.pos) return; e.preventDefault(); ouverture = { t: performance.now() / 1000, pos: a.pos }; racine.classList.add('plongee'); setTimeout(() => { location.href = ouvrir.href; }, 720); });
    // Glisser sur la scène fait tourner l'anneau ; toucher un objet le fait venir devant.
    const scene = sec.querySelector('.scene'); let dep = null;
    scene.addEventListener('pointerdown', (e) => { dep = { x: e.clientX, y: e.clientY, but: etat[i].but, bouge: false }; });
    scene.addEventListener('pointermove', (e) => { if (!dep) return; const dx = e.clientX - dep.x; if (Math.abs(dx) > 8) { dep.bouge = true; etat[i].but = dep.but + (dx / Math.min(W, 900)) * 3; } });
    const fin = (e) => { if (!dep) return; const d = dep; dep = null; if (d.bouge) { const nb = q.applis.length; choisir(Math.round((-etat[i].but / 6.28318) * nb)); return; } if (e.type !== 'pointerup') return; let best = null; q.applis.forEach((a, k) => { if (!a.pos || !vp) return; const [x, y, z] = a.pos, w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; if (w <= 0) return; const px = ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w * 0.5 + 0.5) * W, py = (0.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w * 0.5) * H, dd = Math.hypot(px - e.clientX, py - e.clientY); if (dd < 300 / w + 45 && (!best || dd < best.dd)) best = { k, dd }; }); if (best) { if (best.k === etat[i].choix) ouvrir.click(); else choisir(best.k); } };
    scene.addEventListener('pointerup', fin); scene.addEventListener('pointercancel', fin); scene.addEventListener('pointerleave', fin);
    choisir(0);
  });
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || avance < -0.4 || avance > n - 0.5) return; if (e.key === 'ArrowRight') Q[quartier].choisir(etat[quartier].choix + 1); if (e.key === 'ArrowLeft') Q[quartier].choisir(etat[quartier].choix - 1); });
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { souris = [(e.clientX / W) * 2 - 1, (e.clientY / H) * 2 - 1]; }, { passive: true });

  addEventListener('resize', taille); addEventListener('alphabette:theme', () => { reveil = true; }); document.addEventListener('visibilitychange', lancer);
  new MutationObserver(() => { reveil = true; setTimeout(taille, 60); }).observe(racine, { attributes: true, attributeFilter: ['data-ab-theme', 'data-ab-density', 'data-ab-simple', 'data-calme'] });
  addEventListener('pageshow', () => { ouverture = null; racine.classList.remove('plongee'); lancer(); });
  toile.addEventListener('webglcontextlost', () => { encours = false; racine.classList.add('sans-3d'); });
  taille(); avance = calme() ? lireAvance() : Math.max(-1, lireAvance()); lancer(); racine.classList.add('avec-3d');
  (async () => { await charger('socle'); for (let i = 0; i < n; i++) { await Promise.all([chargerDecor(i), ...Q[i].applis.map((a) => charger(a.cle))]); reveil = true; } })();
  window.__monde = { dessiner, image: (ms) => { dessiner(ms); return toile.toDataURL('image/jpeg', 0.8); }, stop: () => { encours = false; }, aller: (v) => { avance = v; } };
}
