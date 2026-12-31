// Visor 3D de Raíces: modelo amueblado, recorrido solar y recorrido interior.
// Ejes del modelo: +x hacia la cochera, +z hacia la calle, +y arriba. La fachada mira al azimut 102°.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const LAT = 16.93 * Math.PI / 180, GIRO = 12 * Math.PI / 180;
const DECL = {jun: 23.44, equ: 0, dic: -23.44};
const CENTRO = new THREE.Vector3(9.9, 0, -8.2), RADIO = 15.5;
const smooth = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

export function sol(h, f) {
  const D = DECL[f] * Math.PI / 180, H = (h - 12) * Math.PI / 12;
  const sa = Math.sin(LAT) * Math.sin(D) + Math.cos(LAT) * Math.cos(D) * Math.cos(H);
  const alt = Math.asin(sa);
  const az = Math.atan2(-Math.cos(D) * Math.sin(H), Math.sin(D) * Math.cos(LAT) - Math.cos(D) * Math.sin(LAT) * Math.cos(H));
  return {alt, az: (az + 2 * Math.PI) % (2 * Math.PI)};
}
export const orto = f => 12 - Math.acos(-Math.tan(LAT) * Math.tan(DECL[f] * Math.PI / 180)) * 12 / Math.PI;
const dir = (az, alt) => new THREE.Vector3(Math.cos(alt) * Math.cos(az - GIRO), Math.sin(alt), Math.cos(alt) * Math.sin(az - GIRO));

