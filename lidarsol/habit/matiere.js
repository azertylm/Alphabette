/** Lumière et matières communes au monde et aux pages d'applis (GLSL). */
/** Rendu « pellicule » qui préserve les teintes : un orange reste orange même en pleine lumière. */
export const FILM = `vec3 film(vec3 x){float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,1.12);x=max(x,0.)*.74;vec3 c=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);float m=max(max(x.r,x.g),x.b)+1e-4,k=clamp((m*(2.51*m+.03))/(m*(2.43*m+.59)+.14),0.,1.);return pow(mix(c,x/m*k,.38),vec3(1./2.2));}`;
export const LUMIERE = `
uniform vec3 L,cSol,cHaut,cHor,cBas;
vec3 lin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
${FILM}
vec3 studio(vec3 d,float flou){vec3 c=mix(cHor,cHaut,smoothstep(-.02,mix(.55,1.,flou),d.y));c=mix(cBas,c,smoothstep(-mix(.03,.7,flou),mix(.05,.5,flou),d.y));
 float s=max(dot(d,L),0.),g=max(dot(d,normalize(vec3(-.85,.4,.4))),0.);return c+cSol*pow(s,mix(260.,7.,flou))*mix(3.2,.35,flou)+cHaut*pow(g,mix(26.,5.,flou))*mix(1.6,.4,flou);}
vec3 matiere(vec3 base,float bri,float lueur,float ao,vec3 n,vec3 v,float ombre){
 float metal=step(1.5,bri),br=mix(clamp(bri,0.,1.),.86,metal),nl=max(dot(n,L),0.),nv=max(dot(n,v),.001);
 vec3 aoc=max(vec3(ao),((ao*(2.04*base-.33)+(-4.79*base+.64))*ao+(2.75*base+.69))*ao);
 vec3 ciel=mix(cBas,mix(cHor,cHaut,.45),smoothstep(-1.,1.,n.y))+cHor*.22*max(dot(n,normalize(vec3(L.x,.12,-.7))),0.);
 vec3 dif=base*(cSol*nl*ombre+ciel*aoc)*(1.-metal*.92);
 vec3 r=reflect(-v,n);float f=pow(1.-nv,5.);vec3 F=mix(vec3(.035+.55*f*br*br),base*(1.-f)+f,metal);
 vec3 sp=studio(r,1.-br)*F*mix(ao,1.,.25)*(.25+.75*br)*mix(1.,1.9,metal);
 return mix(dif+sp,base*(.95+.35*lueur),lueur);}`;

/** Ambiances : l'heure bleue (nuit) et le grand matin (jour). Couleurs en lumière linéaire. */
export const AMBIANCES = {
  nuit: { L: [0.66, 0.50, 0.50], cSol: [2.75, 1.46, 0.74], cHaut: [0.16, 0.21, 0.58], cHor: [0.40, 0.24, 0.42], cBas: [0.075, 0.06, 0.16] },
  jour: { L: [0.55, 0.70, 0.46], cSol: [2.25, 2.02, 1.68], cHaut: [0.30, 0.50, 0.95], cHor: [0.62, 0.74, 0.92], cBas: [0.36, 0.33, 0.32] },
};
export const norme = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };

/* Matrices (colonnes) */
export const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return o; };
export const persp = (f, r, n, l) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / r, 0, 0, 0, 0, t, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0]); };
export const ortho = (w, h, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
export const modele = (x, y, z, e, rx, ry) => { const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry); return new Float32Array([e * cy, e * sx * sy, -e * cx * sy, 0, 0, e * cx, e * sx, 0, e * sy, -e * sx * cy, e * cx * cy, 0, x, y, z, 1]); };
const v3 = { moins: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], croix: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pt: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mix: (a, b, k) => a.map((x, i) => x + (b[i] - x) * k) };
export { v3 };
export const regarder = (e, c) => { const z = norme(v3.moins(e, c)), x = norme(v3.croix([0, 1, 0], z)), y = v3.croix(z, x); return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -v3.pt(x, e), -v3.pt(y, e), -v3.pt(z, e), 1]), x, y, z }; };

export function programme(gl, v, f, defs = '') {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, `#version 300 es\n${defs}${s}`); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error('3D', gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('3D : ' + gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u };
}
/** Fichier du four (voir modeles/four.mjs) → maillage prêt à dessiner. */
export function maillage(gl, buf) {
  const t = new DataView(buf), nv = t.getUint32(0, true), ni = t.getUint32(4, true), r = t.getFloat32(8, true), l = t.getUint32(12, true), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, 16, nv * 16), gl.STATIC_DRAW);
  for (const [i, n, ty, no, d] of [[0, 3, gl.SHORT, true, 0], [1, 1, gl.UNSIGNED_SHORT, true, 6], [2, 3, gl.BYTE, true, 8], [3, 1, gl.UNSIGNED_BYTE, true, 11], [4, 4, gl.UNSIGNED_BYTE, true, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, ty, no, 16, d); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, 16 + nv * 16, ni * l), gl.STATIC_DRAW); gl.bindVertexArray(null);
  let bas = 1; for (let i = 0; i < nv; i++) bas = Math.min(bas, t.getInt16(16 + i * 16 + 2, true) / 32767);
  return { vao, n: ni, r, bas, type: l === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, dessiner() { gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, ni, this.type, 0); } };
}
