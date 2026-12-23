/**
 * Le monde 3D de LIDARSOL : sept îles bâties sur l'eau, un objet par application. WebGL 2, sans bibliothèque.
 * Chaque image : carte d'ombres → reflets (scène retournée) → scène → eau → ciel → halo lumineux.
 */
import { AMBIANCES, FILM, LUMIERE, maillage, modele, mul, norme, ortho, persp, programme, regarder, v3 } from '../habit/matiere.js';
import { centre } from './plan.mjs';

const Q = window.LIDARSOL.quartiers, n = Q.length, racine = document.documentElement;
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches || racine.dataset.calme === 'oui' || 'abSimple' in racine.dataset;
const jour = () => racine.dataset.abTheme === 'jour';
const toile = document.getElementById('monde'), mobile = Math.min(innerWidth, innerHeight) < 600;
const centres = Q.map((_, i) => centre(i)), rayon = (i) => Q[i].r;
const SOLEIL = norme([0.17, 0.075, -1]);

/* ------------------------------------------------------------------ Ciel (partagé par le fond, l'eau et la brume) */
const CIEL = `
uniform vec3 S;uniform float jour,t;
float al(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(al(i),al(i+vec2(1,0)),f.x),mix(al(i+vec2(0,1)),al(i+vec2(1,1)),f.x),f.y);}
vec3 voute(vec3 d){float y=max(d.y,0.),s=dot(normalize(d.xz+1e-5),normalize(S.xz))*.5+.5,c=pow(s,5.);
 vec3 hn=mix(vec3(.27,.15,.36),vec3(1.25,.40,.13),c),mn=mix(vec3(.085,.085,.31),vec3(.46,.16,.30),c),zn=vec3(.016,.028,.125);
 vec3 hj=mix(vec3(.46,.76,.98),vec3(1.10,.98,.82),c),mj=mix(vec3(.13,.46,.95),vec3(.32,.62,.98),c),zj=vec3(.035,.20,.68);
 vec3 h=mix(hn,hj,jour),m=mix(mn,mj,jour),z=mix(zn,zj,jour);return mix(mix(h,m,smoothstep(0.,.17,y)),z,smoothstep(.08,.72,y));}`;
const VS = `precision highp float;layout(location=0) in vec3 p;layout(location=1) in float ao;layout(location=2) in vec3 n;layout(location=3) in float b;layout(location=4) in vec4 c;uniform mat4 vp,m,lm;uniform float miroir;out vec3 w,q;out vec4 k,l;out vec2 a;
void main(){vec4 x=m*vec4(p,1.);w=x.xyz;q=mat3(m)*n;k=c;a=vec2(ao,b*2.);l=lm*(x+vec4(normalize(q)*.05,0.));if(miroir>.5)x.y=-x.y;gl_Position=vp*x;}`;
const FS = `precision highp float;precision highp sampler2DShadow;in vec3 w,q;in vec4 k,l;in vec2 a;uniform sampler2DShadow ombre;uniform vec3 oeil;uniform float miroir,lueur,feu,scan,brume,px;out vec4 o;${LUMIERE}${CIEL}
float om(){vec3 s=l.xyz*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.)return 1.;float r=0.;for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.)*px*.85;r+=texture(ombre,vec3(s.xy+d,s.z-.0011));}vec2 e=smoothstep(vec2(0.),vec2(.06),s.xy)*smoothstep(vec2(0.),vec2(.06),1.-s.xy);return mix(1.,r*.25,e.x*e.y);}
void main(){if(miroir>.5&&w.y<-.02)discard;if(w.y>scan)discard;vec3 oe=miroir>.5?vec3(oeil.x,-oeil.y,oeil.z):oeil;vec3 v=normalize(oe-w),n=normalize(q);bool av=gl_FrontFacing;if(miroir>.5)av=!av;if(!av)n=-n;
 float g=k.a*lueur;vec3 bs=lin(k.rgb);if(jour>.5&&feu>.9&&k.a>.9)bs=k.a<.975?vec3(.035,.085,.15):vec3(.88,.86,.82);vec3 c=matiere(bs,a.y,g,a.x,n,v,om());
 c+=lin(k.rgb)*g*feu;c+=vec3(1.,.55,.2)*(1.-jour)*.10*smoothstep(1.6,.0,w.y)*a.x*lin(k.rgb); // chaleur des quais
 float bord=smoothstep(.10,0.,scan-w.y)*step(scan,90.);c+=bord*vec3(2.,1.1,.35);
 float d=distance(w,oeil);vec3 dir=normalize(w-oeil);c=mix(c,voute(vec3(dir.x,.015,dir.z)),(1.-exp(-max(d-9.,0.)*brume)));
 o=vec4(film(c),clamp(g*.85+bord,0.,1.)*exp(-d*.012));}`;
