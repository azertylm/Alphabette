/** Mini-moteur 3D (WebGL 2, sans bibliothèque) : un objet plein à facettes + un sol de points façon relevé LiDAR. */
export const VS_OBJ = `#version 300 es
precision highp float;layout(location=0) in vec3 p;layout(location=1) in vec4 c;uniform mat4 vp,m;uniform float pts,ratio;out vec3 w;out vec4 k;out float h;
void main(){vec4 q=m*vec4(p,1.);w=q.xyz;k=c;h=p.y;gl_Position=vp*q;gl_PointSize=pts*ratio;}`;
export const FS_OBJ = `#version 300 es
precision highp float;in vec3 w;in vec4 k;in float h;uniform vec3 oeil,brume;uniform float scan,force,points,jour,a;out vec4 o;
void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w)));vec3 v=normalize(oeil-w);if(dot(n,v)<0.)n=-n;
 vec3 base=pow(k.rgb,vec3(2.2));
 float cle=max(dot(n,normalize(vec3(.55,.75,.6))),0.),contre=max(dot(n,normalize(vec3(-.8,.1,.3))),0.),dos=pow(1.-max(dot(n,v),0.),2.6);
 float spec=pow(max(dot(reflect(-normalize(vec3(.55,.75,.6)),n),v),0.),22.);
 vec3 c=base*(vec3(.20,.19,.34)+cle*vec3(1.22,1.08,.86)+contre*vec3(.34,.26,.72)+max(-n.y,0.)*vec3(.30,.12,.04))+spec*.35*vec3(1.,.93,.8)+dos*vec3(.22,.30,.85)*(1.-.6*jour);
 c=mix(c,base*1.18+.05,k.a);
 c=pow(c/(1.+.12*c),vec3(1./2.2));
 float bord=smoothstep(.10,0.,abs(h-scan));
 if(points>.5){if(h<scan-.02)discard;c=mix(vec3(.18,.5,1.),vec3(1.,.72,.15),h*.5+.5);}
 else{if(h>scan)discard;c=mix(c,vec3(1.,.80,.35),bord*step(scan,1.05));}
 o=vec4(mix(brume,c,force),1.)*a;}`;
const VS_SOL = `#version 300 es
precision highp float;layout(location=0) in vec2 g;uniform mat4 vp;uniform float t,defil,ratio;uniform vec3 oeil;out vec3 k;out float f;
float H(vec2 p){return .55*sin(p.x*.55+1.3)*cos(p.y*.42)+.28*sin(p.x*1.3-p.y*.9)+.14*sin(p.x*2.7+p.y*2.1);}
vec3 rampe(float x){x=clamp(x,0.,1.);vec3 a=vec3(.20,.13,.62),b=vec3(.13,.44,1.),c=vec3(.07,.76,.70),d=vec3(.70,.88,.23),e=vec3(1.,.69,.10),g=vec3(1.,.32,.20);
 return x<.2?mix(a,b,x*5.):x<.4?mix(b,c,x*5.-1.):x<.6?mix(c,d,x*5.-2.):x<.8?mix(d,e,x*5.-3.):mix(e,g,x*5.-4.);}
void main(){vec2 q=g;q.y=mod(g.y+defil,18.)-15.;vec2 monde=vec2(q.x,q.y-defil);float h=H(monde)*(.35+.12*abs(q.x));
 vec3 p=vec3(q.x,-1.75+h,q.y);float d=distance(p,oeil);float onde=mod(t*3.2,26.);float s=smoothstep(.7,0.,abs(d-onde));
 k=rampe(.5+h*.55)+s*vec3(.6,.5,.3);f=smoothstep(17.,5.,d)*smoothstep(1.2,3.,d)*(.55+.9*s);gl_Position=vp*vec4(p,1.);gl_PointSize=clamp(17./d,1.2,4.5)*ratio*(1.+.6*s);}`;
