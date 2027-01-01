// Entorno de Sienna: cielo por hora con nubes reales, lomas lejanas, campo, pasto, árboles, relieve de materiales,
// sombras de contacto y luz interior calculada dentro de cada cuarto.
// Nubes, árboles y pasto: Poly Haven (dominio público, CC0).
import * as THREE from 'three';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mez = (a, b, k) => a + (b - a) * k;
// ruido suave determinista (mismo paisaje en cada visita)
const azar = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mez(mez(azar(i, j), azar(i + 1, j), a), mez(azar(i, j + 1), azar(i + 1, j + 1), a), b); };
const fbm = (x, y, n = 4) => { let s = 0, k = .5; for (let i = 0; i < n; i++) { s += k * ruido(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; k *= .5; } return s; };
let semilla = 7; const rnd = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };

export const CX = 9.85, CZ = -6.3;
// altura del terreno: plano (Bajío), hundido bajo las dos calles de la esquina para que el modelo las dibuje
export function alto(x, z) {
  const r = Math.hypot(x - CX, z - CZ), lejos = paso(70, 220, r);
  const calle = (z > -.06 && z < 8.92) || (x > -10 && x < .2 && z < 1.6);
  let y = calle ? -.5 : -.03;
  if (!calle) y += lejos * (fbm(x * .012 + 5, z * .012, 4) - .45) * 7;
  return y;
}

