// Visor 3D de Raíces: modelo amueblado, recorrido solar y recorrido interior.
// Ejes del modelo: +x hacia la cochera, +z hacia la calle, +y arriba. La fachada mira al azimut 102°.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {entorno} from './entorno.js?v=6';
import {sol, orto, GIRO} from './sol.js?v=1';

const CENTRO = new THREE.Vector3(9.9, 0, -8.2), RADIO = 15.5;
const smooth = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

const dir = (az, alt) => new THREE.Vector3(Math.cos(alt) * Math.cos(az - GIRO), Math.sin(alt), Math.cos(alt) * Math.sin(az - GIRO));

function rotulo(txt, {px = 44, color = '#121412', fondo = null, peso = 600} = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `${peso} ${px}px "Work Sans", Arial, sans-serif`;
  const w = Math.ceil(g.measureText(txt).width) + 28; c.width = w; c.height = px + 24;
  g.font = `${peso} ${px}px "Work Sans", Arial, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center';
  if (fondo) { g.fillStyle = fondo; g.beginPath(); g.roundRect(0, 0, w, c.height, c.height / 2); g.fill(); }
  g.fillStyle = color; g.fillText(txt, w / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, depthTest: false, transparent: true, toneMapped: false, fog: false}));
  s.scale.set(w / c.height, 1, 1); s.renderOrder = 10; s.userData.k = 1;
  return s;
}

// Relieve (m), rugosidad y metal por número de material del modelo
const PIEL = {};
const pon = (ids, p) => ids.forEach(i => { PIEL[i] = p; });
pon([128], {rug: .5, rel: .006, var: .35});                        // travertino
pon([129, 94, 87], {rug: .12, rel: 0, var: .1});                   // piedra veteada
pon([130], {rug: .3, rel: .004, var: .3});                         // piso interior
pon([131, 8, 9], {rug: .74, rel: .012, var: .3, mancha: .22});     // concreto y banqueta
pon([132], {rug: .82, rel: .01, var: .2, mancha: .16});            // cantera de fachada
pon([133], {rug: .42, rel: .008, var: .3});                        // duela de nogal
pon([6], {rug: .8, rel: .05, var: .3, mancha: .2});                // adoquín
pon([7, 15, 22, 41, 42, 55, 57, 58, 59, 65, 72, 80, 85, 88, 93, 100], {rug: .42, rel: .003, var: .25}); // maderas
pon([14, 16, 18, 19, 48, 51, 53, 54, 67, 91, 92, 97, 108], {rug: .96, rel: .006, var: 0});      // telas
pon([24, 98, 102, 32], {rug: .28, rel: 0, var: 0, metal: .85});    // cromo y acero
pon([4], {rug: .36, metal: .55});            // portón y cortina
pon([17, 21, 29, 33, 34, 35, 37, 101, 106], {rug: .4, metal: .25});
pon([26, 25, 43], {rug: .3, metal: .6});
pon([28, 36, 73, 89, 90, 103], {rug: .22});                        // porcelana
pon([0], {rug: .85, grano: .0016, esc: 1.3, mancha: .16});           // molduras
pon([123], {rug: .93, grano: .0011, esc: 1.1, mancha: .1, color: '#dedcd9'});         // aplanado
pon([13, 12], {rug: .93, grano: .0026, esc: 1.1, mancha: .3});     // bardas vecinas
pon([124], {rug: .9, grano: .004, esc: 2.2, mancha: .3});
pon([10], {rug: .9, grano: .003, esc: 3, mancha: .28, color: '#57534e'}); // calle
pon([2, 20, 107, 113, 114], {rug: .04, vidrio: true});

export function crea(lienzo, {alCargar = () => {}, alProgreso = () => {}, alCambiar = () => {}} = {}) {
  const R = new THREE.WebGLRenderer({canvas: lienzo, antialias: true, powerPreference: 'high-performance'});
  // Calidad según el equipo; se ajusta sola si va lento. ?calidad=alta o baja la fija.
  const TACTIL = matchMedia('(pointer:coarse)').matches, fija = new URLSearchParams(location.search).get('calidad');
  const CAL = fija === 'baja' ? {ao: false, pasto: .2, sonda: 128, mapa: 2048, px: 1} : TACTIL && fija !== 'alta' ? {ao: true, pasto: .22, sonda: 128, mapa: 2048, px: 1.75} : {ao: true, pasto: .6, sonda: 256, mapa: 4096, px: 2};
  CAL.mapa = Math.min(CAL.mapa, R.capabilities.maxTextureSize);
  R.setPixelRatio(Math.min(devicePixelRatio || 1, CAL.px));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .7;
  const S = new THREE.Scene(); 
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 1100); cam.position.set(39, 14.5, 32); cam.layers.enable(2);
  const orb = new OrbitControls(cam, lienzo);
  orb.target.set(CENTRO.x, 3.6, CENTRO.z); orb.enableDamping = true; orb.dampingFactor = .09;
  orb.minDistance = 7; orb.maxDistance = 75; orb.maxPolarAngle = Math.PI * .492; orb.zoomSpeed = .7;
  orb.update();

  const ent = entorno({R, S, cam, calidad: CAL});
  const luz = new THREE.DirectionalLight('#fff', 3); luz.castShadow = true;
  luz.shadow.mapSize.set(CAL.mapa, CAL.mapa); luz.shadow.bias = -.0003; luz.shadow.normalBias = .02; luz.shadow.radius = CAL.mapa > 3000 ? 1.3 : 1;
  Object.assign(luz.shadow.camera, {left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 120});
  luz.target.position.copy(CENTRO); S.add(luz, luz.target);

  // ---- recorrido solar plantado sobre el modelo
  const solar = new THREE.Group(); S.add(solar);
  const P = (az, alt, r = RADIO) => dir(az, alt).multiplyScalar(r).add(CENTRO);
  const arcos = {}, tinta = '#121412', amarillo = '#ffc21a';
  for (const f of ['jun', 'equ', 'dic']) {
    const a = orto(f), pts = [];
    for (let i = 0; i <= 72; i++) { const s = sol(a + (24 - 2 * a) * i / 72, f); pts.push(P(s.az, Math.max(0, s.alt))); }
    const curva = new THREE.CatmullRomCurve3(pts);
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 96, .09, 6), new THREE.MeshBasicMaterial({color: amarillo, toneMapped: false, fog: false}));
    const fino = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color: '#ffffff', transparent: true, opacity: .55, toneMapped: false, fog: false}));
    const horas = new THREE.Group();
    for (let h = Math.ceil(a + .3); h <= 24 - a - .3; h++) {
      const s = sol(h, f), p = P(s.az, s.alt);
      const m = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshBasicMaterial({color: tinta, toneMapped: false, fog: false})); m.position.copy(p); horas.add(m);
      if (h % 2 === 0) { const t = rotulo(h + ' h', {px: 36, fondo: '#ffffffd9'}); t.position.copy(P(s.az, s.alt, RADIO + 1.5)); t.userData.k = 1.05; horas.add(t); }
    }
    arcos[f] = {tubo, fino, horas}; solar.add(tubo, fino, horas);
  }
  const aro = new THREE.Mesh(new THREE.RingGeometry(RADIO - .05, RADIO + .05, 128), new THREE.MeshBasicMaterial({color: '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: .5, toneMapped: false, fog: false, depthTest: true}));
  aro.rotation.x = -Math.PI / 2; aro.position.set(CENTRO.x, .03, CENTRO.z); solar.add(aro);
  for (const [t, az] of [['N', 0], ['E', 90], ['S', 180], ['O', 270]]) {
    const s = rotulo(t, {px: 56, color: t === 'N' ? '#fff' : tinta, fondo: t === 'N' ? tinta : '#ffffffd0'});
    s.position.copy(P(az * Math.PI / 180, 0, RADIO + 1.7)); s.position.y = .5; s.userData.k = 1.5; solar.add(s);
  }
  const astro = new THREE.Mesh(new THREE.SphereGeometry(.75, 24, 16), new THREE.MeshBasicMaterial({color: '#ffd34d', toneMapped: false, fog: false})); solar.add(astro);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), new THREE.MeshBasicMaterial({color: amarillo, transparent: true, opacity: .34, depthWrite: false, toneMapped: false, fog: false})); astro.add(halo);
  const rayoG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const rayo = new THREE.Line(rayoG, new THREE.LineDashedMaterial({color: '#ffc21a', dashSize: .5, gapSize: .35, toneMapped: false, fog: false})); solar.add(rayo);
  const sombraSuelo = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({color: '#ffffff', transparent: true, opacity: .5, toneMapped: false, fog: false})); solar.add(sombraSuelo);
  solar.traverse(o => o.layers.set(2)); // se dibuja, pero no entra en reflejos ni sombras de contacto

  // ---- estado
  const E = {hora: 10.5, fecha: 'equ', techo: 'puesto', modo: 'orbita', listo: false};
  const capas = {};
  let sucio = true, sombra = true;
  const pide = () => { sucio = true; };
  const fantasma = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false});
  const orig = new Map();
  let despiece = 0, despMeta = 0;

  // Los reflejos del cielo y la luz interior se rehacen cuando el sol se movió lo suficiente
  const ultimo = new THREE.Vector3(), ultSonda = new THREE.Vector3(1e3, 0, 0), dirInt = new THREE.Vector3(); let expo = .7, expoMeta = .7, tCielo = 0, tSonda = 0, faroles = [];
  function luzAmbiente(ya) {
    const d = ent.U.uSol.value, n = performance.now();
    if (d.angleTo(ultimo) > .002 && (ya || (d.angleTo(ultimo) > .035 && n - tCielo > 110) || n - tCielo > 450)) { ultimo.copy(d); ent.refleja(); tCielo = n; if (cruce !== 'dentro') ent.fuera(realceFuera()); return true; }
    return false;
  }
  const fijo = new THREE.Vector3(1e3, 0, 0); let cruce = null, expoCuarto = 1; // null: fuera · entra · dentro · sale
  function luzCuarto(p, ya, espera) {
    if (!E.listo) return; const n = performance.now(), d = ent.U.uSol.value;
    if (!ya && !(n - tSonda > (TACTIL ? 700 : 260) && (d.angleTo(dirInt) > .02 || p.distanceTo(ultSonda) > 1.6))) return;
    luzAmbiente(true); if (sombra) { R.shadowMap.needsUpdate = true; sombra = false; }
    const l = ent.sonda(p); dirInt.copy(d); ultSonda.copy(p); tSonda = n; expoCuarto = Math.max(.55, Math.min(1.55, .108 / l)); E.realce = 3.5 * Math.max(1, Math.min(5, Math.pow(.05 / l, .85))); E.luzCuarto = l; if (espera) ent.fuera(realceFuera()); else { ent.dentro(E.realce); expoMeta = expoCuarto; } sucio = true;
  }
  const realceFuera = () => ({puesto: 1, despiece: 1.5, oculto: 2.3})[E.techo]; // sin techo, los cuartos se aclaran para leer la planta
  const expoFuera = () => .62 + .5 * Math.pow(1 - ent.U.uDia.value, 1.6);

  function ponSol() {
    const s = sol(E.hora, E.fecha), d = dir(s.az, s.alt), k = smooth(s.alt, .02, .5);
    luz.position.copy(CENTRO).addScaledVector(d, 60);
    luz.color.set('#ff9a50').lerp(new THREE.Color('#fff5e8'), k); luz.intensity = 2.1 + 3.9 * k;
    ent.hora(d, s.alt); if (cruce === null) expoMeta = expoFuera();
    const noche = 1 - smooth(s.alt, .06, .3); faroles.forEach(f => f(noche));
    astro.position.copy(P(s.az, s.alt));
    rayoG.setFromPoints([astro.position.clone(), new THREE.Vector3(CENTRO.x, 1.2, CENTRO.z)]); rayo.computeLineDistances();
    sombraSuelo.geometry.setFromPoints([P(s.az, 0).setY(.05), new THREE.Vector3(CENTRO.x, .05, CENTRO.z)]);
    for (const f in arcos) { const a = arcos[f], v = f === E.fecha; a.tubo.visible = v; a.horas.visible = v; a.fino.visible = !v; }
    sombra = true; pide();
    alCambiar({...E, alt: s.alt * 180 / Math.PI, az: s.az * 180 / Math.PI});
  }
  function ponTecho() {
    const oculto = E.techo === 'oculto';
    for (const n of ['techo', 'domos']) capas[n]?.traverse(o => {
      if (!o.isMesh) return;
      if (!orig.has(o)) orig.set(o, o.material);
      o.material = oculto ? fantasma : orig.get(o); if (oculto || o.userData.vidrio) o.layers.disable(1); else o.layers.enable(1);
    });
    if (cruce === null) S.environmentIntensity = realceFuera();
    despMeta = E.techo === 'despiece' ? 1 : 0; sombra = true; pide();
  }

  // ---- cámara: órbita, planta y recorrido a pie
  const VISTAS = {
    exterior: {pos: [39, 14.5, 32], mira: [CENTRO.x, 3.6, CENTRO.z]},
    alta: {pos: [35, 33, 26], mira: [CENTRO.x, 2.2, CENTRO.z]},
    planta: {pos: [CENTRO.x, 58, CENTRO.z + .2], mira: [CENTRO.x, 0, CENTRO.z - .6]},
    fachada: {pos: [9.5, 2.4, 20], mira: [9.5, 1.9, 0]},
    patio: {pos: [27, 9, -36], mira: [9.5, 1.4, -9]}
  };
  let anim = null, yaw = 0, pitch = 0, vistaAct = 'exterior', movio = false; orb.addEventListener('start', () => { movio = true; });
  const pie = new THREE.Vector3();
  function vuela(pos, mira, {fov = cam.fov, dur = .8, fin} = {}) {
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
      const yaDentro = cruce === 'dentro'; luzCuarto(new THREE.Vector3(...v.pos).lerp(new THREE.Vector3(v.mira[0], 1.7, v.mira[2]), .4), true, !yaDentro); fijo.set(...v.pos); cruce = yaDentro ? 'dentro' : 'entra';
      vuela(v.pos, v.mira, {fov: 68, fin: () => { pie.copy(cam.position); const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); yaw = e.y; pitch = e.x; }});
    } else {
      if (cruce === 'dentro') cruce = 'sale'; else { cruce = null; expoMeta = expoFuera(); }
      movio = false; vistaAct = v; const d = (v === 'exterior' && E.techo !== 'puesto' ? VISTAS.alta : VISTAS[v]) || VISTAS.exterior, k = Math.max(1, 1.5 / cam.aspect);
      const pos = d.pos.map((p, i) => d.mira[i] + (p - d.mira[i]) * k);
      vuela(pos, d.mira, {fov: 32, fin: () => { orb.target.set(...d.mira); orb.enabled = true; orb.update(); }});
    }
  }
  const teclas = new Set(); let pad = {av: 0, gi: 0}, deriva = 0;
  const TEC = {KeyW: 'av', ArrowUp: 'av', KeyS: 're', ArrowDown: 're', KeyA: 'iz', KeyD: 'de', ArrowLeft: 'gi', ArrowRight: 'gd'};
  lienzo.tabIndex = 0; lienzo.style.touchAction = 'pan-y'; // en el teléfono, deslizar hacia arriba o abajo mueve la página; de lado gira el modelo
  lienzo.parentElement.addEventListener('wheel', e => { if (!e.ctrlKey && !document.fullscreenElement && !lienzo.parentElement.classList.contains('amplio')) e.stopPropagation(); }, {capture: true, passive: true});
  lienzo.addEventListener('pointercancel', () => { arr = null; });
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
  async function monta(g) {
    for (const c of [...g.scene.children]) capas[c.name] = c;
    const hechos = new Map(), ocultos = [];
    for (const n in capas) capas[n].traverse(o => {
      if (!o.isMesh) return;
      // el modelo viaja compacto: aquí se recuperan la escala de las texturas y las normales que no viajaron
      const at = o.geometry.attributes, e = o.userData.uv;
      if (e && at.uv) { const a = new Float32Array(at.uv.count * 2); for (let k = 0; k < at.uv.count; k++) { a[k * 2] = at.uv.getX(k) * e[2] + e[0]; a[k * 2 + 1] = at.uv.getY(k) * e[3] + e[1]; } o.geometry.setAttribute('uv', new THREE.BufferAttribute(a, 2)); delete o.userData.uv; }
      if (!at.normal) o.geometry.computeVertexNormals();
      const i = +o.material.name.slice(1), clave = (n === 'sitio' ? 's' : 'c') + i; let m = hechos.get(clave);
      if (n === 'sitio' && i === 11) { ocultos.push(o); return; } // el pasto plano se sustituye por el terreno nuevo
      if (!m) {
        m = o.material.clone(); hechos.set(clave, m); const q = PIEL[i] || {};
        const claro = m.transparent || m.opacity < .98;
        m.roughness = q.rug ?? (m.map ? .6 : .55); m.metalness = q.metal ?? 0; if (q.color) m.color.set(q.color);
        if (m.map) { m.map.anisotropy = 8; if (q.rel) { m.bumpMap = m.map; m.bumpScale = q.rel * 1.6; } }
        if (claro) { m.transparent = true; m.depthWrite = false; m.opacity = Math.min(m.opacity, q.vidrio ? .2 : .42); }
        ent.relieve(m, {grano: q.grano, esc: q.esc, mancha: q.mancha, rug: q.var, vidrio: !!q.vidrio});
        if (n === 'sitio') { ent.exteriores.push(m); if (i === 123) m.color.set('#b4ab9d'); }
        if (i === 5) { m.emissive = new THREE.Color('#ffc98a'); faroles.push(k => { m.emissiveIntensity = .4 + 5 * k; }); }
        m.userData.claro = claro;
      }
      if (n === 'sitio') { o.geometry.deleteAttribute('normal'); o.geometry.computeVertexNormals(); } // algunas banquetas traían la normal invertida
      o.material = m; o.receiveShadow = true; o.castShadow = !m.userData.claro; if (m.userData.claro) { o.renderOrder = 2; o.userData.vidrio = true; } else o.layers.enable(1);
    });
    ocultos.forEach(o => o.removeFromParent());
    S.add(g.scene); g.scene.updateMatrixWorld(true);
    { // siembra del nicho: se busca el fondo del nicho sobre el propio modelo
      const ra = new THREE.Raycaster(), cae = x => { ra.set(new THREE.Vector3(x, 1.6, -.17), new THREE.Vector3(0, -1, 0)); const h = ra.intersectObject(capas.casa, true)[0]; return h ? h.point.y : null; }, X = []; let y0 = null;
      for (let x = 3; x < 15; x += .1) { const y = cae(x); if (y !== null && y > .3 && y < .8) { X.push(x); y0 = y; } }
      if (X.length > 20) { ent.nicho(X[0], X[X.length - 1], y0 - .03, -.15); E.nicho = [X[0], X[X.length - 1], y0]; }
      const c = X.length ? (X[0] + X[X.length - 1]) / 2 : 9.6; // luz cálida de fachada al caer el sol
      for (const [x, y, z, p, l] of [[c - 2.2, 2.7, .28, 9, 5], [c + 2.2, 2.7, .28, 9, 5], [5.25, 2.2, .75, 3.5, 4], [14.88, 2.2, .75, 3.5, 4]]) { const f = new THREE.PointLight('#ffb870', 0, l, 1.8); f.position.set(x, y, z); S.add(f); faroles.push(k => { f.intensity = E.modo === 'pie' && pie.z < -.4 ? 0 : p * k; }); }
    }
    ponTecho(); ponSol(); luzAmbiente(true); alProgreso(.97);
    ent.fuera(); await ent.sube(g.scene); await ent.calienta(); alProgreso(1);
    setTimeout(() => ent.calienta(true), 400); // variantes para la luz interior, ya con la maqueta a la vista
    E.listo = true; sombra = true; expo = expoMeta; pide(); alCargar();
  }
  // El modelo es un .glb comprimido (meshopt); se descarga una sola vez y muestra su avance.
  async function carga(url, peso) {
    try {
      const r = await fetch(url); if (!r.ok) throw new Error(r.status);
      const lee = r.body.getReader(), trozos = []; let tot = 0;
      for (;;) { const {done, value} = await lee.read(); if (done) break; trozos.push(value); tot += value.length; alProgreso(Math.min(.95, .95 * tot / peso)); }
      const todo = new Uint8Array(tot); let o = 0; for (const u of trozos) { todo.set(u, o); o += u.length; }
      await MeshoptDecoder.ready;
      await monta(await new Promise((ok, mal) => car.parse(todo.buffer, '', ok, mal)));
    } catch (e) { console.error(e); alCargar(e); }
  }

  // ---- ciclo
  const reloj = new THREE.Clock(); let vivo = true;
  new IntersectionObserver(es => { vivo = es[0].isIntersecting; if (vivo) pide(); }).observe(lienzo);
  let primera = true;
  function talla() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h) return;
    if (primera) { primera = false; const k = Math.max(1, 1.5 / (w / h)); cam.position.sub(orb.target).multiplyScalar(k).add(orb.target); orb.maxDistance = 75 * k; }
    if (lienzo.width !== Math.round(w * R.getPixelRatio()) || lienzo.height !== Math.round(h * R.getPixelRatio())) { R.setSize(w, h, false); ent.ao && ent.ao.talla(lienzo.width, lienzo.height); cam.aspect = w / h; cam.updateProjectionMatrix(); pide(); }
  }
  new ResizeObserver(talla).observe(lienzo);
  const tmp = new THREE.Vector3();
  // si el equipo va lento mientras hay movimiento, baja un escalón de calidad
  let seguidos = 0, antes = 0, lentos = 0, nivel = 0;
  function mide() {
    const n = performance.now(), d = n - antes; antes = n; if (fija || !E.listo || ++seguidos < 6) return;
    lentos = d > 34 ? lentos + 1 : Math.max(0, lentos - .5); if (lentos < 8 || nivel > 2) return;
    lentos = 0; seguidos = -20; nivel++;
    if (nivel === 1) { R.setPixelRatio(Math.min(R.getPixelRatio(), 1.25)); ent.pasto.count = Math.round(ent.pasto.count * .4); }
    else if (nivel === 2) { CAL.ao = false; ent.U.uAOk.value = 0; luz.shadow.map?.dispose(); luz.shadow.map = null; luz.shadow.mapSize.set(2048, 2048); sombra = true; }
    else R.setPixelRatio(1);
    pide();
  }
  function cuadro() {
    requestAnimationFrame(cuadro);
    const dt = Math.min(.05, reloj.getDelta()); if (!vivo) return;
    talla(); if (!E.listo) return; // mientras se prepara no se dibuja: lo tapa la portada
    if (anim) {
      anim.t = Math.min(1, anim.t + dt / anim.dur); const k = smooth(anim.t, 0, 1);
      if (anim.camina) { pie.lerpVectors(anim.camina[0], anim.camina[1], k); }
      else { cam.position.lerpVectors(anim.p0, anim.p1, k); cam.quaternion.slerpQuaternions(anim.q0, anim.q1, k); cam.fov = anim.f0 + (anim.f1 - anim.f0) * k; cam.updateProjectionMatrix(); }
      if (cruce === 'entra' && anim.t > .72) { cruce = 'dentro'; ent.dentro(E.realce); expoMeta = expoCuarto; expo = (expo + expoCuarto) / 2; } else if (cruce === 'sale' && anim.t > .3) { cruce = null; ent.fuera(realceFuera()); expoMeta = expoFuera(); }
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
    if (E.listo) { if (E.modo === 'pie') { if (!anim || anim.camina) luzCuarto(cam.position.distanceTo(fijo) < 1.6 ? ultSonda.clone() : cam.position); } else if (luzAmbiente()) sucio = true; }
    if (Math.abs(expo - expoMeta) > .004) { expo += (expoMeta - expo) * Math.min(1, dt * 3.2); sucio = true; } R.toneMappingExposure = expo;
    if (!E.listo && capas.casa) return;
    if (!sucio) { seguidos = 0; return; } sucio = false;
    // rótulos a tamaño constante en pantalla
    const esc = Math.tan(cam.fov * Math.PI / 360) * 2;
    solar.traverse(o => { if (o.isSprite) { const d = tmp.copy(o.position).applyMatrix4(o.parent.matrixWorld).distanceTo(cam.position), a = o.material.map.image.width / o.material.map.image.height, s = d * esc * .036 * o.userData.k; o.scale.set(s * a, s, 1); } });
    if (sombra) { R.shadowMap.needsUpdate = true; sombra = false; }
    if (ent.ao && E.listo && CAL.ao) ent.ao.dibuja();
    R.render(S, cam); mide();
  }
  ent.listo(pide); cuadro();

  return {
    carga, estado: E, sol, orto,
    hora(h) { E.hora = h; ponSol(); },
    fecha(f) { E.fecha = f; ponSol(); },
    techo(t) { const c = (t === 'puesto') !== (E.techo === 'puesto'); E.techo = t; ponTecho(); if (c && !movio && E.listo && E.modo === 'orbita' && vistaAct === 'exterior') modo('orbita', 'exterior'); },
    vista(v) { modo('orbita', v); },
    zoom(k) { if (E.modo !== 'orbita' || !orb.enabled) return; const o = orb.target.clone(), r = cam.position.clone().sub(o); r.setLength(Math.max(orb.minDistance, Math.min(orb.maxDistance, r.length() * k))); orb.enabled = false; vuela(o.clone().add(r).toArray(), o.toArray(), {dur: .3, fin: () => { orb.enabled = true; orb.update(); }}); },
    entra(pos, mira) { modo('pie', {pos, mira}); },
    pad(p) { pad = {...pad, ...p}; pide(); },
    gira(vel) { deriva = vel; orb.autoRotate = !!vel; orb.autoRotateSpeed = vel * 14; pide(); },
    camara: cam, escena: S, pide, capas, ent, render: R, get volando() { return !!anim || Math.abs(expo - expoMeta) > .02; }
  };
}
