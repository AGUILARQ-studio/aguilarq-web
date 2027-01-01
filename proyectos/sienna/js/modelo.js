// Conecta el visor 3D con sus controles: vistas, niveles, sol, espacios, puntos sobre el modelo y recorrido guiado.
import {sol, orto} from './sol.js?v=1';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const QUIETO = matchMedia('(prefers-reduced-motion:reduce)').matches;

// t: título · e: etiqueta · p: texto · d: datos · pos/mira: punto de vista a pie · niv: nivel que lo contiene · pt: dónde va su punto en la maqueta
const FICHAS = {
  maqueta: {e: 'El conjunto', t: 'Negocio abajo, casa arriba', p: 'El edificio ocupa la esquina completa. Las cuatro cortinas miran a la calle principal; el portón y la terraza, a la lateral. La planta alta vuela un metro sobre la banqueta y da sombra a los locales. El arco amarillo es el camino del sol en la fecha elegida.',
    d: [['Terreno', '271.88 m² en esquina'], ['Construido', '528.01 m² en dos niveles y un cubo de azotea'], ['Fachada de locales', '20.00 m, mira al sur'], ['Fachada de acceso', '13.60 m, mira al poniente']]},
  despiece: {e: 'Despiece', t: 'Tres piezas, una sobre otra', p: 'Al separarlas se lee la idea completa: una planta baja que trabaja hacia la calle, una planta alta que es la casa y una azotea que concentra el servicio. El hueco de la azotea es el patio de la alberca.',
    d: [['Planta baja', '+0.15 m · 258.63 m²'], ['Planta alta', '+3.40 m · 258.63 m²'], ['Azotea', '+6.65 m · pretil a +7.15 m'], ['Cubo de escalera', '10.75 m² · remata a +9.40 m']]},
  alta: {e: 'Planta alta · +3.40 m', t: 'La casa', p: 'Se llega por la escalera principal al recibidor. A la izquierda, estancia, comedor, bar y cocina en un solo espacio de esquina. A la derecha, el distribuidor y las cuatro recámaras. Mueve el sol: las manchas de luz muestran por dónde entra.',
    d: [['Social', 'Estancia, comedor, bar-cava, cocina y desayunador'], ['Descanso', '3 recámaras, 1 de visitas y un baño completo'], ['Servicio', 'Lavado, alacena y escalera a la azotea']]},
  baja: {e: 'Planta baja · +0.15 m', t: 'Lo que da a la calle', p: 'Cuatro locales con baño propio ocupan el frente. Detrás quedan el estacionamiento, el corredor y la alberca, que son de la casa. El muro negro es el corte: así se lee el espesor de cada muro.',
    d: [['Comercio', 'Locales 01 a 04, de 21 a 37 m²'], ['De la casa', 'Estacionamiento, alberca, cocineta y estancia'], ['Transición', 'Terraza lateral y corredor con arcos']]},
  planta: {e: 'Vista en planta', t: 'Desde arriba', p: 'La retícula de ejes ordena todo: 20.00 m de frente por 13.60 m de fondo. Cambia de nivel con los botones de la izquierda y mueve el sol para ver qué espacios reciben luz directa.',
    d: [['Ejes', 'A–I y 1–10'], ['Vacío', 'Patio de la alberca, a doble altura'], ['Volado', '1.00 m al sur y 0.50 m al poniente']]},
  locales: {e: 'Exterior', t: 'Veinte metros de locales', p: 'Cuatro cortinas de 3.00 m entre pilastras, con un arbotante en cada una. Arriba, dos ventanas enmarcadas en madera y una tronera corrida. El volado de la planta alta cubre la banqueta.',
    d: [['Cortinas', '3.00 × 2.90 m'], ['Volado', '1.00 m sobre la banqueta'], ['Orientación', 'Sur: sol en invierno, sombra en verano']], vista: 'locales'},
  acceso: {e: 'Exterior', t: 'La entrada de la casa', p: 'Sobre la calle lateral, el portón tipo madera abre al estacionamiento. Encima, un paño de porcelanato beige con una línea de luz. A la derecha, la terraza entre jardineras y la piedra Galarza de la estancia.',
    d: [['Portón', '5.70 × 2.90 m, herrería tipo madera'], ['Terraza', '2.00 × 7.45 m'], ['Ventanas altas', 'Tipo tronera, entre paños de piedra']], vista: 'acceso'},
  estancia: {e: 'Planta alta', t: 'Estancia, comedor y cocina', p: 'Un solo espacio de 7.25 por 7.45 m en la esquina. Las ventanas altas entre paños de piedra dejan entrar la luz del poniente sin exponer la sala a la calle. Al fondo, la cocina con su barra.',
    d: [['Medidas', '7.25 × 7.45 m'], ['Piso', 'Claro, pulido, en gran formato'], ['Muros', 'Piedra Galarza hacia la calle']], niv: 'pa', pos: [6.6, 4.95, -1.0], mira: [2.6, 4.45, -9.5], pt: [3.6, 3.9, -3.4]},
  cocina: {e: 'Planta alta', t: 'La cocina mira al comedor', p: 'Barra de desayuno para cuatro, alacenas de madera y cubierta clara. Detrás, con su propia puerta, quedan el lavado y la alacena.',
    d: [['Medidas', '5.25 × 4.35 m'], ['Barra', 'Desayunador para cuatro'], ['Apoyo', 'Lavado y alacena de 2.35 × 5.70 m']], niv: 'pa', pos: [3.4, 4.95, -7.0], mira: [5.4, 4.4, -13], pt: [4.9, 3.9, -11.2]},
  bar: {e: 'Planta alta', t: 'El bar-cava', p: 'Una barra con repisas entre la estancia y la recámara 01. Desde aquí se ve todo el espacio social, de la sala a la cocina.',
    d: [['Lugar', 'Entre estancia y distribuidor'], ['Barra', 'Con tres bancos']], niv: 'pa', pos: [5.6, 4.95, -4.6], mira: [7.6, 4.5, -1.6]},
  recamara: {e: 'Planta alta', t: 'Recámara con ventana a la calle', p: 'Las recámaras 01 y 02 miran al sur a través de una ventana enmarcada en madera. Piso de duela y clóset de piso a techo.',
    d: [['Medidas', '4.00 × 4.65 m'], ['Piso', 'Duela'], ['Ventana', 'Al sur, con marco tipo madera']], niv: 'pa', pos: [11.1, 4.95, -2.7], mira: [8.3, 4.15, .4], pt: [9.5, 3.9, -1.6]},
  distribuidor: {e: 'Planta alta', t: 'El distribuidor', p: 'Un vestíbulo de 4.00 por 6.45 m separa la vida social del descanso. Recibe luz del patio de la alberca y reparte a las recámaras y al baño.',
    d: [['Medidas', '4.00 × 6.45 m'], ['Reparte a', 'Recámaras 01, 02 y 03, y baño']], niv: 'pa', pos: [13.0, 4.95, -6.6], mira: [14.3, 4.45, 0], pt: [13.7, 3.9, -5.2]},
  alberca: {e: 'Planta baja', t: 'La alberca, en un patio', p: 'El espejo de agua ocupa un patio a doble altura, abierto al cielo. Colinda con vecinos y aun así recibe sol: a mediodía la luz baja por el hueco de la azotea.',
    d: [['Espejo de agua', '6.20 × 3.10 m'], ['Fondo', '−1.20 m'], ['Alrededor', 'Pasto y corredor con arcos']], niv: 'pb', pos: [15.0, 1.7, -8.9], mira: [10.4, .7, -12.4], pt: [11.5, .6, -12]},
  cocineta: {e: 'Planta baja', t: 'Cocineta y estancia', p: 'El área social de planta baja: una cocineta con barra y una sala junto a la alberca, para usarse sin subir a la casa.',
    d: [['Medidas', '4.15 × 7.85 m'], ['Relación', 'Directa con alberca y corredor']], niv: 'pb', pos: [19.0, 1.7, -6.3], mira: [17.4, 1.2, -13], pt: [17.9, .6, -9.6]},
  local: {e: 'Planta baja', t: 'Local 04, el de la esquina', p: 'El más grande de los cuatro. Además de su cortina a la calle principal, se abre a la terraza lateral: puede atender hacia dos frentes.',
    d: [['Medidas', '5.00 × 7.45 m'], ['Cortina', '3.00 × 2.90 m'], ['Baño', 'Propio']], niv: 'pb', pos: [4.8, 1.7, -6.7], mira: [4.8, 1.5, 1], pt: [4.8, .6, -3.6]},
  terraza: {e: 'Planta baja', t: 'La terraza lateral', p: 'Dos metros de fondo bajo la planta alta, con jardineras de piedra y reja de herrería. Funciona como extensión del Local 04 o como sala exterior.',
    d: [['Medidas', '2.00 × 7.45 m'], ['Cierre', 'Jardineras y herrería negra']], niv: 'pb', pos: [1.1, 1.7, -7.0], mira: [1.1, 1.45, 0], pt: [1.1, .6, -3.6]},
  estac: {e: 'Planta baja', t: 'Estacionamiento', p: 'Dos autos detrás del portón. De aquí se pasa al corredor, a la alberca y a la escalera de la casa sin salir a la calle.',
    d: [['Medidas', '7.40 × 5.70 m'], ['Portón', '5.70 m, hacia la calle lateral']], niv: 'pb', pos: [6.9, 1.7, -8.3], mira: [1.2, 1.3, -11.6], pt: [3.7, .6, -10.6]}
};
const GRUPOS = [['Por fuera', ['locales', 'acceso']], ['Planta alta', ['estancia', 'cocina', 'recamara', 'distribuidor']], ['Planta baja', ['alberca', 'cocineta', 'local', 'terraza', 'estac']]];
const CORTO = {locales: 'Fachada de locales', acceso: 'Fachada de acceso', estancia: 'Estancia y comedor', cocina: 'Cocina', recamara: 'Recámara', distribuidor: 'Distribuidor', alberca: 'Alberca', cocineta: 'Cocineta', local: 'Local 04', terraza: 'Terraza', estac: 'Estacionamiento'};

