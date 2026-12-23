/** Mini-moteur 3D des pages d'applis et des portraits (WebGL 2, sans bibliothèque) : un objet, son reflet, un horizon calme. */
import { AMBIANCES, LUMIERE, maillage, modele, mul, norme, persp, programme, regarder } from './matiere.js';

const VS = `precision highp float;layout(location=0) in vec3 p;layout(location=1) in float ao;layout(location=2) in vec3 n;layout(location=3) in float b;layout(location=4) in vec4 c;uniform mat4 vp,m;out vec3 w,q;out vec4 k;out vec3 a;
void main(){vec4 x=m*vec4(p,1.);w=x.xyz;q=mat3(m)*n;k=c;a=vec3(ao,b*2.,p.y);gl_Position=vp*x;}`;
const FS = `precision highp float;in vec3 w,q;in vec4 k;in vec3 a;uniform vec3 oeil,brume;uniform float scan,force,al,reflet,sol;out vec4 o;${LUMIERE}
void main(){if(a.z>scan)discard;vec3 v=normalize(oeil-w),n=normalize(q);if(dot(n,v)<0.&&!gl_FrontFacing)n=-n;vec3 c=matiere(lin(k.rgb),a.y,k.a,a.x,n,v,1.);
 float bord=smoothstep(.07,0.,scan-a.z)*step(scan,1.05);c=film(c)+bord*vec3(1.,.62,.2);float t=al;if(reflet>.5)t*=.34*smoothstep(1.5,0.,sol-w.y);o=vec4(mix(brume,c,force),1.)*t;}`;
const VF = `precision highp float;out vec2 u;void main(){u=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(u,1.,1.);}`;
/** Fond : un grand ciel dégradé, un soleil bas et flou, une ligne d'eau. Volontairement calme : du texte passe devant. */
const FF = `precision highp float;in vec2 u;uniform vec2 r;uniform float jour,hz,t,voile;uniform vec2 so;out vec4 o;
void main(){vec2 p=vec2(u.x*r.x,u.y);float y=p.y-hz;vec2 s=p-so;float d=length(s);
 vec3 n=mix(vec3(.19,.115,.29),vec3(.045,.045,.125),smoothstep(0.,1.15,y))+vec3(.42,.17,.09)*exp(-d*1.7)*.62,j=mix(vec3(.985,.93,.89),vec3(.80,.88,.97),smoothstep(0.,1.2,y))+vec3(.03,.02,-.02)*exp(-d*2.);
 float di=smoothstep(.215,.205,d);n=mix(n,mix(vec3(.62,.27,.13),vec3(.80,.47,.22),smoothstep(-.2,.2,s.y)),di*.75);j=mix(j,vec3(1.,.86,.66),di*.9);
 vec3 c=mix(n,j,jour);
 if(y<0.){float q=-y;vec2 m=vec2(s.x+.012*sin(q*70.-t*1.2)*(.3+q*2.),0.);float bande=exp(-m.x*m.x*(9.-4.*q))*(.55+.45*sin(q*(95.-60.*q)-t*1.5))*exp(-q*1.5);
  vec3 mn=mix(vec3(.10,.075,.20),vec3(.032,.03,.095),smoothstep(0.,.7,q))+vec3(.55,.25,.11)*bande*.42,mj=mix(vec3(.74,.85,.93),vec3(.88,.92,.97),smoothstep(0.,.8,q))+vec3(.16,.10,.0)*bande;c=mix(mn,mj,jour);}
 c=mix(c,mix(vec3(.047,.055,.155),vec3(.902,.912,.957),jour),voile);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1.);}`;

export function moteur(toile, { fond = true, conserver = false } = {}) {
  const gl = toile.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: conserver, powerPreference: 'low-power' }); if (!gl) return null;
  let po, pf, objet = null; try { po = programme(gl, VS, FS); pf = fond && programme(gl, VF, FF); } catch (e) { console.warn(e); return null; }
  const vide = gl.createVertexArray(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    gl, charger(b) { objet = maillage(gl, b); },
    /** e : { x,y,z, taille, rx, ry, scan, force, a, jour, t, brume, oeil, cible, fov, sol, hz, soleil, voile (0 = plein décor, 1 = fond uni), gain } */
    dessiner(e) {
      const W = toile.width, H = toile.height, A = AMBIANCES[e.jour ? 'jour' : 'nuit']; gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND);
      if (pf && e.fond !== 0) { gl.disable(gl.DEPTH_TEST); gl.useProgram(pf.p); gl.uniform2f(pf.u.r, W / H, 1); gl.uniform1f(pf.u.jour, e.jour ? 1 : 0); gl.uniform1f(pf.u.hz, e.hz ?? -0.35); gl.uniform1f(pf.u.t, e.t || 0); gl.uniform1f(pf.u.voile, e.voile || 0); gl.uniform2fv(pf.u.so, e.soleil || [0, 0]); gl.bindVertexArray(vide); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      if (!objet || e.a === 0) return;
      const oeil = e.oeil || [0, 0, 6], vp = mul(persp(e.fov || 0.8, W / H, 0.1, 60), regarder(oeil, e.cible || [oeil[0], oeil[1], oeil[2] - 1]).m), u = po.u, m = modele(e.x || 0, e.y || 0, e.z || 0, e.taille || 1, e.rx || 0, e.ry || 0);
      gl.enable(gl.DEPTH_TEST); gl.useProgram(po.p); gl.uniformMatrix4fv(u.vp, false, vp); for (const k of ['L', 'cSol', 'cHaut', 'cHor', 'cBas']) gl.uniform3fv(u[k], k === 'L' ? norme(A.L) : A[k].map((x) => x * (e.gain || 1)));
      gl.uniform3fv(u.oeil, oeil); gl.uniform3fv(u.brume, e.brume || [0.05, 0.045, 0.13]); gl.uniform1f(u.force, e.force ?? 1); gl.uniform1f(u.al, e.a ?? 1); gl.uniform1f(u.scan, e.scan ?? 9);
      if (e.sol !== undefined) { const r = m.slice(); for (const k of [1, 5, 9]) r[k] = -m[k]; r[13] = 2 * e.sol - m[13]; gl.uniform1f(u.reflet, 1); gl.uniform1f(u.sol, e.sol); gl.uniformMatrix4fv(u.m, false, r); objet.dessiner(); gl.clear(gl.DEPTH_BUFFER_BIT); }
      gl.uniform1f(u.reflet, 0); gl.uniformMatrix4fv(u.m, false, m); objet.dessiner();
    },
  };
}