const FS_SOL = `#version 300 es
precision mediump float;in vec3 k;in float f;uniform float jour,a;out vec4 o;void main(){vec2 u=gl_PointCoord-.5;if(dot(u,u)>.25)discard;float al=f*a;o=vec4(mix(k,k*.72,jour)*al,al);}`;

export const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return o; };
export const persp = (f, r, n, l) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / r, 0, 0, 0, 0, t, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0]); };
const vue = (e, tx, ty) => { const cx = Math.cos(tx), sx = Math.sin(tx), cy = Math.cos(ty), sy = Math.sin(ty); const R = new Float32Array([cy, sx * sy, -cx * sy, 0, 0, cx, sx, 0, sy, -sx * cy, cx * cy, 0, 0, 0, 0, 1]); const T = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -e[0], -e[1], -e[2], 1]); return mul(R, T); };
export const modele = (x, y, z, e, rx, ry) => { const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry); return new Float32Array([e * cy, e * sx * sy, -e * cx * sy, 0, 0, e * cx, e * sx, 0, e * sy, -e * sx * cy, e * cx * cy, 0, x, y, z, 1]); };

export function moteur(toile, { sol = true, conserver = false, points = 9000 } = {}) {
  const gl = toile.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: conserver, powerPreference: 'low-power' });
  if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('3D', gl.getProgramInfoLog(p)); return null; } const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  const po = prog(VS_OBJ, FS_OBJ), ps = sol && prog(VS_SOL, FS_SOL); if (!po) return null;
  let vao = null, n = 0, vs = null;
  if (ps) { const g = new Float32Array(points * 2); let r = 7; const al = () => ((r = (r * 16807) % 2147483647) / 2147483647); for (let i = 0; i < points; i++) { g[i * 2] = (al() - 0.5) * 22; g[i * 2 + 1] = al() * 18; } vs = gl.createVertexArray(); gl.bindVertexArray(vs); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, g, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    gl,
    charger(buf) { vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 12, 8); n = buf.byteLength / 12; },
    /** e : { x,y,z, taille, rx, ry, scan, force, a, jour, t, defil, brume, oeil, incl, ratio, solA } */
    dessiner(e) {
      const W = toile.width, H = toile.height; gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const oeil = e.oeil || [0, 0, 6], vp = mul(persp(e.fov || 0.8, W / H, 0.1, 60), vue(oeil, e.incl || 0, 0)), ratio = e.ratio || 1;
      if (ps && e.solA !== 0) { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.useProgram(ps.p); gl.uniformMatrix4fv(ps.u.vp, false, vp); gl.uniform1f(ps.u.t, e.t || 0); gl.uniform1f(ps.u.defil, e.defil || 0); gl.uniform1f(ps.u.ratio, ratio); gl.uniform3fv(ps.u.oeil, oeil); gl.uniform1f(ps.u.jour, e.jour || 0); gl.uniform1f(ps.u.a, e.solA ?? 1); gl.bindVertexArray(vs); gl.drawArrays(gl.POINTS, 0, points); }
      if (!n || e.a === 0) return;
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.useProgram(po.p); const u = po.u;
      gl.uniformMatrix4fv(u.vp, false, vp); gl.uniformMatrix4fv(u.m, false, modele(e.x || 0, e.y || 0, e.z || 0, e.taille || 1, e.rx || 0, e.ry || 0));
      gl.uniform3fv(u.oeil, oeil); gl.uniform3fv(u.brume, e.brume || [0.03, 0.03, 0.1]); gl.uniform1f(u.force, e.force ?? 1); gl.uniform1f(u.jour, e.jour || 0); gl.uniform1f(u.a, e.a ?? 1); gl.uniform1f(u.ratio, ratio); gl.uniform1f(u.pts, 1.6);
      gl.bindVertexArray(vao); const scan = e.scan ?? 2; gl.uniform1f(u.scan, scan);
      gl.uniform1f(u.points, 0); gl.drawArrays(gl.TRIANGLES, 0, n);
      if (scan < 1.05) { gl.uniform1f(u.points, 1); gl.drawArrays(gl.POINTS, 0, n); }
    },
  };
}