const visor = $('#visor'), lienzo = $('canvas', visor), poster = $('#poster'), pista = $('#pista'), pad = $('#pad'), puntos = $('#puntos');
function ficha(k) {
  const f = FICHAS[k];
  $('#ficha').innerHTML = `<p class="et">${f.e}</p><h3>${f.t}</h3><p>${f.p}</p><dl>${f.d.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  $$('#lugares button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === k));
}
$('#lugares').innerHTML = GRUPOS.map(([n, ks]) => `<h4>${n}</h4><div>${ks.map(k => `<button type="button" data-l="${k}" aria-pressed="false">${CORTO[k]}</button>`).join('')}</div>`).join('');
ficha('maqueta');

// puntos sobre la maqueta: espacios del nivel visible y rótulos de nivel en el despiece
const PT = [];
for (const k in FICHAS) if (FICHAS[k].pt) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pt'; b.textContent = CORTO[k]; b.dataset.l = k; b.hidden = true; puntos.appendChild(b); PT.push({b, k, p: FICHAS[k].pt, niv: FICHAS[k].niv, capa: FICHAS[k].niv}); }
for (const [t, p, capa] of [['Planta baja · negocio', [21, 1.6, 0], 'pb'], ['Planta alta · casa', [21, 4.9, 1], 'pa'], ['Azotea · servicio', [21, 7.4, 1], 'azotea']]) { const b = document.createElement('span'); b.className = 'pt nv'; b.textContent = t; b.hidden = true; puntos.appendChild(b); PT.push({b, p, capa, rot: true}); }
for (const [t, k, p] of [['Fachada de locales', 'locales', [12, 1.7, .4]], ['Acceso', 'acceso', [-.2, 1.7, -10.6]]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pt'; b.textContent = t; b.dataset.l = k; b.hidden = true; puntos.appendChild(b); PT.push({b, k, p, ext: true}); }

let v = null, guiado = false, cerca = false; const PESO = 1277340;
const marca = (attr, val) => $$(`[data-${attr}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === val));
const RUMBO = ['norte', 'nororiente', 'oriente', 'suroriente', 'sur', 'surponiente', 'poniente', 'norponiente'];
function lee(e) {
  const h = Math.floor(e.hora), m = Math.floor((e.hora - h) * 60);
  $('#sol-txt').innerHTML = `<b>${h}:${String(m).padStart(2, '0')} h</b> hora solar · sol a ${Math.round(e.alt)}° de altura · llega del ${RUMBO[Math.round(e.az / 45) % 8]}`;
}
function ponPuntos(a) {
  const e = a.estado, w = lienzo.clientWidth, h = lienzo.clientHeight, orb = e.modo === 'orbita' && !guiado && e.listo;
  for (const q of PT) {
    const ver = orb && (q.rot ? e.nivel === 'despiece' : q.ext ? e.nivel === 'completo' && !cerca : (e.nivel === 'alta' && q.niv === 'pa') || (e.nivel === 'baja' && q.niv === 'pb'));
    if (!ver) { q.b.hidden = true; continue; }
    const s = a.proyecta(q.p, q.capa); if (!s.frente || s.x < .03 || s.x > .97 || s.y < .1 || s.y > .94) { q.b.hidden = true; continue; }
    q.b.hidden = false; q.b.style.transform = `translate(${(s.x * w).toFixed(1)}px,${(s.y * h).toFixed(1)}px)`;
  }
}
// El 3D no se toca hasta que alguien lo pide: así la página abre y se desliza fluida.
// Mientras tanto, v guarda la hora y la fecha; al activarlo, pasa todo al visor real.
const GIRA = matchMedia('(pointer:coarse)').matches ? 'Desliza de lado para girar. Con dos dedos, acercas.' : 'Arrastra para girar. Acerca con + y −, o con Ctrl y la rueda.';
pista.textContent = GIRA;
let real = null, pedido = false, luego = null;
const E0 = {hora: 10.5, fecha: 'equ', nivel: 'completo', modo: 'orbita', listo: false};
v = {
  get estado() { return real ? real.estado : E0; },
  hora(h) { if (real) return real.hora(h); E0.hora = h; const s = sol(h, E0.fecha); lee({...E0, alt: s.alt * 180 / Math.PI, az: s.az * 180 / Math.PI}); },
  fecha(f) { if (real) real.fecha(f); else E0.fecha = f; }
};
for (const k of ['nivel', 'vista', 'entra', 'pad', 'gira', 'zoom', 'pide']) v[k] = (...a) => real && real[k](...a);
async function activa(fn) {
  if (v.estado.listo) return fn && fn();
  if (fn) luego = fn; if (pedido) return; pedido = true; poster.classList.add('cargando');
  const error = () => { poster.classList.add('fallo'); $('#carga-txt').textContent = 'Este dispositivo no pudo mostrar el modelo 3D. Abajo están los renders y los planos.'; };
  try {
    await new Promise(k => setTimeout(k, 60)); const {crea} = await import('./visor.js?v=4'); await new Promise(k => setTimeout(k, 30));
    real = crea(lienzo, {
      alProgreso: p => { $('#carga-bar').style.width = Math.round(p * 100) + '%'; if (p > .94) $('#carga-txt').textContent = 'Preparando luz y materiales'; },
      alCargar: err => { if (err) return error(); poster.classList.add('fuera'); lienzo.parentElement.classList.add('vivo'); setTimeout(() => { pista.style.opacity = 0; }, 9000); const f = luego; luego = null; f && f(); },
      alCambiar: lee, alDibujar: ponPuntos
    });
    window.SIENNA_V = real; real.fecha(E0.fecha); real.hora(E0.hora); real.carga('sienna.glb?v=2', PESO, window.SIENNA_TROZOS, window.SIENNA_PLANO);
  } catch (e) { console.error(e); error(); }
}
$('#abre3d').onclick = () => activa();
// cuando el modelo está a la vista, se adelanta solo la descarga (sin procesar nada)
if (!(navigator.connection && navigator.connection.saveData)) new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); for (const h of ['js/visor.js?v=4', 'js/entorno.js?v=4', '../raices/js/three/build/three.module.min.js', 'sienna.glb?v=2']) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = h; document.head.append(l); } }, {threshold: .4}).observe(lienzo);