const VS_OMBRE = `precision highp float;layout(location=0) in vec3 p;uniform mat4 vp,m;void main(){gl_Position=vp*m*vec4(p,1.);}`;
const FS_OMBRE = `precision lowp float;void main(){}`;
const VS_EAU = `precision highp float;layout(location=0) in vec2 g;uniform mat4 vp;uniform vec3 oeil;out vec3 w;void main(){w=vec3(g.x+oeil.x,0.,g.y+oeil.z);gl_Position=vp*vec4(w,1.);}`;
const FS_EAU = `precision highp float;precision highp sampler2DShadow;in vec3 w;uniform sampler2D reflet;uniform sampler2DShadow ombre;uniform mat4 lm;uniform vec3 oeil;uniform vec2 res;uniform vec3 iles[${n}];uniform float brume;out vec4 o;
uniform vec3 cSol;${CIEL}
${FILM}
vec2 vagues(vec2 p,float d){vec2 g=vec2(0.);float a=.040;vec2 k=vec2(.9,.5);float f=1.;for(int i=0;i<5;i++){float h=dot(p,k)*f+t*(1.+.35*float(i));g+=k*f*cos(h+1.7*sin(dot(p,k.yx)*f*.37+t*.3))*a;a*=.56;f*=1.75;k=mat2(.36,.93,-.93,.36)*k;}
 vec2 q=p*3.1+vec2(t*.35,-t*.28);float e=br(q);g+=vec2(br(q+vec2(.12,0.))-e,br(q+vec2(0.,.12))-e)*.55;return g*(1./(1.+d*.035));}
void main(){vec3 e=w-oeil;float d=length(e);vec3 v=-e/d; float m=1e3,lag=0.;for(int i=0;i<${n};i++){vec2 q=w.xz-iles[i].xy;float r=length(q),R=iles[i].z;float a=r<R?R-1.86-r:r-R-3.2;vec2 b=q+vec2(0.,R+6.2);float c=(length(b/vec2(12.2,8.))-1.)*8.;if(r<R-1.)lag=1.;m=min(m,r<R-1.?a:min(a,c));}
 m=max(m,0.);vec2 g=vagues(w.xz,d)*mix(1.,.38,lag);vec3 nn=normalize(vec3(-g.x,1.,-g.y));float F=.025+.975*pow(1.-max(dot(nn,v),0.),5.);
 vec3 r=reflect(-v,nn);r.y=abs(r.y);vec3 ci=voute(normalize(r));vec2 uv=gl_FragCoord.xy/res;vec2 dv=vec2(nn.x,nn.z*.6)*(.30/(1.+d*.05));vec4 rf=texture(reflet,uv+dv);vec3 rl=rf.rgb/max(rf.a,.02);ci=mix(ci,rl*rl*1.15,smoothstep(.25,.75,rf.a));
 vec3 fond=mix(vec3(.010,.030,.095),vec3(.012,.17,.33),jour),peu=mix(vec3(.01,.22,.29),vec3(.10,.58,.62),jour)*(1.+lag*mix(.9,.15,jour));float hf=exp(-m*mix(.42,.16,lag));vec3 corps=mix(fond,peu,hf*.9);
 vec4 l=lm*vec4(w,1.);vec3 s=l.xyz*.5+.5;float om=(s.x<.02||s.y<.02||s.x>.98||s.y>.98)?1.:texture(ombre,vec3(s.xy+nn.xz*.004,s.z-.001));corps*=mix(.62,1.,om);
 vec3 c=mix(corps,ci,clamp(F*1.15+.05,0.,1.));
 float sp=pow(max(dot(normalize(r),S),0.),mix(420.,160.,smoothstep(10.,90.,d)));vec3 ec=mix(vec3(1.5,.72,.30),vec3(1.4,1.25,1.),jour);c+=ec*sp*(1.-rf.a)*1.7;
 float ec2=smoothstep(.13,.0,abs(m-.13-.07*sin(t*.9+w.x*1.3+w.z*1.7)-.05*br(w.xz*3.)))*.5;c=mix(c,mix(vec3(.62,.58,.72),vec3(.96),jour),ec2*exp(-d*.02));
 vec3 dir=e/d;c=mix(c,voute(vec3(dir.x,.0,dir.z)),1.-exp(-max(d-18.,0.)*brume*.85));o=vec4(film(c),clamp(sp*.6*(1.-rf.a),0.,.7));}`;
