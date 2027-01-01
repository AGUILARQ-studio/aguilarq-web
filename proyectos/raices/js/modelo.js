// Conecta el visor 3D con sus controles: vistas, techo, sol, espacios y ficha.
import {sol, orto} from './sol.js?v=1';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const QUIETO = matchMedia('(prefers-reduced-motion:reduce)').matches;

const FICHAS = {
  maqueta: {t: 'Todo en una planta', p: 'Abajo, los muros viejos de la calle abrazan a los nuevos; arriba, dos losas a distinta altura y tres domos. El arco amarillo es el camino del sol en la fecha elegida.',
    d: [['Obra', 'Renovación de casa habitación con tienda'], ['Construido', '258.05 m²: 203.43 de casa y tienda, 54.62 de cochera'], ['Fachada', 'Mira al oriente: recibe el sol de la mañana'], ['Patio', 'Al poniente: recibe el sol de la tarde']]},
  planta: {t: 'La calle se queda, el fondo empieza de nuevo', p: 'La vida en común ocupa el lado de la cochera y la calle; las recámaras miran al patio. El pasillo de 1.75 m separa la crujía vieja de la nueva y es el espacio más luminoso. Mueve el sol: las manchas de luz son los domos.',
    d: [['Programa', '4 recámaras, 2 baños, estancia, comedor, cocina, tienda con bodega y cochera'], ['Domos', '26.16 m², el 13 % de la planta'], ['Área libre', '71.01 m² de jardín y andador']]},
  estancia: {t: 'La estancia termina en el jardín', p: 'La corrediza ocupa casi todo el muro del fondo y une la sala con el andador y el patio. El muro de la televisión se viste de travertino, el mismo material del nicho de la calle.',
    d: [['Medidas', '3.75 × 4.70 m, 17.62 m²'], ['Corrediza', '2.95 × 2.55 m'], ['Altura libre', '3.05 m']], pos: [14.5, 1.58, -6.4], mira: [12.6, 1.15, -11]},
  cocina: {t: 'Cocinar en la parte vieja de la casa', p: 'La cocina queda justo detrás del nicho de la fachada. El muro que la separaba del interior se abre hacia el pasillo, y la isla con tres bancos recibe el reflejo del domo 01.',
    d: [['Medidas', '5.60 × 3.90 m, 21.84 m²'], ['Vano al pasillo', '3.30 m'], ['Altura libre', '3.85 m']], pos: [9.6, 1.58, -5.9], mira: [8.7, 1.05, -1.0]},
  comedor: {t: 'Más alto que ancho', p: 'El comedor mide 2.60 m de ancho y 3.85 m de alto. La proporción viene de la crujía original y se aprovecha: el travertino del fondo sube hasta el techo y una mesa para ocho se alinea con el eje largo.',
    d: [['Medidas', '2.60 × 4.40 m'], ['Altura libre', '3.85 m'], ['Mesa', 'Para ocho, en nogal']], pos: [13.7, 1.58, -5.9], mira: [13.7, 1.25, -0.6]},
  pasillo: {t: 'Tres cortes en el techo', p: 'El domo 01 corre sobre el pasillo, entre la crujía vieja y la nueva. Hacia mediodía el sol cae directo hasta el piso: pon el sol entre las 11 y las 13 h y míralo desde aquí.',
    d: [['Domo 01', '7.62 × 2.25 m, 17.15 m². Pasillo, cocina y recámaras'], ['Domo 02', '3.23 × 1.12 m. Baño de la casa'], ['Domo 03', '1.13 × 4.78 m. Recámara 01'], ['Altura bajo el domo', '4.33 m']], pos: [11.1, 1.58, -5.8], mira: [3.5, 2.05, -5.8]},
  principal: {t: 'La recámara que funciona aparte', p: 'La recámara principal tiene su puerta y su ventana hacia el andador del patio, y baño propio. Se llega por la estancia, sin pasar por el pasillo de las otras tres.',
    d: [['Medidas', '4.65 × 3.35 m, 15.58 m²'], ['Baño propio', '2.80 × 1.10 m'], ['Altura libre', '3.05 m']], pos: [1.15, 1.58, -14.4], mira: [4.2, .9, -12.2]},
  fachada: {t: 'Veinte metros de calle', p: 'La fachada conserva la cortina de la tienda en su sitio y cierra la puerta angosta. En su lugar aparece un nicho de 7.30 m: la casa le da un jardín a la banqueta sin perder privacidad.',
    d: [['Pórtico', '15.50 m de largo, remate a 4.33 m'], ['Cortina', 'Metálica negra, 2.00 × 3.00 m'], ['Nicho', '7.30 m, fondo de travertino y jardinera'], ['Portada', 'Portón de 3.75 × 3.80 m, cornisa a 4.82 m']]},
  patio: {t: 'El patio mira a la tarde', p: 'Las recámaras y la estancia abren al poniente. Más de una quinta parte del polígono queda libre como jardín y andador, y el predio continúa hacia el fondo.',
    d: [['Área libre', '71.01 m², el 21.6 % del polígono'], ['Ventanas', '1.50 × 2.05 m en las recámaras'], ['Corrediza de estancia', '2.95 × 2.55 m']]}
};
const LUGARES = [['estancia', 'Estancia'], ['cocina', 'Cocina'], ['comedor', 'Comedor'], ['pasillo', 'Pasillo y domo'], ['principal', 'Recámara principal'], ['fachada', 'Fachada'], ['patio', 'Patio']];

