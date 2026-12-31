// The Brandspace logo as a live 3D object. Plain WebGL2, no library: about 60 KB with the shape.
const VERT = `#version 300 es
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN;
uniform mat4 uM,uVP; uniform float uS; out vec3 vW,vN,vO;
void main(){ vO=aP.xyz*uS; vec4 w=uM*vec4(vO,1.); vW=w.xyz; vN=mat3(uM)*aN.xyz; gl_Position=uVP*w; }`;
const FRAG = `#version 300 es
precision highp float;
in vec3 vW,vN,vO; out vec4 o;
uniform vec3 uCam,uBase; uniform vec4 uMat; /* kind, coat roughness, grain, icon */ uniform vec2 uEnv; uniform float uSweep,uGlow,uIcon,uFade; uniform mat3 uR; uniform vec3 uNd[3];
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float box(vec3 d,vec3 c,float hw,float hh,float s){ vec3 f=normalize(c),r=normalize(cross(vec3(0.,1.,.001),f)),u=cross(f,r); float t=dot(d,f); if(t<.02) return 0.;
  vec2 p=vec2(dot(d,r),dot(d,u))/t; return smoothstep(hw+s,hw-s,abs(p.x))*smoothstep(hh+s,hh-s,abs(p.y)); }
vec3 env(vec3 d,float r){ // a photo studio: white cove, black flags, three softboxes, one travelling strip
  float a=uEnv.x,b=uEnv.y; d.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*d.xz; d.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*d.yz;
  float s=.03+r*.9; vec3 c=mix(vec3(.30,.32,.33),vec3(.80,.82,.84),smoothstep(-.7-r,.9+r,d.y));
  c*=1.-.80*smoothstep(.30+s,.0,abs(d.y+.06))*smoothstep(-.25,.35,abs(d.x)); // flags give the edge its shape
  c+=vec3(1.,.995,.98)*2.6*box(d,vec3(-.55,1.,.75),.62,.40,s);
  c+=vec3(.95,.98,1.)*2.2*box(d,vec3(1.25,.35,.55),.10,1.05,s*.8);
  c+=vec3(1.)*1.5*box(d,vec3(-1.4,.05,.35),.16,.95,s);
  c+=vec3(1.)*5.*box(d,vec3(uSweep,.12,1.),.07,1.7,s*.7)*smoothstep(1.9,1.2,abs(uSweep));
  return c; }
float sdSeg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,v=b-a; return length(q-v*clamp(dot(q,v)/dot(v,v),0.,1.)); }
float sdTri(vec2 p){ vec2 a=vec2(-.667,.215),b=vec2(-.667,-.250),c=vec2(-.262,-.018); vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;
  vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.); float s=sign(e0.x*e2.y-e0.y*e2.x);
  vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x))); return -sqrt(d.x)*sign(d.y); }
float icon(vec2 p){ // signs set into the three dots: search, love, spark
  if(uMat.w<1.5){ float r=abs(length(p-vec2(-.08,.08))-.25)-.052; return min(r,sdSeg(p,vec2(.13,-.13),vec2(.33,-.33))-.062); }
  if(uMat.w<2.5){ p.y+=.30; p*=1.65; p.x=abs(p.x); float d=(p.y+p.x>1.)?sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-sqrt(2.)/4.:sqrt(min(dot(p-vec2(0.,1.),p-vec2(0.,1.)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y); return d/1.65; }
  if(uMat.w>5.5) return min(sdSeg(p,vec2(-.27,-.26),vec2(-.27,-.06)),min(sdSeg(p,vec2(0.,-.26),vec2(0.,.12)),sdSeg(p,vec2(.27,-.26),vec2(.27,.30))))-.085;
  if(uMat.w>4.5) return min(sdSeg(p,vec2(-.30,-.01),vec2(-.08,-.24)),sdSeg(p,vec2(-.08,-.24),vec2(.32,.24)))-.085;
  if(uMat.w>3.5) return min(sdSeg(p,vec2(-.28,.25),vec2(.28,.25)),min(sdSeg(p,vec2(-.28,0.),vec2(.28,0.)),sdSeg(p,vec2(-.28,-.25),vec2(.06,-.25))))-.07;
  p=abs(p); float k=pow(p.x+1e-4,.52)+pow(p.y+1e-4,.52); return (k-.68)*.42; }
void main(){
  if(uMat.w<.5) for(int i=0;i<3;i++) if(length(vO.xy-uNd[i].xy)<uNd[i].z*.94) discard; // the bars end where the dots begin
  vec3 N=normalize(vN),V=normalize(uCam-vW),b=uBase; float ink=uMat.x,cr=uMat.y,gr=uMat.z,ao=1.;
  vec3 q=vO*(ink>.5?vec3(46.,300.,300.):vec3(230.)); float e=.6; // fine grain: leather-soft on green, brushed on black
  vec3 g=vec3(n3(q+vec3(e,0,0))-n3(q-vec3(e,0,0)),n3(q+vec3(0,e,0))-n3(q-vec3(0,e,0)),n3(q+vec3(0,0,e))-n3(q-vec3(0,0,e)));
  float px=length(fwidth(q)); float keep=smoothstep(1.6,.35,px); vec3 Nb=normalize(N-uR*g*gr*keep);
  if(uMat.x<.25&&uMat.w<.5){ float d=sdTri(vO.xy); ao*=mix(1.,mix(.52,1.,smoothstep(-.01,.12,d)),smoothstep(.3,.9,abs((vN*uR).z))); }
  float ic=0.; if(uMat.w>.5&&uIcon>.001){ vec3 s=normalize(vO); if(s.z>0.){ float d=icon(s.xy/ (.55+.45*s.z)),w=fwidth(d)+.002; ic=smoothstep(w,-w,d)*uIcon; float rim=smoothstep(.055,.0,abs(d))*uIcon;
      vec2 dg=vec2(dFdx(d),dFdy(d)); N=normalize(N+rim*.35*vec3(normalize(dg+1e-6),0.)); b=mix(b,vec3(.004,.006,.008),ic); ao*=1.-.35*rim*(1.-ic); } }
  float nv=clamp(dot(N,V),0.,1.),F=.04+.96*pow(1.-nv,5.);
  vec3 R=reflect(-V,N),Rb=reflect(-V,Nb);
  vec3 L=normalize(vec3(-.45,.85,.62)); float wrap=clamp((dot(Nb,L)+.45)/1.45,0.,1.);
  vec3 dif=b*(.40+.34*Nb.y+.72*wrap*wrap)*ao; dif+=b*b*.30*(1.-nv)*(1.-ink); // light inside the material
  vec3 spB=env(Rb,.42)*(ink>.5?.055:.045)*ao;
  vec3 coat=env(R,cr)*F*mix(1.15,1.5,ink)*ao;
  vec3 c=dif+spB+coat+b*uGlow*.55; c=c/(1.+max(c-.82,0.)*.75);
  c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
  c+=(h3(gl_FragCoord.xyz)-.5)/255.; o=vec4(c,1.)*uFade; }`;