{
  // sol
  const r = $('#sol-r'), play = $('#sol-play'); let corre = false, t = +r.value / 1000, ult = 0;
  const ICO = {play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>', pausa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'};
  const pon = () => { const a = orto(v.estado.fecha); v.hora(a + .35 + (24 - 2 * a - .7) * t); r.value = Math.round(t * 1000); };
  const paso = n => { if (!corre) return; t += Math.min(.05, (n - ult) / 1000) / 20; ult = n; if (t > 1) t = 0; pon(); requestAnimationFrame(paso); };
  const para = () => { corre = false; play.innerHTML = ICO.play; play.setAttribute('aria-label', 'Mover el sol'); };
  play.onclick = () => { if (!v.estado.listo) return activa(() => play.onclick()); if (corre) return para(); corre = true; play.innerHTML = ICO.pausa; play.setAttribute('aria-label', 'Detener el sol'); ult = performance.now(); requestAnimationFrame(paso); };
  r.oninput = () => { para(); t = r.value / 1000; pon(); };
  $$('[data-fecha]').forEach(b => b.onclick = () => { v.fecha(b.dataset.fecha); marca('fecha', b.dataset.fecha); pon(); });
  pon();

  // vistas, niveles y espacios
  const nivel = x => { v.nivel(x); marca('nivel', x); };
  const PISTA = {orb: GIRA, pie: 'Arrastra para mirar. Toca el piso para caminar ahí.', niv: 'Toca un punto verde para entrar a ese espacio.'};
  const dice = s => { pista.textContent = s; pista.style.opacity = 1; };
  function va(k) {
    const f = FICHAS[k]; ficha(k); if (!v.estado.listo) return activa(() => va(k));
    cerca = !!f.vista;
    if (f.pos) {
      marca('vista', 'pie'); if (v.estado.nivel !== 'completo') nivel('completo');
      v.entra(f.pos, f.mira); pad.hidden = false; dice(PISTA.pie);
    } else {
      pad.hidden = true;
      if (k === 'planta') { marca('vista', 'planta'); if (v.estado.nivel === 'completo' || v.estado.nivel === 'despiece') nivel('alta'); v.vista('planta'); dice(PISTA.niv); return; }
      marca('vista', 'exterior');
      if (f.vista) { if (v.estado.nivel !== 'completo') nivel('completo'); v.vista(f.vista); dice(PISTA.orb); return; }
      if (k !== 'maqueta') nivel(k); else if (v.estado.nivel !== 'completo') nivel('completo');
      v.vista('exterior'); dice(k === 'alta' || k === 'baja' ? PISTA.niv : PISTA.orb);
    }
  }
  $$('[data-vista]').forEach(b => b.onclick = () => va({exterior: 'maqueta', planta: 'planta', pie: 'estancia'}[b.dataset.vista]));
  $$('[data-nivel]').forEach(b => b.onclick = () => { const n = b.dataset.nivel, enPlanta = $('[data-vista=planta]').matches('[aria-pressed=true]') && v.estado.modo === 'orbita';
    if (enPlanta && (n === 'alta' || n === 'baja')) { nivel(n); ficha(n); return; }
    va(n === 'completo' ? 'maqueta' : n); });
  $$('#lugares button').forEach(b => b.onclick = () => va(b.dataset.l));
  puntos.addEventListener('click', e => { const b = e.target.closest('button.pt'); if (b) va(b.dataset.l); });
  $('#v-inicio').onclick = () => { para(); t = .33; pon(); va('maqueta'); };

  // pantalla completa (con respaldo para los teléfonos que no la permiten en un elemento)
  const amp = $('#v-amplia');
  const fija = on => { visor.classList.toggle('amplio', on); document.documentElement.style.overflow = on ? 'hidden' : ''; amp.setAttribute('aria-pressed', on); v.pide(); };
  amp.onclick = () => { activa(); if (document.fullscreenElement) return document.exitFullscreen(); if (visor.classList.contains('amplio')) return fija(false); visor.requestFullscreen ? visor.requestFullscreen().catch(() => fija(true)) : fija(true); };
  document.addEventListener('fullscreenchange', () => { amp.setAttribute('aria-pressed', !!document.fullscreenElement); v.pide(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && visor.classList.contains('amplio')) fija(false); });

  // recorrido guiado: una secuencia de vistas con el sol en movimiento; cualquier toque lo detiene
  const PASOS = [
    {k: 'maqueta', dur: 3.5, sol: [.12, .42], gira: .24, txt: 'Un edificio en esquina: locales a la calle, casa arriba'},
    {k: 'despiece', dur: 4, sol: [.45, .5], gira: .18, txt: 'Tres niveles que se separan: negocio, casa y azotea'},
    {k: 'baja', dur: 3.5, sol: [.36, .6], gira: .15, txt: 'Planta baja: cuatro locales, terraza, estacionamiento y alberca'},
    {k: 'alberca', dur: 3, sol: [.5, .5], gira: .11, txt: 'La alberca, en un patio abierto al cielo'},
    {k: 'local', dur: 2.5, sol: [.5, .5], gira: -.14, txt: 'El Local 04, con salida a la terraza'},
    {k: 'alta', dur: 3.5, sol: [.4, .66], gira: .15, txt: 'Planta alta: lo social en la esquina, las recámaras al fondo'},
    {k: 'estancia', dur: 3, sol: [.7, .8], gira: .11, txt: 'Estancia, comedor y cocina en un solo espacio'},
    {k: 'cocina', dur: 2.5, sol: [.6, .6], gira: -.12, txt: 'La cocina, con su barra de desayuno'},
    {k: 'recamara', dur: 2.5, sol: [.45, .55], gira: .11, txt: 'Una recámara con ventana al sur'},
    {k: 'locales', dur: 3, sol: [.62, .9], txt: 'La fachada de locales al caer la tarde'}
  ];
  const bt = $('#tour'), tx = $('#tour-txt'), guia = $('#guia'), gtx = $('#guia-txt'), gbar = $('#guia-bar'), TOTAL = PASOS.reduce((s, p) => s + p.dur + .9, 0); let turno = 0;
  const btxt = s => { $('span', bt).textContent = s; };
  const espera = (s, id, cada) => new Promise(ok => { const t0 = performance.now(); const f = n => { if (id !== turno) return ok(false); const k = Math.min(1, (n - t0) / 1000 / s); cada && cada(k); k < 1 ? requestAnimationFrame(f) : ok(true); }; requestAnimationFrame(f); });
  const cierra = () => { guiado = false; guia.hidden = true; visor.classList.remove('guiado'); v.gira(0); v.pide(); };
  function alto(msg) { if (!bt.matches('[aria-pressed=true]')) return; turno++; cierra(); bt.setAttribute('aria-pressed', 'false'); btxt('Ver recorrido guiado'); if (msg) tx.textContent = msg; }
  async function recorre() {
    const id = ++turno; para(); bt.setAttribute('aria-pressed', 'true'); btxt('Detener recorrido'); guiado = true; guia.hidden = false; visor.classList.add('guiado'); pista.style.opacity = 0; let hecho = 0;
    for (let i = 0; i < PASOS.length; i++) {
      const p = PASOS[i]; v.gira(0); va(p.k); pista.style.opacity = 0;
      gtx.innerHTML = `<small>${i + 1} de ${PASOS.length}</small>${p.txt}`; tx.textContent = p.txt + '.';
      t = p.sol[0]; pon();
      const avance = k => { gbar.style.width = ((hecho + k) / TOTAL * 100).toFixed(1) + '%'; };
      if (!await espera(QUIETO ? .3 : .9, id, k => avance(k * .9))) return;
      v.gira(QUIETO ? 0 : p.gira || 0);
      if (!await espera(p.dur, id, k => { avance(.9 + k * p.dur); if (p.sol[1] !== p.sol[0]) { t = p.sol[0] + (p.sol[1] - p.sol[0]) * k; pon(); } })) return;
      hecho += p.dur + .9;
    }
    turno++; cierra(); t = .33; pon(); va('maqueta'); bt.setAttribute('aria-pressed', 'false'); btxt('Repetir recorrido'); tx.textContent = 'Ahora muévelo tú: gíralo, sepáralo por niveles o entra a un espacio.';
  }
  const PARO = 'Recorrido detenido. Sigue por tu cuenta o repítelo.';
  bt.onclick = () => bt.matches('[aria-pressed=true]') ? alto(PARO) : activa(recorre);
  for (const e of ['pointerdown', 'wheel', 'keydown']) lienzo.addEventListener(e, () => alto(PARO), {passive: true});
  for (const s of ['[data-vista]', '[data-nivel]', '#lugares button', '#sol-play', '#sol-r', '[data-fecha]', '[data-pad]', '#v-inicio']) $$(s).forEach(b => b.addEventListener('pointerdown', () => alto(PARO)));

  // caminar con botones
  $$('[data-pad]').forEach(b => {
    const [k, s] = b.dataset.pad.split(':'), on = e => { e.preventDefault(); v.pad({[k]: +s}); }, off = () => v.pad({[k]: 0});
    b.addEventListener('pointerdown', on); for (const x of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(x, off);
    b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') on(e); }); b.addEventListener('keyup', off);
  });
  // botón de la portada: baja al modelo y arranca el recorrido en cuanto esté listo
const baja = fn => setTimeout(() => activa(fn), v.estado.listo ? 0 : 900); // espera a que termine el desplazamiento
  $$('[data-tour]').forEach(b => b.addEventListener('click', () => baja(() => { if (!bt.matches('[aria-pressed=true]')) recorre(); })));
  $$('.port .acc a[href="#modelo"]:not([data-tour])').forEach(b => b.addEventListener('click', () => baja()));
  $$('[data-zoom]').forEach(b => b.onclick = () => v.zoom(b.dataset.zoom === 'mas' ? .75 : 1.33));
}
// las animaciones de una sección se pausan cuando no está a la vista
{ const o = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('dormido', !e.isIntersecting))); $$('section,.port').forEach(s => o.observe(s)); }