const lienzo = $('#visor canvas'), poster = $('#poster'), pista = $('#pista'), pad = $('#pad');
function ficha(k) {
  const f = FICHAS[k];
  $('#ficha').innerHTML = `<h3>${f.t}</h3><p>${f.p}</p><dl>${f.d.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  $$('#lugares button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === k));
}
$('#lugares').innerHTML = LUGARES.map(([k, n]) => `<button type="button" data-l="${k}" aria-pressed="false">${n}</button>`).join('');
ficha('maqueta');

let v = null;
const marca = (attr, val) => $$(`[data-${attr}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === val));
const RUMBO = ['norte', 'nororiente', 'oriente', 'suroriente', 'sur', 'surponiente', 'poniente', 'norponiente'];
function lee(e) {
  const h = Math.floor(e.hora), m = Math.floor((e.hora - h) * 60);
  $('#sol-txt').innerHTML = `<b>${h}:${String(m).padStart(2, '0')} h</b> hora solar · sol a ${Math.round(e.alt)}° de altura · llega del ${RUMBO[Math.round(e.az / 45) % 8]}`;
}
// El 3D no se toca hasta que alguien lo pide: así la página abre y se desliza fluida.
// Mientras tanto, v guarda la hora y la fecha; al activarlo, pasa todo al visor real.
const GIRA = matchMedia('(pointer:coarse)').matches ? 'Desliza de lado para girar. Con dos dedos, acercas.' : 'Arrastra para girar. Acerca con + y −, o con Ctrl y la rueda.';
pista.textContent = GIRA;
let real = null, pedido = false, luego = null;
const E0 = {hora: 10.5, fecha: 'equ', techo: 'puesto', modo: 'orbita', listo: false};
v = {
  get estado() { return real ? real.estado : E0; },
  hora(h) { if (real) return real.hora(h); E0.hora = h; const s = sol(h, E0.fecha); lee({...E0, alt: s.alt * 180 / Math.PI, az: s.az * 180 / Math.PI}); },
  fecha(f) { if (real) real.fecha(f); else E0.fecha = f; }
};
for (const k of ['techo', 'vista', 'entra', 'pad', 'gira', 'zoom', 'pide']) v[k] = (...a) => real && real[k](...a);
async function activa(fn) {
  if (v.estado.listo) return fn && fn();
  if (fn) luego = fn; if (pedido) return; pedido = true; poster.classList.add('cargando');
  const error = () => { poster.classList.add('fallo'); $('#carga-txt').textContent = 'Este dispositivo no pudo mostrar el modelo 3D. Abajo están los renders y los planos.'; };
  try {
    await new Promise(k => setTimeout(k, 60)); const {crea} = await import('./visor.js?v=6'); await new Promise(k => setTimeout(k, 30));
    real = crea(lienzo, {
      alProgreso: p => { $('#carga-bar').style.width = Math.round(p * 100) + '%'; if (p > .94) $('#carga-txt').textContent = 'Preparando luz y materiales'; },
      alCargar: err => { if (err) return error(); poster.classList.add('fuera'); lienzo.parentElement.classList.add('vivo'); const f = luego; luego = null; f && f(); },
      alCambiar: lee
    });
    window.RAICES = real; real.fecha(E0.fecha); real.hora(E0.hora); real.carga('raices.glb?v=2', 3187316);
  } catch (e) { console.error(e); error(); }
}
$('#abre3d').onclick = () => activa();
// cuando el modelo está a la vista, se adelanta solo la descarga (sin procesar nada)
if (!(navigator.connection && navigator.connection.saveData)) new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); for (const h of ['js/visor.js?v=6', 'js/entorno.js?v=5', 'js/three/build/three.module.min.js', 'raices.glb?v=2']) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = h; document.head.append(l); } }, {threshold: .4}).observe(lienzo);