export const turn = (r, p) => { const m = euler(...r); return [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2]); };
const lin = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const GREEN = lin('#3FD672'), INK = lin('#0E1419');
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const euler = (x, y, z) => { const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]; return [c * e + d * b * f, a * f, -d * e + c * b * f, 0, -c * f + d * b * e, a * e, d * f + c * b * e, 0, d * a, -b, c * a, 0, 0, 0, 0, 1]; };
const place = (p, s, r = euler(0, 0, 0)) => { const m = Float32Array.from(r); for (let i = 0; i < 12; i++) if (i % 4 < 3) m[i] *= s; m[12] = p[0]; m[13] = p[1]; m[14] = p[2]; return m; };
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
function view(eye, at, fov, asp, ox, oy) {
  const f = unit(sub(at, eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), t = 1 / Math.tan(fov / 2), n = .05, z = 40;
  const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1];
  return mul([t / asp, 0, 0, 0, 0, t, 0, 0, -ox, -oy, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0], V);
}
export const NODES = {};
export async function createLogo(canvas, { base = '/3d/logo.gz', maxDpr = 2, force = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !force });
  if (!gl) throw new Error('no webgl2');
  const buf = await new Response((await fetch(base)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), dv = new DataView(buf), hl = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  let at = 4 + hl; const pos = new Int16Array(buf, at, H.nv * 3); at += H.nv * 6; at += (4 - at % 4) % 4; const nor = new Int8Array(buf, at, H.nv * 4); at += H.nv * 4; const idx = new Uint16Array(buf, at, H.ni);
  const SEG = 72, RINGS = 44, sv = (SEG + 1) * (RINGS + 1), P = new Int16Array((H.nv + sv) * 4), N = new Int8Array((H.nv + sv) * 4), I = new Uint16Array(H.ni + SEG * RINGS * 6);
  for (let i = 0; i < H.nv; i++) { P.set([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], 0], i * 4); N.set(nor.subarray(i * 4, i * 4 + 4), i * 4); }
  I.set(idx); let w = H.nv, k = H.ni; const q = 32767 / H.s;
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s <= SEG; s++, w++) { const a = Math.PI * r / RINGS, b = 2 * Math.PI * s / SEG, d = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; P.set([...d.map(v => Math.round(v * q)), 0], w * 4); N.set([...d.map(v => Math.round(v * 127)), 0], w * 4); }
  for (let r = 0; r < RINGS; r++) for (let s = 0; s < SEG; s++, k += 6) { const a = H.nv + r * (SEG + 1) + s, b = a + SEG + 1; I.set([a, a + 1, b, a + 1, b + 1, b], k); }
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); const fs = sh(gl.FRAGMENT_SHADER, FRAG); gl.attachShader(pr, fs); gl.linkProgram(pr);
  const par = gl.getExtension('KHR_parallel_shader_compile'); // let the graphics chip compile without holding up the page
  if (par) while (!gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 16));
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(fs) || 'link'); gl.useProgram(pr);
  const U = n => gl.getUniformLocation(pr, n), u = Object.fromEntries(['uM', 'uVP', 'uS', 'uCam', 'uBase', 'uMat', 'uEnv', 'uSweep', 'uGlow', 'uIcon', 'uFade', 'uR'].map(n => [n, U(n)]));
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, N, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.uniform1f(u.uS, H.s);
  const parts = H.parts.map(p => ({ ...p, ink: ['tri', 'linkA', 'linkR', 'stub'].includes(p.n), at: [0, 0, p.n === 'tri' ? .045 : p.n === 'linkA' ? -.012 : 0] }));
  parts.push({ ...parts.find(p => p.n === 'tri'), at: [0, 0, -.045] }); // the play sign on the back, for full turns
  H.nodes.forEach((n, i) => { NODES[n.n] = [...n.c, 0]; parts.push({ n: n.n, i0: H.ni, ni: SEG * RINGS * 6, node: i + 1, c: [...n.c, 0], r: n.r }); });
  gl.uniform3fv(U('uNd'), H.nodes.flatMap(n => [...n.c, n.r]));
  let dpr = Math.min(devicePixelRatio || 1, maxDpr), W = 0, Hh = 0;
  const size = () => { const a = Math.round(canvas.clientWidth * dpr), b = Math.round(canvas.clientHeight * dpr); if (a !== W || b !== Hh) { canvas.width = W = a; canvas.height = Hh = b; } };
  // state: eye, at, fov, ox, oy (lens shift), rot [x,y,z], pos, env [x,y], sweep, glow {node: n}, icon, open (0..1 parts apart), fade, build (0..1)
  function draw(s) {
    size(); if (!W || !Hh) return; gl.viewport(0, 0, W, Hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const G = mul(place(s.pos || [0, 0, 0], s.scale || 1), euler(...(s.rot || [0, 0, 0]))), VP = view(s.eye, s.at, s.fov || .6, W / Hh, s.ox || 0, s.oy || 0);
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uCam, s.eye); gl.uniform2fv(u.uEnv, s.env || [0, 0]); gl.uniform1f(u.uSweep, s.sweep ?? 9); gl.uniform1f(u.uFade, s.fade ?? 1);
    gl.uniformMatrix3fv(u.uR, false, [G[0], G[1], G[2], G[4], G[5], G[6], G[8], G[9], G[10]].map(v => v / (s.scale || 1)));
    for (const p of parts) {
      const b = s.build?.[p.n] ?? 1, x = s.move?.[p.n] || [0, 0, 0]; if (b <= .001) continue;
      const m = p.node ? place([p.c[0] + x[0], p.c[1] + x[1], p.c[2] + x[2]], p.r * b, euler(...(s.nodeRot || [0, 0, 0]))) : place([p.at[0] + x[0], p.at[1] + x[1], p.at[2] + x[2]], b);
      gl.uniformMatrix4fv(u.uM, false, mul(G, m)); gl.uniform3fv(u.uBase, s.tint && p.node ? lin(s.tint) : p.ink ? INK : GREEN); gl.uniform4f(u.uMat, p.ink ? 1 : 0, p.ink ? .10 : .045, p.ink ? .22 : .20, p.node ? s.kind || p.node : 0);
      gl.uniform1f(u.uGlow, s.glow?.[p.n] || 0); gl.uniform1f(u.uIcon, p.node ? s.icon?.[p.n] ?? 0 : 0); gl.drawElements(gl.TRIANGLES, p.ni, gl.UNSIGNED_SHORT, p.i0 * 2);
    }
  }
  return { draw, gl, setDpr: v => { dpr = v; }, get dpr() { return dpr; }, lose: () => gl.getExtension('WEBGL_lose_context')?.loseContext() };
}