const VS_CIEL = `precision highp float;out vec2 u;void main(){u=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(u,.99999,1.);}`;
const FS_CIEL = `precision highp float;in vec2 u;uniform vec3 av,dr,ha;uniform vec2 ouv,dec;out vec4 o;${CIEL}
${FILM}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*br(p);p=p*2.03+17.;a*=.5;}return s;}
void main(){vec2 q=(u-dec)*ouv;vec3 d=normalize(av+dr*q.x+ha*q.y);vec3 c=voute(d);float a=acos(clamp(dot(d,S),-1.,1.)),az=atan(d.x,-d.z);
 float R=.088,disc=smoothstep(R+.0016,R-.0016,a);vec3 so=mix(mix(vec3(3.0,.62,.12),vec3(4.2,2.3,1.0),smoothstep(-R,R,d.y-S.y)),vec3(1.9,1.75,1.45),jour);
 c+=mix(vec3(1.0,.30,.08),vec3(.5,.42,.3),jour)*(.38*exp(-a*6.5)+.16*exp(-a*2.2))*(1.-disc);
 // cirrus étirés, éclairés par-dessous
 if(d.y>.0){vec2 p=d.xz/(d.y+.16);float f=fb(vec2(p.x*.55+t*.006,p.y*1.9)),h=smoothstep(.50,.80,f)*smoothstep(.015,.10,d.y)*smoothstep(.75,.22,d.y);vec3 nu=mix(mix(vec3(.30,.20,.42),vec3(1.35,.62,.40),exp(-a*1.7)),vec3(1.12,1.1,1.08),jour);c=mix(c,nu,h*mix(.62,.72,jour)*(1.-disc*.55));
  vec2 g=vec2(az*80.,d.y*80.);float st=step(.992,al(floor(g)))*smoothstep(.32,.05,length(fract(g)-.5))*smoothstep(.16,.5,d.y)*(1.-jour)*(1.-h);c+=st*vec3(.7,.75,1.)*(.6+.4*sin(t*1.5+al(floor(g)+3.)*30.));}
 c=mix(c,so,disc);
 // l'arrière-pays : le pic Saint-Loup et les garrigues, en découpe
 float r1=.017+.016*fb(vec2(az*7.,2.))+.052*smoothstep(.16,.0,abs(az+.50))*smoothstep(-.72,-.47,az)+.035*smoothstep(.14,0.,abs(az-.95)),r2=.006+.020*fb(vec2(az*11.,9.));vec3 b=voute(vec3(d.x,0.,d.z));
 vec3 m1=mix(b,mix(vec3(.17,.12,.33),vec3(.42,.60,.82),jour),.50),m2=mix(b,mix(vec3(.10,.08,.25),vec3(.30,.50,.70),jour),.62);float e=.0009;c=mix(c,m1,smoothstep(r1+e,r1-e,d.y));c=mix(c,m2,smoothstep(r2+e,r2-e,d.y));
 o=vec4(film(c)+(al(gl_FragCoord.xy*.37+t)-.5)/160.,disc*mix(.42,.5,jour)*step(r1,d.y));}`;