{
  // sol
  const r = $('#sol-r'), play = $('#sol-play'); let corre = false, t = +r.value / 1000, ult = 0;
  const pon = () => { const a = orto(v.estado.fecha); v.hora(a + .35 + (24 - 2 * a - .7) * t); r.value = Math.round(t * 1000); };
  const paso = n => { if (!corre) return; t += Math.min(.05, (n - ult) / 1000) / 20; ult = n; if (t > 1) t = 0; pon(); requestAnimationFrame(paso); };
  const para = () => { corre = false; play.textContent = 'Mover el sol'; };
  play.onclick = () => { if (!v.estado.listo) return activa(() => play.onclick()); if (corre) return para(); corre = true; play.textContent = 'Pausa'; ult = performance.now(); requestAnimationFrame(paso); };
  r.oninput = () => { para(); t = r.value / 1000; pon(); };
  $$('[data-fecha]').forEach(b => b.onclick = () => { v.fecha(b.dataset.fecha); marca('fecha', b.dataset.fecha); pon(); });
  pon();

  // vistas y techo
  const techo = x => { v.techo(x); marca('techo', x); };
  function va(k) {
    const f = FICHAS[k]; ficha(k); if (!v.estado.listo) return activa(() => va(k));
   
    if (f.pos) {
      marca('vista', 'pie'); if (v.estado.techo !== 'puesto') techo('puesto');
      v.entra(f.pos, f.mira); pad.hidden = false; pista.textContent = 'Arrastra para mirar. Toca el piso para caminar ahí.';
    } else {
      const vista = k === 'maqueta' ? 'exterior' : k;
      marca('vista', k === 'planta' ? 'planta' : 'exterior');
      if (k === 'planta' && v.estado.techo === 'puesto') techo('oculto');
      if (k === 'fachada' && v.estado.techo !== 'puesto') techo('puesto');
      v.vista(vista); pad.hidden = true; pista.textContent = GIRA;
    }
  }
  $$('[data-vista]').forEach(b => b.onclick = () => va({exterior: 'maqueta', planta: 'planta', pie: 'estancia'}[b.dataset.vista]));
  $$('[data-techo]').forEach(b => b.onclick = () => activa(() => techo(b.dataset.techo)));
  $$('#lugares button').forEach(b => b.onclick = () => va(b.dataset.l));

  // recorrido automático: una secuencia de vistas con el sol en movimiento; cualquier toque lo detiene
  const PASOS = [
    {k: 'maqueta', dur: 4.5, techo: 'puesto', sol: [.1, .5], gira: .18, txt: 'La casa completa bajo el camino del sol'},
    {k: 'maqueta', dur: 3, techo: 'despiece', sol: [.5, .5], gira: .18, txt: 'Se levanta el techo: dos losas y tres domos'},
    {k: 'planta', dur: 4.5, techo: 'oculto', sol: [.28, .78], txt: 'Desde arriba: las manchas de luz son los domos'},
    {k: 'pasillo', dur: 3.5, sol: [.42, .56], gira: .08, txt: 'El pasillo bajo el domo 01, a mediodía'},
    {k: 'cocina', dur: 3, sol: [.5, .5], gira: -.10, txt: 'La cocina, en la parte vieja de la casa'},
    {k: 'comedor', dur: 2.5, sol: [.5, .5], gira: .06, txt: 'El comedor: más alto que ancho'},
    {k: 'estancia', dur: 3.5, sol: [.68, .86], gira: .08, txt: 'La estancia recibe el sol de la tarde'},
    {k: 'principal', dur: 2.5, sol: [.8, .8], gira: -.08, txt: 'La recámara principal, aparte'},
    {k: 'fachada', dur: 3, techo: 'puesto', sol: [.14, .3], txt: 'La fachada, con el sol de la mañana'}
  ];
  const bt = $('#tour'), tx = $('#tour-txt'); let turno = 0;
  const espera = (s, id, cada) => new Promise(ok => { const t0 = performance.now(); const f = n => { if (id !== turno) return ok(false); const k = Math.min(1, (n - t0) / 1000 / s); cada && cada(k); k < 1 ? requestAnimationFrame(f) : ok(true); }; requestAnimationFrame(f); });
  function alto(msg) { if (!bt.matches('[aria-pressed=true]')) return; turno++; v.gira(0); bt.setAttribute('aria-pressed', 'false'); bt.textContent = 'Ver recorrido automático'; if (msg) tx.textContent = msg; }
  async function recorre() {
    const id = ++turno; para(); bt.setAttribute('aria-pressed', 'true'); bt.textContent = 'Detener recorrido';
    for (let i = 0; i < PASOS.length; i++) {
      const p = PASOS[i]; v.gira(0); va(p.k); if (p.techo) techo(p.techo);
      tx.innerHTML = `<b>${i + 1} de ${PASOS.length}.</b> ${p.txt}`;
      t = p.sol[0]; pon();
      if (!await espera(QUIETO ? .3 : .9, id)) return;
      v.gira(QUIETO ? 0 : p.gira || 0);
      if (!await espera(p.dur, id, k => { if (p.sol[1] !== p.sol[0]) { t = p.sol[0] + (p.sol[1] - p.sol[0]) * k; pon(); } })) return;
    }
    v.gira(0); va('maqueta'); techo('puesto'); turno++; bt.setAttribute('aria-pressed', 'false'); bt.textContent = 'Repetir recorrido'; tx.textContent = 'Ahora muévela tú: gira la maqueta, entra a un espacio o cambia la hora.';
  }
  bt.onclick = () => bt.matches('[aria-pressed=true]') ? alto('Recorrido detenido. Sigue por tu cuenta o repítelo.') : activa(recorre);
  for (const e of ['pointerdown', 'wheel', 'keydown']) lienzo.addEventListener(e, () => alto('Recorrido detenido. Sigue por tu cuenta o repítelo.'), {passive: true});
  for (const s of ['[data-vista]', '[data-techo]', '#lugares button', '#sol-play', '#sol-r', '[data-fecha]', '[data-pad]']) $$(s).forEach(b => b.addEventListener('pointerdown', () => alto('Recorrido detenido. Sigue por tu cuenta o repítelo.')));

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