export function entorno({R, S, cam, calidad}) {
  const T = new THREE.TextureLoader();
  let avisa = () => {};
  const tex = (f, {srgb = true, rep = true, mip = true} = {}) => { const t = T.load('entorno/' + f + '?v=1', () => avisa()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.anisotropy = 8; return t; };
  // grano fino para aplanados: un ruido que se repite sin costura
  const N = 256, dat = new Uint16Array(N * N * 4), F16 = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let v = 0, k = .5, f = 8; for (let o = 0; o < 4; o++) { const p = i / N * f, q = j / N * f, a = Math.floor(p), b = Math.floor(q), u = p - a, w = q - b, U = u * u * (3 - 2 * u), W = w * w * (3 - 2 * w), g = (m, n) => azar(m % f + o * 31, n % f + o * 17); v += k * mez(mez(g(a, b), g(a + 1, b), U), mez(g(a, b + 1), g(a + 1, b + 1), U), W); k *= .5; f *= 2; }
    const c = F16(v); dat.set([c, c, c, F16(1)], (j * N + i) * 4);
  }
  const grano = new THREE.DataTexture(dat, N, N, THREE.RGBAFormat, THREE.HalfFloatType); grano.wrapS = grano.wrapT = THREE.RepeatWrapping; grano.magFilter = THREE.LinearFilter; grano.minFilter = THREE.LinearMipmapLinearFilter; grano.generateMipmaps = true; grano.anisotropy = 8; grano.needsUpdate = true;

  const blanco = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blanco.needsUpdate = true;
  const U = {
    uSol: {value: V3(0, 1, 0)}, uDia: {value: 1}, uLuz: {value: new THREE.Color()}, uNub: {value: tex('nubes.webp', {srgb: false, mip: false})}, uDisco: {value: 1}, uGris: {value: 0}, uSuelo: {value: new THREE.Color('#7d8060')},
    uAO: {value: blanco}, uRes: {value: new THREE.Vector2(1, 1)}, uAOk: {value: 0}, uGrano: {value: grano}, uCam: {value: cam.position}, uArb: {value: new THREE.Color(1, 1, 1)}
  };
  U.uNub.value.wrapT = THREE.ClampToEdgeWrapping;

  // ---------- cielo
  const cieloMat = disco => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: {...U, uDisco: {value: disco}, uGris: {value: disco ? 0 : .88}},
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;uniform vec3 uSol,uLuz,uSuelo;uniform float uDia,uDisco,uGris;uniform sampler2D uNub;
    void main(){vec3 d=normalize(vD);float h=max(d.y,0.),mu=dot(d,uSol);
      float lado=.5+.5*dot(normalize(d.xz+1e-5),normalize(uSol.xz+1e-5));
      vec3 cen=mix(vec3(.17,.23,.40),vec3(.10,.27,.66),uDia);
      vec3 horA=mix(vec3(.50,.48,.55),vec3(.55,.72,.92),uDia),horS=mix(vec3(1.25,.72,.38),vec3(.78,.86,.95),uDia);
      vec3 hor=mix(horA,horS,lado*lado);
      vec3 c=mix(hor,cen,1.-pow(1.-h,3.2));
      float m=max(mu,0.);c+=uLuz*(.05*pow(m,6.)+.16*pow(m,48.)+.5*pow(m,420.));
      if(d.y>0.){float e=asin(min(h,1.))/1.5707963;vec2 u=vec2(atan(d.z,d.x)/6.2831853+.13,e);
        float n=texture2D(uNub,u).r;n=smoothstep(.04,.85,n);float n2=texture2D(uNub,u+vec2(uSol.x,-uSol.y)*.006).r;
        vec3 luz=mix(vec3(1.35,.86,.58),vec3(1.32,1.30,1.26),uDia)*(1.+.7*pow(m,10.));vec3 som=mix(hor*.75,vec3(.62,.70,.82),uDia);
        c=mix(c,mix(luz,som,clamp(n2*1.1-.15,0.,.75)),n*smoothstep(0.,.05,h)*.92);}
      c+=uLuz*uDisco*smoothstep(.99988,.99995,mu)*30.;
      if(d.y<0.){vec3 g=uSuelo*(.35+.65*uDia);c=mix(hor,g,smoothstep(0.,-.12,d.y));}
      c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(1.,1.,1.01),uGris);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const domo = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), cieloMat(1)); domo.frustumCulled = false; domo.renderOrder = -10; S.add(domo);
  const Senv = new THREE.Scene(); { const m = new THREE.Mesh(domo.geometry, cieloMat(0)); m.frustumCulled = false; Senv.add(m); }
  const pm = new THREE.PMREMGenerator(R), talE = pm._setSize; pm._setSize = function () { talE.call(this, calidad.sonda); }; // cielo y cuartos usan el mismo tamaño de reflejo: una sola versión de cada material
  let envRT = null;
  S.fog = new THREE.FogExp2('#c5d4e4', .0021);

  // ---------- campo
  const pasto = tex('pasto.webp'), campo = tex('campo.webp'), pastoN = tex('pasto_n.webp', {srgb: false}), campoN = tex('campo_n.webp', {srgb: false});
  const exteriores = []; // materiales que siempre reciben la luz del cielo, aunque la cámara esté dentro
  const sueloMat = new THREE.MeshStandardMaterial({roughness: .96, envMapIntensity: .8}); exteriores.push(sueloMat);
  sueloMat.onBeforeCompile = s => {
    Object.assign(s.uniforms, {tP: {value: pasto}, tC: {value: campo}, nP: {value: pastoN}, nC: {value: campoN}, uGrano: U.uGrano});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPM;').replace('#include <project_vertex>', '#include <project_vertex>\nvPM=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPM;uniform sampler2D tP,tC,nP,nC,uGrano;float gK,gM;`)
      .replace('#include <map_fragment>', `{vec2 q=vPM.xz;float dC=length(q-vec2(${CX.toFixed(1)},${CZ.toFixed(1)}));
        gM=texture2D(uGrano,q*.0035).r*.6+texture2D(uGrano,q*.017+.3).r*.4;
        gK=clamp(smoothstep(26.,62.,dC+(gM-.5)*40.),0.,1.);
        vec3 a=mix(texture2D(tP,q*.42).rgb,texture2D(tP,q.yx*.13+.37).rgb,.35);
        vec3 b=mix(texture2D(tC,q*.075).rgb,texture2D(tC,q.yx*.021+.2).rgb,.5);
        a*=mix(vec3(1.04,.90,.80),vec3(.84,.88,.76),smoothstep(.35,.65,gM));
        b*=mix(vec3(1.12,1.0,.84),vec3(.74,.84,.62),smoothstep(.38,.6,gM));
        diffuseColor.rgb=mix(a,b,gK);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.80);}`)
      .replace('#include <normal_fragment_maps>', `{vec2 q=vPM.xz;vec3 n=mix(texture2D(nP,q*.42).xyz,texture2D(nC,q*.075).xyz,gK)*2.-1.;
        vec3 w=normalize(vec3(n.x*.9,1.,-n.y*.9));vec3 up=normalize((viewMatrix*vec4(w,0.)).xyz);normal=normalize(normal+up-normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz));}`);
  };
  { // malla del terreno: fina junto a la casa, abierta a lo lejos
    const eje = (c, cortes) => { const a = []; for (let i = -46; i <= 46; i++) { const t = i / 46; a.push(c + Math.sign(t) * (Math.abs(t) * 34 + Math.pow(Math.abs(t), 3) * 176)); } a.push(...cortes); return [...new Set(a.map(v => +v.toFixed(3)))].sort((p, q) => p - q); };
    const X = eje(CX, [-10.01, -9.99, .19, .21]), Z = eje(CZ, [-.07, -.05, 1.59, 1.61, 8.91, 8.93]), pos = [], ix = [];
    for (const z of Z) for (const x of X) pos.push(x, alto(x, z), z);
    const w = X.length; for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, sueloMat); m.receiveShadow = true; m.layers.enable(1); S.add(m);
  }
  { // las dos calles siguen más allá de la maqueta y se cierran los lotes vecinos
    const asf = new THREE.MeshStandardMaterial({color: '#4b4946', roughness: .92}), ban = new THREE.MeshStandardMaterial({color: '#8b8880', roughness: .9}); exteriores.push(asf, ban); relieve(asf, {grano: .006, esc: 3, mancha: .28}); relieve(ban, {grano: .004, esc: 2, mancha: .2});
    const caja = (x0, x1, y0, y1, z0, z1, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.receiveShadow = true; o.castShadow = y1 > 1; o.layers.enable(1); S.add(o); };
    caja(-260, -28.52, -.6, -.2, 1.23, 7.29, asf); caja(28.83, 270, -.6, -.2, 1.23, 7.29, asf); caja(-8.91, -.85, -.6, -.2, -260, -56.52, asf);
    caja(-260, -32.44, -.6, -.02, -.05, 1.56, ban); caja(29.91, 270, -.6, -.02, -.05, 1.56, ban); caja(-260, -23.62, -.6, -.02, 7.29, 8.96, ban); caja(28.83, 270, -.6, -.02, 7.29, 8.96, ban);
    caja(-9.95, -8.34, -.6, -.08, -260, -47.03, ban); caja(-1.41, .19, -.6, -.07, -260, -46.84, ban);
    // banquetas: losas completas con su junta y su pendiente a la guarnición (en el modelo comprimido venían con triángulos perdidos)
    const losa = new THREE.MeshStandardMaterial({color: '#a3a29d', roughness: .88, vertexColors: true}); exteriores.push(losa); relieve(losa, {grano: .004, esc: 2, mancha: .2});
    const vp = [], vc = [], pend = (x, z) => -.09 * Math.min(1, Math.max(0, z > 4 ? (8.885 - z) / 1.5 : Math.max(z + .042, Math.min(.162 - x, x + 9.94)) / 1.5));
    const poli = (ps, dy, t) => { for (let i = 1; i < ps.length - 1; i++) { const a = ps[0], b = ps[i], c = ps[i + 1], giro = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; for (const q of giro ? [a, c, b] : [a, b, c]) { vp.push(q[0], pend(q[0], q[1]) + dy, q[1]); vc.push(t, t, t); } } };
    const tira = (x0, x1, z0, z1) => { poli([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], .004, .5); const h = x1 - x0 > z1 - z0, L = h ? x1 - x0 : z1 - z0, N = Math.round(L / 1.2), d = L / N, j = .007;
      for (let i = 0; i < N; i++) { const a = i * d + j, b = (i + 1) * d - j, t = .9 + azar(i + x0, z0) * .16; poli(h ? [[x0 + a, z0], [x0 + b, z0], [x0 + b, z1], [x0 + a, z1]] : [[x0, z0 + a], [x1, z0 + a], [x1, z0 + b], [x0, z0 + b]], .009, t); } };
    tira(-32.44, -9.94, -.042, 1.46); tira(.162, 29.9, -.042, 1.46); tira(-9.94, -8.44, -47, -.042); tira(-1.34, .162, -46.8, -.042); tira(-23.62, -.03, 7.386, 8.96); tira(6.03, 28.83, 7.386, 8.96);
    const esq = [[.162, -.042], [-1.34, -.042], [-1.34, .25], [-1.25, .68], [-1.09, .99], [-.86, 1.21], [-.55, 1.37], [-.21, 1.45], [.162, 1.46]]; poli(esq, .009, .98); poli(esq.map(([x, z]) => [-9.778 - x, z]), .009, .98);
    const gL = new THREE.BufferGeometry(); gL.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); gL.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3)); gL.computeVertexNormals();
    const mL = new THREE.Mesh(gL, losa); mL.receiveShadow = true; mL.layers.enable(1); S.add(mL);
    const col = new THREE.MeshStandardMaterial({color: '#d8d1c4', roughness: .95}); exteriores.push(col); relieve(col, {grano: .0026, esc: 1.1, mancha: .3});
    caja(.81, 33.6, -.2, 3.95, -27.23, -27.08, col); caja(33.46, 33.61, -.2, 4.15, -27.23, -.49, col); // bardas de los lotes vecinos
  }
  { // montañas: terreno real en anillo, la luz del sol las modela a cada hora
    const A = 540, B = 22, r0 = 185, r1 = 640, pos = [], col = [], ix = [], c1 = new THREE.Color('#5c6a48'), c2 = new THREE.Color('#84785a'), c = new THREE.Color();
    const H = (x, z, r) => { const e = paso(200, 430, r) * (1 - .35 * paso(500, 640, r)), n = fbm(x * .0052 + 3, z * .0052 + 8, 5), cr = 1 - Math.abs(2 * fbm(x * .0085 + 40, z * .0085, 5) - .97); return alto(CX + (x - CX) * r0 / r, CZ + (z - CZ) * r0 / r) * (1 - paso(185, 260, r)) - 3 + e * (n * 46 + cr * cr * 30 - 18); };
    for (let j = 0; j <= B; j++) { const r = r0 + (r1 - r0) * Math.pow(j / B, 1.15); for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; const ii = i % A / A * Math.PI * 2, xx = CX + Math.cos(ii) * r, zz = CZ + Math.sin(ii) * r; pos.push(x, H(xx, zz, r), z); const k = fbm(xx * .03, zz * .03, 3); c.copy(c1).lerp(c2, Math.min(1, Math.max(0, (k - .3) * 2.4))); col.push(c.r, c.g, c.b); } }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i; ix.push(a, a + 1, a + A + 1, a + 1, a + A + 2, a + A + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, envMapIntensity: .75, side: THREE.DoubleSide}); exteriores.push(m);
    m.onBeforeCompile = s => { s.uniforms.uGrano = U.uGrano; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPM;').replace('#include <project_vertex>', '#include <project_vertex>\nvPM=transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPM;uniform sampler2D uGrano;').replace('#include <color_fragment>', '#include <color_fragment>\n{float a=texture2D(uGrano,vPM.xz*.012+vPM.y*.01).r,b=texture2D(uGrano,vPM.xz*.045+vPM.yx*.02).r,t=texture2D(uGrano,mat2(.8,.6,-.6,.8)*vPM.xz*.083+vPM.y*.03).r*.6+texture2D(uGrano,mat2(.3,.95,-.95,.3)*vPM.xz*.19).r*.4;diffuseColor.rgb*=.74+.30*smoothstep(.3,.7,a)+.22*smoothstep(.35,.65,b);diffuseColor.rgb*=.8+.3*smoothstep(.34,.62,t);}'); };
    S.add(new THREE.Mesh(g, m));
  }

  // ---------- árboles: fotografías recortadas que siempre miran a la cámara
  const arboles = [], AT = [1024, 912], REC = [[0, 0, 792, 452, 15], [0, 460, 280, 336, 12], [464, 460, 258, 154, 7.5], [730, 460, 244, 154, 8], [0, 804, 88, 108, 3.4], [96, 804, 178, 100, 4], [282, 804, 154, 92, 3.6]];
  const NA = 150, gA = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), rec = new Float32Array(NA * 4), ton = new Float32Array(NA);
  const mA = new THREE.MeshBasicMaterial({map: tex('arboles.webp', {rep: false}), alphaTest: .42, side: THREE.DoubleSide});
  mA.onBeforeCompile = s => { Object.assign(s.uniforms, {uArb: U.uArb, uCam: U.uCam, uSol: U.uSol});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rec;attribute float ton;varying float vT;varying float vY;uniform vec3 uCam,uSol;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=rec.xy+vec2(uv.x,uv.y)*rec.zw;vY=uv.y;')
      .replace('#include <project_vertex>', `vec3 c=instanceMatrix[3].xyz;float sx=length(instanceMatrix[0].xyz),sy=length(instanceMatrix[1].xyz);
        vec3 de=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);de=normalize(de+vec3(1e-5,0.,0.));float cer=smoothstep(7.,13.,length(uCam-c));
        vec4 mvPosition=viewMatrix*vec4(c+de*transformed.x*sx*cer+vec3(0.,1.,0.)*transformed.y*sy*cer,1.);gl_Position=projectionMatrix*mvPosition;
        vec2 v=normalize(c.xz-uCam.xz);vT=ton*(.78-.34*dot(v,normalize(uSol.xz+1e-4))*(1.-uSol.y*.6));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT,vY;uniform vec3 uArb;').replace('#include <color_fragment>', 'diffuseColor.rgb*=uArb*vT*mix(vec3(.86,.80,.62),vec3(1.30,1.24,1.0),vY);'); };
  const iA = new THREE.InstancedMesh(gA, mA, NA); iA.frustumCulled = false;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.6, 'rgba(0,0,0,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const mS = new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -30, fog: false});
  const iS = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mS, NA); iS.frustumCulled = false; iS.renderOrder = 1;
  { const M = new THREE.Matrix4(), q0 = new THREE.Quaternion(); let n = 0, vueltas = 0;
    while (n < NA && vueltas++ < 6000) {
      const a = rnd() * Math.PI * 2, r = 40 + Math.pow(rnd(), .8) * 135, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r, t = r < 62 ? 4 + Math.floor(rnd() * 3) : [0, 1, 1, 2, 3, 2, 3, 4, 5, 6][Math.floor(rnd() * 10)];
      if (Math.abs(z - 4.4) < (t < 4 ? 12 : 8) || (Math.abs(x + 4.9) < (t < 4 ? 12 : 8) && z < 6)) continue;
      if (fbm(x * .02, z * .02, 3) < .36 + rnd() * .12) continue;
      const vis = Math.atan2(28, -32); let da = Math.abs(a - vis); da = Math.min(da, 2 * Math.PI - da); if (da < .55 && r < 95) continue; // despeja la vista principal
      const f = REC[t], h = f[4] * (.75 + rnd() * .5), w = h * f[2] / f[3], y = alto(x, z) - h * .085;
      rec.set([(f[0] + 1) / AT[0], 1 - (f[1] + f[3] - 1) / AT[1], (f[2] - 2) / AT[0], (f[3] - 2) / AT[1]], n * 4); if (rnd() < .5) { rec[n * 4] += rec[n * 4 + 2]; rec[n * 4 + 2] *= -1; }
      ton[n] = .85 + rnd() * .4; iA.setMatrixAt(n, M.compose(V3(x, y, z), q0, V3(w, h, 1))); arboles.push({x, y: alto(x, z) + .06, z, w, h}); n++;
    }
    iA.count = iS.count = n; gA.setAttribute('rec', new THREE.InstancedBufferAttribute(rec, 4)); gA.setAttribute('ton', new THREE.InstancedBufferAttribute(ton, 1)); S.add(iA, iS); }

  // ---------- pasto en 3D (cerca de la casa) y plantas del nicho
  const verdes = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .72, side: THREE.DoubleSide, envMapIntensity: .8}); exteriores.push(verdes);
  verdes.onBeforeCompile = s => { s.uniforms.uCam = U.uCam;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uCam;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed*=1.-smoothstep(20.,38.,distance(uCam,instanceMatrix[3].xyz));\n#endif')
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalize(normalMatrix*vec3(objectNormal.x*.35,1.,objectNormal.z*.35));');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  let iP = null;
  { const pos = [], nor = [], col = [], ix = []; // un mechón: hojas curvas
    for (let b = 0; b < 8; b++) { const a = rnd() * 6.28, ox = (rnd() - .5) * .16, oz = (rnd() - .5) * .16, h = .07 + rnd() * .075, in_ = .02 + rnd() * .05, w = .0065, dx = Math.cos(a), dz = Math.sin(a), k = pos.length / 3;
      for (const [t, y] of [[1, 0], [.8, .55], [0, 1]]) for (const s of t ? [-1, 1] : [0]) { pos.push(ox + dx * in_ * y * y - dz * w * t * s, h * y, oz + dz * in_ * y * y + dx * w * t * s); nor.push(dx, .6, dz); const q = .30 + .85 * y; col.push(.26 * q, .325 * q, .135 * q); }
      ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix);
    const zonas = [[-24, 36, 9.3, 24, 24], [.95, 33.3, -26.9, -13.9, 14], [20.4, 33.3, -13.5, -.8, 22], [-30, -10.3, -26, -.3, 12]], L = [], q = calidad.pasto;
    for (const [x0, x1, z0, z1, d] of zonas) { const n = Math.round((x1 - x0) * (z1 - z0) * d * q); for (let i = 0; i < n; i++) L.push([x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0)]); }
    iP = new THREE.InstancedMesh(g, verdes, L.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V3(0, 1, 0), c = new THREE.Color();
    L.forEach(([x, z], i) => { const e = .75 + rnd() * .6; iP.setMatrixAt(i, M.compose(V3(x, alto(x, z) - .008, z), Q.setFromAxisAngle(Y, rnd() * 6.28), V3(e, e * (.8 + rnd() * .5), e))); const s = fbm(x * .35, z * .35, 2); c.setRGB(.85 + s * .5, .95 + rnd() * .2, .75 + rnd() * .3); iP.setColorAt(i, c); });
    iP.receiveShadow = true; iP.frustumCulled = false; S.add(iP); }
  const hojas = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .5, side: THREE.DoubleSide}); exteriores.push(hojas);
  // ---------- relieve, rugosidad variable y sombra de contacto para cualquier material estándar
  function relieve(m, {grano: gr = 0, esc = 1.6, mancha = 0, rug = 0, vidrio = false, poche = null, corte = null} = {}) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, {uAO: U.uAO, uRes: U.uRes, uAOk: U.uAOk, uGrano: U.uGrano, uGr: {value: gr * esc}, uEs: {value: esc}, uMa: {value: mancha}, uRu: {value: rug}});
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPM;').replace('#include <project_vertex>', '#include <project_vertex>\nvPM=(modelMatrix*vec4(transformed,1.)).xyz;');
      let f = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vPM;uniform sampler2D uAO,uGrano;uniform vec2 uRes;uniform float uAOk,uGr,uEs,uMa,uRu;
        vec2 cara(){vec3 n=abs(cross(dFdx(vPM),dFdy(vPM)));return n.y>n.x&&n.y>n.z?vPM.xz:n.x>n.z?vPM.zy:vPM.xy;}`);
      f = f.replace('#include <map_fragment>', `#include <map_fragment>\n{vec2 q=cara();float n=texture2D(uGrano,q*.045).r*.65+texture2D(uGrano,q*.31+.4).r*.35;diffuseColor.rgb*=1.+uMa*(n-.5)*2.;}`);
      f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+uRu*(.5-dot(diffuseColor.rgb,vec3(.33)))+uRu*.5*(texture2D(uGrano,cara()*.7).r-.5),.05,1.);`);
      if (gr) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {vec3 an=abs(cross(dFdx(vPM),dFdy(vPM)));vec3 tx,ty;if(an.y>an.x&&an.y>an.z){tx=vec3(1.,0.,0.);ty=vec3(0.,0.,1.);}else if(an.x>an.z){tx=vec3(0.,0.,1.);ty=vec3(0.,1.,0.);}else{tx=vec3(1.,0.,0.);ty=vec3(0.,1.,0.);}
        vec2 q=cara()*uEs;const float e=.0045;
        float h0=texture2D(uGrano,q).r+.4*texture2D(uGrano,q*2.7+.2).r,hx=texture2D(uGrano,q+vec2(e,0.)).r+.4*texture2D(uGrano,(q+vec2(e,0.))*2.7+.2).r,hy=texture2D(uGrano,q+vec2(0.,e)).r+.4*texture2D(uGrano,(q+vec2(0.,e))*2.7+.2).r;
        vec2 dh=vec2(hx-h0,hy-h0)/e*uGr;dh*=clamp(12./length(vViewPosition),.0,1.);
        normal=normalize(normal-(viewMatrix*vec4(tx*dh.x+ty*dh.y,0.)).xyz);}`);
      f = f.replace('#include <aomap_fragment>', `#include <aomap_fragment>
        if(uAOk>0.){float o=mix(1.,texture2D(uAO,gl_FragCoord.xy/uRes).r,uAOk);reflectedLight.indirectDiffuse*=o;reflectedLight.indirectSpecular*=mix(1.,o,.8);reflectedLight.directDiffuse*=mix(1.,o,.25);}`);
      if (corte) { s.uniforms.uCorte = corte; f = f.replace('#include <common>', '#include <common>\nuniform float uCorte;').replace('#include <clipping_planes_fragment>', 'if(vPM.y>uCorte)discard;'); } // corte por nivel sin duplicar materiales
      if (poche) { s.uniforms.uPoche = poche; f = f.replace('#include <common>', '#include <common>\nuniform float uPoche;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(uPoche>.5&&!gl_FrontFacing)gl_FragColor=vec4(.075,.08,.075,gl_FragColor.a);'); } // muro cortado: relleno oscuro, como en planta
      if (vidrio) f = f.replace('#include <opaque_fragment>', `{float c=abs(dot(normal,normalize(vViewPosition)));float fr=.05+.95*pow(1.-c,4.);float br=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));diffuseColor.a=clamp(max(diffuseColor.a,fr*.85)+smoothstep(2.,12.,br)*.5,0.,1.);}\n#include <opaque_fragment>`);
      s.fragmentShader = f;
    };
    m.customProgramCacheKey = () => ['rel', !!gr, !!vidrio, !!poche, !!corte].join();
    return m;
  }

  // ---------- sombra de contacto (AO) en media resolución
  const ao = calidad.ao ? (() => {
    const op = {minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false}, prof = new THREE.WebGLRenderTarget(4, 4, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter});
    prof.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    const a = new THREE.WebGLRenderTarget(4, 4, op), b = new THREE.WebGLRenderTarget(4, 4, op), base = {tD: {value: prof.depthTexture}, iP: {value: cam.projectionMatrixInverse}, P: {value: cam.projectionMatrix}, px: {value: new THREE.Vector2()}, near: {value: cam.near}, far: {value: cam.far}};
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', com = `varying vec2 u;uniform sampler2D tD;uniform mat4 iP,P;uniform vec2 px;uniform float near,far;
      vec3 pv(vec2 q){float d=texture2D(tD,q).r;vec4 p=iP*vec4(vec3(q,d)*2.-1.,1.);return p.xyz/p.w;}float ze(vec2 q){float d=texture2D(tD,q).r;return near*far/(far-d*(far-near));}`;
    const mA = new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: base, vertexShader: vs, fragmentShader: com + `
      void main(){if(texture2D(tD,u).r>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=pv(u);
        vec3 l=p-pv(u-vec2(px.x,0.)),r=pv(u+vec2(px.x,0.))-p,d=p-pv(u-vec2(0.,px.y)),t=pv(u+vec2(0.,px.y))-p;
        vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));
        float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,s=0.,w=0.;
        for(int i=0;i<16;i++){float k=(float(i)+.5)/16.;float R=mix(.12,1.25,k*k);float a=g+float(i)*2.39996;
          vec2 o=vec2(cos(a),sin(a))*R*vec2(P[0][0],P[1][1])*.5/max(.1,-p.z);o=clamp(o,-.18,.18);vec3 v=pv(u+o)-p;float q=dot(v,v);
          float f=max(0.,dot(v,n)-.012-.0012*-p.z)/(sqrt(q)+.02);s+=f*smoothstep(1.9,.5,sqrt(q));w+=1.;}
        gl_FragColor=vec4(vec3(pow(clamp(1.-1.55*s/w,0.,1.),1.5)),1.);}`});
    const mB = new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {...base, tA: {value: null}, dirB: {value: new THREE.Vector2()}}, vertexShader: vs, fragmentShader: com + `uniform sampler2D tA;uniform vec2 dirB;
      void main(){float z=ze(u),s=0.,w=0.;for(int i=-4;i<=4;i++){vec2 q=u+dirB*px*float(i);float k=exp(-float(i*i)/9.)*max(0.,1.-abs(ze(q)-z)/(.05+.012*z));s+=texture2D(tA,q).r*k;w+=k;}gl_FragColor=vec4(vec3(s/max(w,1e-4)),1.);}`});
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mA), sc = new THREE.Scene(), oc = new THREE.Camera(); q.frustumCulled = false; sc.add(q);
    const solo = new THREE.MeshBasicMaterial({side: THREE.DoubleSide}); solo.colorWrite = false;
    return {calienta(en) { for (const m of [mA, mB]) { q.material = m; en(a, sc, oc); } },
      talla(w, h) { const x = Math.max(2, w >> 1), y = Math.max(2, h >> 1); prof.setSize(x, y); a.setSize(x, y); b.setSize(x, y); base.px.value.set(1 / x, 1 / y); U.uRes.value.set(w, h); },
      planos: [], dibuja() { const m = cam.layers.mask, bg = S.background, au = R.shadowMap.needsUpdate, fo = S.fog, cp = R.clippingPlanes; cam.layers.set(1); S.overrideMaterial = solo; S.fog = null; R.shadowMap.needsUpdate = false; R.clippingPlanes = this.planos;
        R.setRenderTarget(prof); R.clear(); R.render(S, cam); S.overrideMaterial = null; S.fog = fo; cam.layers.mask = m; R.clippingPlanes = cp;
        q.material = mA; R.setRenderTarget(a); R.render(sc, oc); q.material = mB; mB.uniforms.tA.value = a.texture; mB.uniforms.dirB.value.set(1, 0); R.setRenderTarget(b); R.render(sc, oc);
        mB.uniforms.tA.value = b.texture; mB.uniforms.dirB.value.set(0, 1); R.setRenderTarget(a); R.render(sc, oc); R.setRenderTarget(null); R.shadowMap.needsUpdate = au; U.uAO.value = a.texture; U.uAOk.value = 1; }};
  })() : null;

  // ---------- luz interior: se fotografía el cuarto en 360° y esa luz rebota en sus muebles
  const cubo = new THREE.WebGLCubeRenderTarget(calidad.sonda, {type: THREE.HalfFloatType}), cc = new THREE.CubeCamera(.05, 900, cubo); let intRT = null;
  const buf = new Uint16Array(calidad.sonda * calidad.sonda * 4);
  function sonda(p) {
    const k = U.uAOk.value; U.uAOk.value = 0; domo.material.uniforms.uGris.value = .9; cc.position.copy(p); // la luz que entra se neutraliza, como el balance de blancos de una cámara
    let e = envRT.texture, inten = .5, prev = null, L = 0, n = 0;
    for (let i = 0; i < 3; i++) { S.environment = e; S.environmentIntensity = inten; cc.update(R, S); const t = pm.fromCubemap(cubo.texture); prev && prev.dispose(); prev = t; e = t.texture; inten = 1; }
    for (let f = 0; f < 6; f++) { R.readRenderTargetPixels(cubo, 0, 0, calidad.sonda, calidad.sonda, buf, f); for (let i = 0; i < buf.length; i += 112) { const j = i - i % 4, l = .3 * THREE.DataUtils.fromHalfFloat(buf[j]) + .6 * THREE.DataUtils.fromHalfFloat(buf[j + 1]) + .1 * THREE.DataUtils.fromHalfFloat(buf[j + 2]); L += Math.log(Math.max(1e-3, Math.min(l, 3))); n++; } }
    intRT && intRT.dispose(); intRT = prev; U.uAOk.value = k; domo.material.uniforms.uGris.value = 0; return Math.exp(L / n);
  }

  // compila todos los materiales antes de mostrar la maqueta, para que nada se congele al primer giro o al entrar
  const paralelo = !!R.getContext().getExtension('KHR_parallel_shader_compile');
  async function calienta(dentro) {
    const t = [], en = (d, s, c) => { const o = R.getRenderTarget(); R.setRenderTarget(d); t.push(R.compileAsync(s, c)); R.setRenderTarget(o); };
    // material por material, con un respiro entre cada uno, para que la página siga respondiendo
    const ya = new Set(), L = []; S.traverse(o => { if (!o.material) return; const k = o.material.uuid + !!o.isInstancedMesh + !!(o.geometry && o.geometry.attributes.color); if (!ya.has(k)) { ya.add(k); L.push(o); } });
    const hasta = performance.now() + 15000;
    for (const o of L) { const d = R.getRenderTarget(); R.setRenderTarget(dentro ? cubo : null); const q = R.compileAsync(o, cam, S); R.setRenderTarget(d); t.push(q); if (paralelo && !dentro) await new Promise(k => setTimeout(k, 0)); else await q; if (performance.now() > hasta) break; }
    if (!dentro && ao) ao.calienta(en);
    await Promise.race([Promise.all(t), new Promise(k => setTimeout(k, 15000))]);
  }
  // sube las texturas de dos en dos, dejando respirar a la página
  async function sube(g) {
    const T = new Set(); g.traverse(o => { if (o.isMesh) for (const k of ['map', 'bumpMap']) o.material[k] && T.add(o.material[k]); }); let n = 0;
    for (const x of T) { R.initTexture(x); if (++n % 2 === 0) await new Promise(k => setTimeout(k, 0)); }
  }

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V3(0, 1, 0);
  return {
    calienta, sube,
    U, ao, relieve, sonda, exteriores, pasto: iP, alto,
    listo(f) { avisa = f; },
    // hora: colores del cielo, bruma, luz de árboles y sus sombras
    hora(d, alt) {
      const k = paso(.02, .62, alt); U.uSol.value.copy(d); U.uDia.value = k; U.uLuz.value.set('#ff9d55').lerp(new THREE.Color('#fff1dc'), paso(.05, .5, alt));
      S.fog.color.setRGB(mez(.72, .60, k), mez(.58, .72, k), mez(.52, .86, k)); U.uArb.value.setRGB(mez(1.05, 1.5, k), mez(.78, 1.5, k), mez(.55, 1.38, k));
      const c = Math.min(3.2, 1 / Math.max(.12, Math.tan(Math.max(.05, alt)))), g = Math.atan2(d.x, d.z);
      arboles.forEach((a, i) => { const l = a.w * .8 + a.h * c * .8, o = a.h * c * .42, h = Math.hypot(d.x, d.z) || 1; iS.setMatrixAt(i, M.compose(V3(a.x - d.x / h * o, a.y, a.z - d.z / h * o), Q.setFromAxisAngle(Y, g), V3(a.w * .92, 1, l))); }); iS.instanceMatrix.needsUpdate = true; mS.opacity = mez(.55, .9, k);
    },
    // reflejos y luz ambiente a partir del cielo
    refleja() { const n = pm.fromScene(Senv, 0, .1, 10); envRT && envRT.dispose(); envRT = n; for (const m of exteriores) m.envMap = n.texture; },
    fuera(k = 1) { S.environment = envRT.texture; S.environmentIntensity = k; }, dentro(k = 1) { S.environment = intRT.texture; S.environmentIntensity = k; }
  };
}