const VS_POST = `precision highp float;out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS_EXTRAIT = `precision highp float;in vec2 u;uniform sampler2D s;uniform vec2 p;out vec4 o;void main(){vec4 a=texture(s,u+p*vec2(-1,-1)),b=texture(s,u+p*vec2(1,-1)),c=texture(s,u+p*vec2(-1,1)),d=texture(s,u+p);o=vec4((a.rgb*a.a+b.rgb*b.a+c.rgb*c.a+d.rgb*d.a)*.25,1.);}`;
const FS_FLOU = `precision highp float;in vec2 u;uniform sampler2D s;uniform vec2 p;out vec4 o;void main(){vec3 c=texture(s,u).rgb*.196;c+=(texture(s,u+p*1.41).rgb+texture(s,u-p*1.41).rgb)*.2969;c+=(texture(s,u+p*3.29).rgb+texture(s,u-p*3.29).rgb)*.0945;c+=(texture(s,u+p*5.2).rgb+texture(s,u-p*5.2).rgb)*.0103;o=vec4(c,1.);}`;
const FS_FIN = `precision highp float;in vec2 u;uniform sampler2D s,h1,h2;uniform float jour;out vec4 o;void main(){vec3 c=texture(s,u).rgb,h=texture(h1,u).rgb*.55+texture(h2,u).rgb*.85;c=1.-(1.-c)*(1.-clamp(h*mix(.95,.5,jour),0.,1.));c=mix(c,c*c*(3.-2.*c),mix(.34,.2,jour));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.07);vec2 q=u-.5;c*=1.-dot(q,q)*mix(.42,.16,jour);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;o=vec4(c,1.);}`;

const gl = toile.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
const doux = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
if (!gl) racine.classList.add('sans-3d'); else try { demarrer(); } catch (e) { console.error(e); racine.classList.add('sans-3d'); }

function demarrer() {
  const po = programme(gl, VS, FS), ps = programme(gl, VS_OMBRE, FS_OMBRE), pe = programme(gl, VS_EAU, FS_EAU), pc = programme(gl, VS_CIEL, FS_CIEL), px = programme(gl, VS_POST, FS_EXTRAIT), pb = programme(gl, VS_POST, FS_FLOU), pf = programme(gl, VS_POST, FS_FIN);
  const vide = gl.createVertexArray();
  // L'eau : une nappe en éventail, fine près de l'œil, qui va jusqu'à l'horizon.
  const eau = gl.createVertexArray(); { const p = [], an = [0, 3, 8, 20, 60, 200, 900]; for (let r = 1; r < an.length; r++) for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832, b = ((i + 1) / 40) * 6.2832, P = (q, t) => [q * Math.cos(t), q * Math.sin(t)]; p.push(...P(an[r - 1], a), ...P(an[r], a), ...P(an[r], b), ...P(an[r - 1], a), ...P(an[r], b), ...P(an[r - 1], b)); } eau.n = p.length / 2; gl.bindVertexArray(eau); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }

  /* ---------------------------------------------------------------- Surfaces de rendu */
  const TO = mobile ? 1024 : 2048, tOmbre = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tOmbre); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, TO, TO); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fOmbre = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fOmbre); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tOmbre, 0); gl.drawBuffers([gl.NONE]);
  const surface = (w, h, prof) => { const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); let rb; if (prof) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); } return { tex, f, w, h, jeter() { gl.deleteTexture(tex); gl.deleteFramebuffer(f); if (rb) gl.deleteRenderbuffer(rb); } }; };
  let surf = {}, W = 0, H = 0, ratio = 1, qualite = Math.min(devicePixelRatio || 1, 1.5), ech = 4, reveil = true;
  const taille = () => {
    W = innerWidth; H = innerHeight; ratio = Math.min(devicePixelRatio || 1, qualite); const z = parseFloat(getComputedStyle(racine).zoom) || 1; toile.style.zoom = 1 / z; const w = Math.max(2, Math.round(W * ratio)), h = Math.max(2, Math.round(H * ratio)); toile.width = w; toile.height = h; reveil = true; neuf = 4;
    for (const s of Object.values(surf)) s.jeter?.(); const ms = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rp = gl.createRenderbuffer(), e = Math.min(ech, gl.getParameter(gl.MAX_SAMPLES)); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, e, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc); gl.bindRenderbuffer(gl.RENDERBUFFER, rp); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, e, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rp);
    const p = (k) => [Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))]; surf = { ms: { f: ms, w, h, jeter() { gl.deleteFramebuffer(ms); gl.deleteRenderbuffer(rc); gl.deleteRenderbuffer(rp); } }, net: surface(w, h), reflet: surface(...p(2), true), a1: surface(...p(4)), a2: surface(...p(4)), b1: surface(...p(12)), b2: surface(...p(12)) };
  };

  /* ---------------------------------------------------------------- Maillages */
  const M = {}, lire = (cle) => fetch(`/m/${cle}.bin?v=${window.LIDARSOL.v || ''}`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); });
  const charger = async (cle, repli) => { if (M[cle]) return; M[cle] = {}; try { M[cle] = maillage(gl, await lire(cle).catch(() => lire(repli))); M[cle].ne = performance.now(); reveil = true; neuf = 90; } catch { delete M[cle]; } };

  /* ---------------------------------------------------------------- État et caméra */
  const etat = Q.map(() => ({ angle: 0, but: 0, choix: 0 }));
  let avance = -1, quartier = 0, tEntree = 0, ouverture = null, vpA = null, souris = [0, 0], sourisL = [0, 0], cadres = [], tour = 0, neuf = 4;
  const sections = [...document.querySelectorAll('[data-etape]')];
  /** Position le long du voyage : -1 = arrivée, 0…n-1 = quartiers, n = fin. */
  const lireAvance = () => { const m = innerHeight * 0.5; let v = -1; for (const s of sections) { const r = s.getBoundingClientRect(), e = +s.dataset.etape; if (r.top <= m) { const reste = r.bottom - m, passage = innerHeight * 0.6; v = reste < passage ? e + 1 - Math.max(0, reste / passage) : e; } } return Math.min(n, v); };
  const haut = () => W < H;
  const poste = (i) => { const h = haut(); if (i < 0) { const c = centres[0]; return h ? [[c[0] + 1.2, 4.2, 30], [c[0] - 0.3, 4.6, -6]] : [[c[0] - 10.5, 3.6, 25], [c[0] - 5.4, 4.7, -6]]; } if (i >= n) { const c = centres[n - 1]; return [[c[0] + 10, 17, c[1] - 6], [c[0] + 16, 13, c[1] - 60]]; } const c = centres[i], R = rayon(i); return h ? [[c[0] + 0.6, 4.0, c[1] + R + 8.6], [c[0], 1.9, c[1] + R - 3]] : [[c[0] + 1.6, 3.5, c[1] + R + 7.2], [c[0], 2.25, c[1] + R - 3.5]]; };
  const cam = (v) => { const i = Math.floor(v), k = doux(v - i), A = poste(i), B = poste(i + 1), s = 4 * k * (1 - k), bord = i < 0 ? 0.25 : i >= n - 1 ? 0.6 : 1, cote = (centres[Math.min(n - 1, Math.max(0, i + 1))][0] - centres[Math.min(n - 1, Math.max(0, i))][0]) > 0 ? 1 : -1; const e = v3.mix(A[0], B[0], k), c = v3.mix(A[1], B[1], k); e[1] += s * 9.5 * bord; e[0] += s * 8 * cote * (i < 0 ? 0 : bord); c[1] += s * 1.5 * bord; return [e, c]; };

  function dessiner(ms) {
    const t = ms / 1000, cible = lireAvance(), figee = calme(); avance += (cible - avance) * (figee ? 1 : 0.075); if (Math.abs(cible - avance) < 0.0004) avance = cible;
    const q = Math.min(n - 1, Math.max(0, Math.round(avance))); if (q !== quartier || !tEntree) { quartier = q; tEntree = t; }
    for (const e of etat) e.angle += (e.but - e.angle) * (figee ? 1 : 0.09);
    sourisL = sourisL.map((s, i) => s + (souris[i] - s) * 0.045);
    let [oeil, vise] = cam(avance); oeil = [oeil[0] + sourisL[0] * 0.9, Math.max(0.6, oeil[1] - sourisL[1] * 0.4), oeil[2]];
    if (ouverture) { const k = doux((t - ouverture.t) / 0.75), o = ouverture.pos; oeil = v3.mix(oeil, [o[0] + 0.2, o[1] + 0.15, o[2] + 1.35], k); vise = v3.mix(vise, o, k); }
    const j = jour() ? 1 : 0, A = AMBIANCES[j ? 'jour' : 'nuit'], h = haut(), P = persp(h ? 0.86 : 0.70, W / H, 0.15, 900), dans = doux(Math.min(avance + 1, n - avance)), arr = Math.max(0, Math.min(1, -avance)), dec = h ? [0.06 * arr, 0.42 * dans - 0.34 * arr] : [0.38 * dans + 0.17 * arr, 0.10 * dans]; P[8] = -dec[0]; P[9] = -dec[1];
    const vue = regarder(oeil, vise), vp = mul(P, vue.m); vpA = vp; const L = norme(A.L);

    // Ce qu'il y a à dessiner
    const decor = [], objets = [], proches = []; let leve = false;
    Q.forEach((qr, i) => {
      const loin = Math.abs(avance - i); if (loin > (avance < 0.2 ? 3.4 : 2.3) || (i < avance - 1.2)) return; if (!etat[i].ne) return; const c = centres[i], R = rayon(i), ile = M['ile' + Math.min(i, 7)], mo = figee ? 0 : -16 * Math.pow(1 - Math.min(1, Math.max(0, (t - etat[i].ne / 1000) / 2.2)), 3); if (mo) leve = true; if (ile?.vao) { const x = [ile, modele(c[0], mo, c[1], ile.r, 0, 0)]; decor.push(x); if (loin < 1.25) proches.push(x); }
      const pl = M['plateau' + Math.round(R * 10)]; if (pl?.vao) { const x = [pl, modele(c[0], mo, c[1], pl.r, 0, etat[i].angle)]; decor.push(x); if (loin < 1.25) proches.push(x); }
      if (i === 4 && M.roue?.vao) { const m = modele(c[0] - 2.2, mo + 0.62 + 4.6, c[1] - R - 6.4, M.roue.r, 0, 0), a = figee ? 0.2 : t * 0.12, C = Math.cos(a), Z = Math.sin(a), x = m.slice(0, 4), y = m.slice(4, 8); for (let k = 0; k < 4; k++) { m[k] = x[k] * C + y[k] * Z; m[4 + k] = y[k] * C - x[k] * Z; } decor.push([M.roue, m]); proches.push([M.roue, m]); }
      if (i === 6 && M.sphere?.vao) { const x = [M.sphere, modele(c[0] - 3.3, mo + 0.62 + 3.9, c[1] - R - 5.9, M.sphere.r, 0.35, figee ? 0.4 : t * 0.18)]; decor.push(x); proches.push(x); }
      if (loin > 1.4) return; const nb = qr.applis.length;
      qr.applis.forEach((a, k) => {
        const an = etat[i].angle + (k / nb) * 6.28318, x = c[0] + R * Math.sin(an), z = c[1] + R * Math.cos(an), fr = Math.pow((Math.cos(an) + 1) / 2, 12), e = 0.70 + 0.40 * fr, o = M[a.cle], y = mo + 0.72 + 0.44 * e - 0.98 * e * Math.max(-1, (o?.bas ?? -1) - 0.03) + 0.07 + (figee ? 0 : 0.03 * Math.sin(t * 1.25 + k * 1.7)); a.pos = [x, y, z];
        const s = M.socle; if (s?.vao) { const x0 = [s, modele(x, mo + 0.72, z, e * s.r, 0, an)]; decor.push(x0); proches.push(x0); }
        if (o?.vao) { const nais = figee ? 1 : doux((t - o.ne / 1000 - k * 0.05) / 0.7); objets.push([o, modele(x, y - (1 - nais) * 0.5, z, 0.98 * e * (0.4 + 0.6 * nais), 0.10, -0.42 + (figee ? 0 : fr * Math.sin(t * 0.5) * 0.45) + an * (1 - fr))]); }
      });
    });

    // Au repos, ombres et reflets n'ont pas besoin d'être refaits à chaque image.
    const bouge = Math.abs(cible - avance) > 0.0004 || etat.some((e) => Math.abs(e.but - e.angle) > 0.002) || ouverture || leve || neuf-- > 0; tour++;

    // 1. Ombres portées, autour du quartier visité
    const f = Math.max(0, Math.min(n - 1, avance)), i0 = Math.floor(f), i1 = Math.min(n - 1, i0 + 1), kk = doux(f - i0), cx = centres[i0][0] + (centres[i1][0] - centres[i0][0]) * kk, cz = centres[i0][1] + (centres[i1][1] - centres[i0][1]) * kk - 5, D = 17, vL = regarder([L[0] * 40, L[1] * 40, L[2] * 40], [0, 0, 0]).m;
    { const X = vL[0] * cx + vL[8] * cz, Y = vL[1] * cx + vL[9] * cz, Z = vL[2] * cx + vL[10] * cz, pas = (2 * D) / TO; vL[12] = -Math.round(X / pas) * pas; vL[13] = -Math.round(Y / pas) * pas; vL[14] = -40 - Z; }
    const lm = mul(ortho(D, D, 5, 80), vL);
    gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    if (bouge || tour % 4 === 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, fOmbre); gl.viewport(0, 0, TO, TO); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(ps.p); gl.uniformMatrix4fv(ps.u.vp, false, lm); for (const [m, x] of [...proches, ...objets]) { gl.uniformMatrix4fv(ps.u.m, false, x); m.dessiner(); } gl.disable(gl.POLYGON_OFFSET_FILL); }

    // 2 et 3. Reflets puis scène
    const brume = j ? 0.0052 : 0.0068, commun = (p) => { gl.useProgram(p.p); const u = p.u; if (u.vp) gl.uniformMatrix4fv(u.vp, false, vp); if (u.lm) gl.uniformMatrix4fv(u.lm, false, lm); if (u.oeil) gl.uniform3fv(u.oeil, oeil); gl.uniform3fv(u.S, SOLEIL); gl.uniform1f(u.jour, j); if (u.t) gl.uniform1f(u.t, figee ? 0 : t % 3600); if (u.brume) gl.uniform1f(u.brume, brume); if (u.L) gl.uniform3fv(u.L, L); for (const k of ['cSol', 'cHaut', 'cHor', 'cBas']) if (u[k]) gl.uniform3fv(u[k], A[k]); if (u.ombre) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tOmbre); gl.uniform1i(u.ombre, 0); } };
    const scene = (miroir) => { commun(po); gl.uniform1f(po.u.miroir, miroir); gl.uniform1f(po.u.px, 1 / TO); gl.uniform1f(po.u.scan, 99); gl.uniform1f(po.u.lueur, j ? 0.02 : 1); gl.uniform1f(po.u.feu, 1.0); for (const [m, x] of miroir ? proches : decor) { gl.uniformMatrix4fv(po.u.m, false, x); m.dessiner(); } gl.uniform1f(po.u.lueur, j ? 0.35 : 0.42); gl.uniform1f(po.u.feu, 0.25); for (const [m, x] of objets) { gl.uniformMatrix4fv(po.u.m, false, x); m.dessiner(); } };
    if (bouge || tour % 2 === 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, surf.reflet.f); gl.viewport(0, 0, surf.reflet.w, surf.reflet.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.colorMask(true, true, true, true); scene(1);
    // la transparence du reflet sert de masque : on la remet à 1 là où il y a de la matière
    gl.colorMask(false, false, false, true); gl.depthFunc(gl.NOTEQUAL); gl.useProgram(pm().p); gl.bindVertexArray(vide); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, surf.ms.f); gl.viewport(0, 0, surf.ms.w, surf.ms.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); scene(0);
    // 4. L'eau
    commun(pe); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, surf.reflet.tex); gl.uniform1i(pe.u.reflet, 1); gl.uniform2f(pe.u.res, surf.ms.w, surf.ms.h); gl.uniform3fv(pe.u.iles, centres.flatMap((c, i) => [c[0], c[1], rayon(i)])); gl.bindVertexArray(eau); gl.drawArrays(gl.TRIANGLES, 0, eau.n);
    // 5. Le ciel, seulement là où rien n'est encore peint
    commun(pc); gl.uniform3fv(pc.u.av, vue.z.map((x) => -x)); gl.uniform3fv(pc.u.dr, vue.x); gl.uniform3fv(pc.u.ha, vue.y); gl.uniform2f(pc.u.ouv, 1 / P[0], 1 / P[5]); gl.uniform2fv(pc.u.dec, dec); gl.bindVertexArray(vide); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 6. Halo et finition
    gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, surf.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, surf.net.f); gl.blitFramebuffer(0, 0, surf.ms.w, surf.ms.h, 0, 0, surf.ms.w, surf.ms.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const passe = (p, vers, src, x, y) => { gl.bindFramebuffer(gl.FRAMEBUFFER, vers.f); gl.viewport(0, 0, vers.w, vers.h); gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform1i(p.u.s, 0); gl.uniform2f(p.u.p, x, y); gl.bindVertexArray(vide); gl.drawArrays(gl.TRIANGLES, 0, 3); }, { net, a1, a2, b1, b2 } = surf;
    passe(px, a1, net, 1 / net.w, 1 / net.h); passe(pb, a2, a1, 1 / a1.w, 0); passe(pb, a1, a2, 0, 1 / a1.h); passe(pb, b1, a1, 1 / b1.w, 0); passe(pb, b2, b1, 0, 1 / b1.h); passe(pb, b1, b2, 1.8 / b1.w, 0); passe(pb, b2, b1, 0, 1.8 / b1.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, toile.width, toile.height); gl.useProgram(pf.p); [[net, 's'], [a1, 'h1'], [b2, 'h2']].forEach(([s, k], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform1i(pf.u[k], i); }); gl.uniform1f(pf.u.jour, j); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  }
  let pMasque = null; const pm = () => (pMasque ||= programme(gl, `precision highp float;void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,1.,1.);}`, `precision lowp float;out vec4 o;void main(){o=vec4(1.);}`));

  let encours = false, der = 0;
  function boucle(ms) {
    if (document.hidden || !encours) { encours = false; return; }
    if (calme() && !reveil && Math.abs(lireAvance() - avance) < 0.001) return void requestAnimationFrame(boucle);
    reveil = false; dessiner(ms);
    // Qualité adaptée : si l'appareil peine, on dessine moins fin plutôt que de saccader.
    if (der) { cadres.push(ms - der); if (cadres.length > 30) { const moy = cadres.sort((a, b) => a - b)[15]; cadres = []; if (moy > 23 && qualite > 0.7) { if (ech > 2) ech = 2; else qualite = Math.max(0.7, qualite - 0.25); taille(); } } } der = ms;
    requestAnimationFrame(boucle);
  }
  const lancer = () => { if (!encours && !document.hidden) { encours = true; der = 0; cadres = []; requestAnimationFrame(boucle); } };

  /* ---------------------------------------------------------------- Panneaux des quartiers */
  const rail = [...document.querySelectorAll('[data-rail]')];
  Q.forEach((q, i) => {
    const sec = document.getElementById('q-' + q.cle), titre = sec.querySelector('[data-nom]'), desc = sec.querySelector('[data-desc]'), ouvrir = sec.querySelector('[data-ouvrir]'), quai = [...sec.querySelectorAll('[data-choix]')], zone = sec.querySelector('.quai');
    const choisir = (k, tourne = true) => { const nb = q.applis.length; k = ((k % nb) + nb) % nb; const a = q.applis[k]; etat[i].choix = k; if (tourne) { let d = -(k / nb) * 6.28318 - etat[i].but; d -= 6.28318 * Math.round(d / 6.28318); etat[i].but += d; } titre.textContent = a.nom; desc.textContent = a.desc; ouvrir.href = a.url; quai.forEach((b, x) => b.setAttribute('aria-pressed', String(x === k))); const b = quai[k]; if (zone && b) zone.scrollTo({ left: b.offsetLeft - zone.clientWidth / 2 + b.offsetWidth / 2, behavior: calme() ? 'auto' : 'smooth' }); reveil = true; };
    q.choisir = choisir; quai.forEach((b, k) => b.addEventListener('click', () => choisir(k)));
    sec.querySelector('[data-prec]').addEventListener('click', () => choisir(etat[i].choix - 1)); sec.querySelector('[data-suiv]').addEventListener('click', () => choisir(etat[i].choix + 1));
    ouvrir.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || calme()) return; const a = q.applis[etat[i].choix]; if (!a.pos) return; e.preventDefault(); ouverture = { t: performance.now() / 1000, pos: a.pos }; racine.classList.add('plongee'); setTimeout(() => { location.href = ouvrir.href; }, 720); });
    // Glisser sur la scène fait tourner le plateau ; toucher un objet le fait venir devant.
    const zoneScene = sec.querySelector('.scene'); let dep = null;
    zoneScene.addEventListener('pointerdown', (e) => { dep = { x: e.clientX, y: e.clientY, but: etat[i].but, bouge: false }; });
    zoneScene.addEventListener('pointermove', (e) => { if (!dep) return; const dx = e.clientX - dep.x; if (Math.abs(dx) > 8) { dep.bouge = true; etat[i].but = dep.but + (dx / Math.min(W, 900)) * 3; } });
    const fin = (e) => { if (!dep) return; const d = dep; dep = null; if (d.bouge) { const nb = q.applis.length; choisir(Math.round((-etat[i].but / 6.28318) * nb)); return; } if (e.type !== 'pointerup') return; let best = null; q.applis.forEach((a, k) => { if (!a.pos || !vpA) return; const [x, y, z] = a.pos, w = vpA[3] * x + vpA[7] * y + vpA[11] * z + vpA[15]; if (w <= 0) return; const sx = ((vpA[0] * x + vpA[4] * y + vpA[8] * z + vpA[12]) / w * 0.5 + 0.5) * W, sy = (0.5 - (vpA[1] * x + vpA[5] * y + vpA[9] * z + vpA[13]) / w * 0.5) * H, dd = Math.hypot(sx - e.clientX, sy - e.clientY); if (dd < (H * 1.1) / w + 20 && (!best || dd < best.dd)) best = { k, dd }; }); if (best) { if (best.k === etat[i].choix) ouvrir.click(); else choisir(best.k); } };
    zoneScene.addEventListener('pointerup', fin); zoneScene.addEventListener('pointercancel', fin); zoneScene.addEventListener('pointerleave', fin);
    choisir(0);
  });
  const suivreRail = () => { const v = lireAvance(), k = Math.round(v); rail.forEach((a) => { const on = +a.dataset.rail === k; if (on !== (a.getAttribute('aria-current') === 'true')) a.setAttribute('aria-current', String(on)); }); racine.classList.toggle('en-voyage', v > -0.5 && v < n - 0.4); };
  addEventListener('scroll', suivreRail, { passive: true }); suivreRail();
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || avance < -0.4 || avance > n - 0.5) return; if (e.key === 'ArrowRight') Q[quartier].choisir(etat[quartier].choix + 1); if (e.key === 'ArrowLeft') Q[quartier].choisir(etat[quartier].choix - 1); });
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { souris = [(e.clientX / W) * 2 - 1, (e.clientY / H) * 2 - 1]; }, { passive: true });

  addEventListener('resize', taille); addEventListener('alphabette:theme', () => { reveil = true; neuf = 4; }); document.addEventListener('visibilitychange', lancer);
  new MutationObserver(() => { reveil = true; setTimeout(taille, 60); }).observe(racine, { attributes: true, attributeFilter: ['data-ab-density'] });
  new MutationObserver(() => { reveil = true; neuf = 4; }).observe(racine, { attributes: true, attributeFilter: ['data-ab-theme', 'data-ab-simple', 'data-calme'] });
  addEventListener('pageshow', () => { ouverture = null; racine.classList.remove('plongee'); lancer(); });
  toile.addEventListener('webglcontextlost', () => { encours = false; racine.classList.add('sans-3d'); });
  taille(); avance = lireAvance(); lancer();
  // On ne télécharge que les îles proches ; les suivantes arrivent en route.
  const ile = (i) => Promise.all([charger('ile' + Math.min(i, 7), 'ile7'), charger('plateau' + Math.round(rayon(i) * 10)), charger('socle'), i === 4 && charger('roue'), i === 6 && charger('sphere')]).then(() => { etat[i].ne ??= performance.now(); reveil = true; }), applis = (i) => Promise.all(Q[i].applis.map((a) => charger(a.cle, 'generique')));
  let occupe = false; const besoin = async () => { if (occupe) return; occupe = true; for (let fini = false; !fini;) { fini = true; const v = lireAvance(), ordre = [...Q.keys()].filter((i) => Math.abs(i - v) <= 1.7).sort((x, y) => Math.abs(x - v) - Math.abs(y - v)); for (const i of ordre) if (!Q[i].pret) { Q[i].pret = true; await ile(i); racine.classList.add('avec-3d'); await applis(i); fini = false; break; } } occupe = false; };
  addEventListener('scroll', besoin, { passive: true }); besoin().then(() => { const v = lireAvance(); if (v < 0.5 && n > 2 && !navigator.connection?.saveData) ile(2).then(() => ile(1)); });
  window.__monde = { tout: () => Promise.all([...Q.keys()].map((i) => { Q[i].pret = true; return ile(i).then(() => applis(i)); })), dessiner, stop: () => { encours = false; }, aller: (v) => { avance = v; }, taille, regler: (q, e) => { qualite = q; ech = e; taille(); } };
}