function rotulo(txt, {px = 44, color = '#121412', fondo = null, peso = 600} = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `${peso} ${px}px "Work Sans", Arial, sans-serif`;
  const w = Math.ceil(g.measureText(txt).width) + 28; c.width = w; c.height = px + 24;
  g.font = `${peso} ${px}px "Work Sans", Arial, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center';
  if (fondo) { g.fillStyle = fondo; g.beginPath(); g.roundRect(0, 0, w, c.height, c.height / 2); g.fill(); }
  g.fillStyle = color; g.fillText(txt, w / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, depthTest: false, transparent: true}));
  s.scale.set(w / c.height, 1, 1); s.renderOrder = 10; s.userData.k = 1;
  return s;
}

export function crea(lienzo, {alCargar = () => {}, alProgreso = () => {}, alCambiar = () => {}} = {}) {
  const R = new THREE.WebGLRenderer({canvas: lienzo, antialias: true, powerPreference: 'high-performance'});
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.05;
  const S = new THREE.Scene(); S.background = new THREE.Color('#e9e6e1');
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 400); cam.position.set(41, 31, 30);
  const orb = new OrbitControls(cam, lienzo);
  orb.target.set(CENTRO.x, 1.2, CENTRO.z); orb.enableDamping = true; orb.dampingFactor = .09;
  orb.minDistance = 7; orb.maxDistance = 75; orb.maxPolarAngle = Math.PI * .495; orb.zoomSpeed = .7;
  orb.update();

  const hemi = new THREE.HemisphereLight('#ffffff', '#e2d6c8', 1.1); S.add(hemi);
  const amb = new THREE.AmbientLight('#fff4e6', .55); S.add(amb);
  const luz = new THREE.DirectionalLight('#fff', 3); luz.castShadow = true;
  luz.shadow.mapSize.set(2048, 2048); luz.shadow.bias = -.0004; luz.shadow.normalBias = .035;
  Object.assign(luz.shadow.camera, {left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 110});
  luz.target.position.copy(CENTRO); S.add(luz, luz.target);

  const suelo = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({color: '#d6d1ca', roughness: 1}));
  suelo.rotation.x = -Math.PI / 2; suelo.position.set(CENTRO.x, -.47, CENTRO.z); suelo.receiveShadow = true; S.add(suelo);

  // ---- recorrido solar plantado sobre el modelo
  const solar = new THREE.Group(); S.add(solar);
  const P = (az, alt, r = RADIO) => dir(az, alt).multiplyScalar(r).add(CENTRO);
  const arcos = {}, tinta = '#121412', amarillo = '#ffc21a';
  for (const f of ['jun', 'equ', 'dic']) {
    const a = orto(f), pts = [];
    for (let i = 0; i <= 72; i++) { const s = sol(a + (24 - 2 * a) * i / 72, f); pts.push(P(s.az, Math.max(0, s.alt))); }
    const curva = new THREE.CatmullRomCurve3(pts);
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 96, .09, 6), new THREE.MeshBasicMaterial({color: amarillo}));
    const fino = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color: '#8D9188', transparent: true, opacity: .8}));
    const horas = new THREE.Group();
    for (let h = Math.ceil(a + .3); h <= 24 - a - .3; h++) {
      const s = sol(h, f), p = P(s.az, s.alt);
      const m = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshBasicMaterial({color: tinta})); m.position.copy(p); horas.add(m);
      if (h % 2 === 0) { const t = rotulo(h + ' h', {px: 40}); t.position.copy(P(s.az, s.alt, RADIO + 1.5)); t.userData.k = .95; horas.add(t); }
    }
    arcos[f] = {tubo, fino, horas}; solar.add(tubo, fino, horas);
  }
  const aro = new THREE.Mesh(new THREE.RingGeometry(RADIO - .05, RADIO + .05, 128), new THREE.MeshBasicMaterial({color: tinta, side: THREE.DoubleSide, transparent: true, opacity: .55}));
  aro.rotation.x = -Math.PI / 2; aro.position.set(CENTRO.x, -.42, CENTRO.z); solar.add(aro);
  for (const [t, az] of [['N', 0], ['E', 90], ['S', 180], ['O', 270]]) {
    const s = rotulo(t, {px: 56, color: t === 'N' ? '#fff' : tinta, fondo: t === 'N' ? tinta : '#ffffffd0'});
    s.position.copy(P(az * Math.PI / 180, 0, RADIO + 1.7)); s.position.y = .5; s.userData.k = 1.5; solar.add(s);
  }
  const astro = new THREE.Mesh(new THREE.SphereGeometry(.75, 24, 16), new THREE.MeshBasicMaterial({color: amarillo})); solar.add(astro);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), new THREE.MeshBasicMaterial({color: amarillo, transparent: true, opacity: .28, depthWrite: false})); astro.add(halo);
  const rayoG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const rayo = new THREE.Line(rayoG, new THREE.LineDashedMaterial({color: '#c08a00', dashSize: .5, gapSize: .35})); solar.add(rayo);
  const sombraSuelo = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({color: tinta, transparent: true, opacity: .5})); solar.add(sombraSuelo);

  // ---- estado
  const E = {hora: 10.5, fecha: 'equ', techo: 'puesto', modo: 'orbita', listo: false};
  const capas = {};
  let sucio = true, sombra = true;
  const pide = () => { sucio = true; };
  const fantasma = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false});
  const orig = new Map();
  let despiece = 0, despMeta = 0;

  function ponSol() {
    const s = sol(E.hora, E.fecha), d = dir(s.az, s.alt), k = smooth(s.alt, 0, .5);
    luz.position.copy(CENTRO).addScaledVector(d, 60);
    luz.color.set('#ffb06a').lerp(new THREE.Color('#fff7ec'), k); luz.intensity = .6 + 2.9 * k;
    hemi.intensity = .75 + .55 * k;
    S.background.set('#cfc3b8').lerp(new THREE.Color('#ece9e4'), k);
    astro.position.copy(P(s.az, s.alt));
    rayoG.setFromPoints([astro.position.clone(), new THREE.Vector3(CENTRO.x, 1.2, CENTRO.z)]); rayo.computeLineDistances();
    sombraSuelo.geometry.setFromPoints([P(s.az, 0), new THREE.Vector3(CENTRO.x, -.4, CENTRO.z)]);
    for (const f in arcos) { const a = arcos[f], v = f === E.fecha; a.tubo.visible = v; a.horas.visible = v; a.fino.visible = !v; }
    sombra = true; pide();
    alCambiar({...E, alt: s.alt * 180 / Math.PI, az: s.az * 180 / Math.PI});
  }
  function ponTecho() {
    const oculto = E.techo === 'oculto';
    for (const n of ['techo', 'domos']) capas[n]?.traverse(o => {
      if (!o.isMesh) return;
      if (!orig.has(o)) orig.set(o, o.material);
      o.material = oculto ? fantasma : orig.get(o);
    });
    despMeta = E.techo === 'despiece' ? 1 : 0; sombra = true; pide();
  }

  // ---- cámara: órbita, planta y recorrido a pie
  const VISTAS = {
    exterior: {pos: [41, 31, 30], mira: [CENTRO.x, 1.2, CENTRO.z]},
    planta: {pos: [CENTRO.x, 58, CENTRO.z + .2], mira: [CENTRO.x, 0, CENTRO.z - .6]},
    fachada: {pos: [9.5, 2.4, 20], mira: [9.5, 1.9, 0]},
    patio: {pos: [25, 17, -36], mira: [9, 1.2, -9]}
  };
  let anim = null, yaw = 0, pitch = 0;
  const pie = new THREE.Vector3();
  function vuela(pos, mira, {fov = cam.fov, dur = 1.1, fin} = {}) {
    const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov;
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...pos), new THREE.Vector3(...mira), new THREE.Vector3(0, 1, 0));
    const q1 = new THREE.Quaternion().setFromRotationMatrix(m);
    anim = {t: 0, dur, p0, p1: new THREE.Vector3(...pos), q0, q1, f0, f1: fov, mira: new THREE.Vector3(...mira), fin};
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) anim.dur = .01;
    pide();
  }
  function modo(m, v) {
    E.modo = m; orb.enabled = false;
    solar.visible = m !== 'pie';
    lienzo.style.cursor = m === 'pie' ? 'crosshair' : 'grab';
    if (m === 'pie') {
      vuela(v.pos, v.mira, {fov: 68, fin: () => { pie.copy(cam.position); const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); yaw = e.y; pitch = e.x; }});
    } else {
      const d = VISTAS[v] || VISTAS.exterior, k = Math.max(1, 1.5 / cam.aspect);
      const pos = d.pos.map((p, i) => d.mira[i] + (p - d.mira[i]) * k);
      vuela(pos, d.mira, {fov: 32, fin: () => { orb.target.set(...d.mira); orb.enabled = true; orb.update(); }});
    }
  }
  const teclas = new Set(); let pad = {av: 0, gi: 0}, deriva = 0;
  const TEC = {KeyW: 'av', ArrowUp: 'av', KeyS: 're', ArrowDown: 're', KeyA: 'iz', KeyD: 'de', ArrowLeft: 'gi', ArrowRight: 'gd'};
  lienzo.tabIndex = 0;
  lienzo.addEventListener('keydown', e => { if (E.modo === 'pie' && TEC[e.code]) { teclas.add(TEC[e.code]); e.preventDefault(); pide(); } });
  lienzo.addEventListener('keyup', e => teclas.delete(TEC[e.code]));
  lienzo.addEventListener('blur', () => teclas.clear());
  let arr = null, movido = 0;
  lienzo.addEventListener('pointerdown', e => { if (E.modo !== 'pie' || anim) return; arr = {x: e.clientX, y: e.clientY}; movido = 0; lienzo.setPointerCapture(e.pointerId); });
  lienzo.addEventListener('pointermove', e => {
    if (!arr) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; arr = {x: e.clientX, y: e.clientY}; movido += Math.abs(dx) + Math.abs(dy);
    yaw += dx * .0042; pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * .0042)); pide();
  });
  const rc = new THREE.Raycaster();
  lienzo.addEventListener('pointerup', e => {
    if (!arr) return; arr = null;
    if (movido > 6 || !capas.casa) return;
    const b = lienzo.getBoundingClientRect();
    rc.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1), cam);
    const h = rc.intersectObjects([capas.casa, capas.sitio], true)[0];
    if (h && h.point.y < .35 && h.distance < 14) {
      const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
      if (Math.abs(n.y) > .7) { const a = pie.clone(), z = new THREE.Vector3(h.point.x, 1.6, h.point.z); anim = {t: 0, dur: Math.min(1.4, .35 + h.distance * .09), camina: [a, z]}; pide(); }
    }
  });
  orb.addEventListener('change', pide);

  // ---- carga
  const car = new GLTFLoader(); car.setMeshoptDecoder(MeshoptDecoder);
  function monta(g) {
    for (const c of [...g.scene.children]) capas[c.name] = c;
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material; o.receiveShadow = true; o.castShadow = true;
      if (m.transparent || m.opacity < .98) { m.transparent = true; m.depthWrite = false; o.castShadow = false; o.renderOrder = 2; m.opacity = Math.min(m.opacity, .42); }
      if (m.map) m.map.anisotropy = 4;
    });
    S.add(g.scene); E.listo = true; ponTecho(); ponSol(); alCargar();
  }
  // El modelo es un .glb comprimido (meshopt); se descarga una sola vez y muestra su avance.
  async function carga(url, peso) {
    try {
      const r = await fetch(url); if (!r.ok) throw new Error(r.status);
      const lee = r.body.getReader(), trozos = []; let tot = 0;
      for (;;) { const {done, value} = await lee.read(); if (done) break; trozos.push(value); tot += value.length; alProgreso(Math.min(.95, .95 * tot / peso)); }
      const todo = new Uint8Array(tot); let o = 0; for (const u of trozos) { todo.set(u, o); o += u.length; }
      await MeshoptDecoder.ready;
      monta(await new Promise((ok, mal) => car.parse(todo.buffer, '', ok, mal)));
    } catch (e) { console.error(e); alCargar(e); }
  }

  // ---- ciclo
  const reloj = new THREE.Clock(); let vivo = true;
  new IntersectionObserver(es => { vivo = es[0].isIntersecting; if (vivo) pide(); }).observe(lienzo);
  let primera = true;
  function talla() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return;
    if (primera) { primera = false; const k = Math.max(1, 1.5 / (w / h)); cam.position.sub(orb.target).multiplyScalar(k).add(orb.target); orb.maxDistance = 75 * k; }
    if (lienzo.width !== Math.round(w * R.getPixelRatio()) || lienzo.height !== Math.round(h * R.getPixelRatio())) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); pide(); }
  }
  new ResizeObserver(talla).observe(lienzo);
  const tmp = new THREE.Vector3();
  function cuadro() {
    requestAnimationFrame(cuadro);
    const dt = Math.min(.05, reloj.getDelta()); if (!vivo) return;
    talla();
    if (anim) {
      anim.t = Math.min(1, anim.t + dt / anim.dur); const k = smooth(anim.t, 0, 1);
      if (anim.camina) { pie.lerpVectors(anim.camina[0], anim.camina[1], k); }
      else { cam.position.lerpVectors(anim.p0, anim.p1, k); cam.quaternion.slerpQuaternions(anim.q0, anim.q1, k); cam.fov = anim.f0 + (anim.f1 - anim.f0) * k; cam.updateProjectionMatrix(); }
      if (anim.t >= 1) { const f = anim.fin; anim = null; f && f(); }
      sucio = true;
    }
    if (E.modo === 'pie' && !(anim && !anim.camina)) {
      const av = (teclas.has('av') ? 1 : 0) - (teclas.has('re') ? 1 : 0) + pad.av, la = (teclas.has('de') ? 1 : 0) - (teclas.has('iz') ? 1 : 0);
      const gi = (teclas.has('gi') ? 1 : 0) - (teclas.has('gd') ? 1 : 0) + pad.gi;
      if (av || la || gi || deriva) {
        yaw += (gi * 1.25 + deriva) * dt;
        pie.x += (-Math.sin(yaw) * av + Math.cos(yaw) * la) * 2.3 * dt; pie.z += (-Math.cos(yaw) * av - Math.sin(yaw) * la) * 2.3 * dt;
        pie.x = Math.max(-3, Math.min(23, pie.x)); pie.z = Math.max(-21, Math.min(9, pie.z)); sucio = true;
      }
      cam.position.copy(pie); cam.rotation.set(pitch, yaw, 0, 'YXZ');
    } else if (orb.enabled && orb.update(dt)) sucio = true;
    if (Math.abs(despiece - despMeta) > .001) {
      despiece += Math.sign(despMeta - despiece) * Math.min(Math.abs(despMeta - despiece), dt * 1.4);
      const k = smooth(despiece, 0, 1); if (capas.techo) capas.techo.position.y = k * 5.2; if (capas.domos) capas.domos.position.y = k * 8.4;
      sombra = true; sucio = true;
    }
    if (!sucio) return; sucio = false;
    // rótulos a tamaño constante en pantalla
    const esc = Math.tan(cam.fov * Math.PI / 360) * 2;
    solar.traverse(o => { if (o.isSprite) { const d = tmp.copy(o.position).applyMatrix4(o.parent.matrixWorld).distanceTo(cam.position), a = o.material.map.image.width / o.material.map.image.height, s = d * esc * .036 * o.userData.k; o.scale.set(s * a, s, 1); } });
    if (sombra) { R.shadowMap.needsUpdate = true; sombra = false; }
    R.render(S, cam);
  }
  cuadro();

  return {
    carga, estado: E, sol, orto,
    hora(h) { E.hora = h; ponSol(); },
    fecha(f) { E.fecha = f; ponSol(); },
    techo(t) { E.techo = t; ponTecho(); },
    vista(v) { modo('orbita', v); },
    entra(pos, mira) { modo('pie', {pos, mira}); },
    pad(p) { pad = {...pad, ...p}; pide(); },
    gira(vel) { deriva = vel; orb.autoRotate = !!vel; orb.autoRotateSpeed = vel * 14; pide(); },
    camara: cam, escena: S, pide, capas
  };
}
