// Diagramas interactivos de Sienna. Todos se dibujan en SVG a partir de las medidas del plano (datos.js).
(() => {
  const NS = 'http://www.w3.org/2000/svg', D = window.SIENNA;
  const el = (t, a = {}, p, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; p && p.appendChild(e); return e; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, suave = t => t * t * (3 - 2 * t);
  const tramo = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const CHICO = matchMedia('(max-width:699px)').matches; // en teléfono los diagramas anchos se reacomodan
  const oscurece = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

  // Control común: botón de reproducir + deslizador + pasos con texto. dibuja(t) recibe 0..1.
  function control(fig, dibuja, {dur = 9, inicio = 0} = {}) {
    const r = fig.querySelector('input[type=range]'), play = fig.querySelector('.play'), pasos = [...fig.querySelectorAll('.pasos button')];
    let t = inicio, corre = false, ult = 0;
    const pon = () => { if (r) r.value = Math.round(t * 1000); dibuja(t); let act = -1; pasos.forEach((b, i) => { if (t >= +b.dataset.t - .001) act = i; }); pasos.forEach((b, i) => b.setAttribute('aria-pressed', i === act)); };
    const paso = n => { if (!corre) return; t += Math.min(.05, (n - ult) / 1000) / dur; ult = n; if (t >= 1) { t = 1; para(); } pon(); corre && requestAnimationFrame(paso); };
    const para = () => { corre = false; if (play) play.textContent = t >= 1 ? 'Repetir' : 'Reproducir'; };
    if (play) play.onclick = () => { if (corre) return para(); if (t >= 1) t = 0; corre = true; play.textContent = 'Pausa'; ult = performance.now(); requestAnimationFrame(paso); };
    if (r) r.oninput = () => { para(); t = r.value / 1000; pon(); };
    pasos.forEach(b => b.onclick = () => { para(); t = +b.dataset.t; pon(); });
    pon();
    return {pon, va(x) { t = x; pon(); }, get t() { return t; }, anima(a, b, s = 1.6) { const t0 = performance.now(); const f = n => { const k = clamp((n - t0) / 1000 / s, 0, 1); t = lerp(a, b, suave(k)); pon(); k < 1 && requestAnimationFrame(f); }; matchMedia('(prefers-reduced-motion:reduce)').matches ? (t = b, pon()) : requestAnimationFrame(f); }};
  }

  // ---------- 1. Programa por niveles: isométrico que se separa
  function programa(fig, alElegir) {
    const svg = fig.querySelector('svg'), S = 21, C = .866, SE = .5;
    // vista desde la esquina surponiente: el oriente se aleja a la derecha y el norte a la izquierda
    const P = (x, y, h) => [((x + .5) - (14.6 - y)) * C * S, -((x + .5) + (14.6 - y)) * SE * S - h * S];
    const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    svg.setAttribute('viewBox', '-282 -764 826 786');
    const capas = {}; let sel = null, filtro = null, T = 0;
    const NIV = [{k: 'pb', n: 'Planta baja', sub: 'Negocio · +0.15 m', h: .15, alza: 0, cuartos: D.PB, alto: 1.1},
      {k: 'pa', n: 'Planta alta', sub: 'Casa · +3.40 m', h: 3.4, alza: 4.6, cuartos: D.PA, alto: 1.1},
      {k: 'az', n: 'Azotea', sub: 'Servicio · +6.65 m', h: 6.65, alza: 8.4, cuartos: [], alto: .5}];
    const caja = (g, x0, y0, x1, y1, h, alto, color, k = 1) => {
      const a = P(x0, y1, h), b = P(x1, y1, h), c = P(x1, y0, h), d = P(x0, y0, h), a2 = P(x0, y1, h + alto), b2 = P(x1, y1, h + alto), c2 = P(x1, y0, h + alto), d2 = P(x0, y0, h + alto);
      el('polygon', {points: pts([a, b, b2, a2]), fill: oscurece(color, .62 * k)}, g); // cara sur
      el('polygon', {points: pts([d, a, a2, d2]), fill: oscurece(color, .8 * k)}, g); // cara poniente
      return el('polygon', {points: pts([a2, b2, c2, d2]), fill: oscurece(color, k), stroke: '#0D0F0D', 'stroke-width': 1.1, 'stroke-linejoin': 'round'}, g);
    };
    for (const N of NIV) {
      const g = el('g', {class: 'niv'}, svg); capas[N.k] = {g, N, cuartos: []};
      // losa de apoyo
      const hb = N.h - .25, forma = N.k === 'pb' ? [[0, 13.6], [20, 13.6], [20, 0], [0, 0]] : [[0, 13.6], [7.48, 13.6], [7.48, 14.6], [20, 14.6], [20, 0], [-.5, 0], [-.5, 5.93], [0, 5.93]];
      el('polygon', {points: pts(forma.map(q => P(q[0], q[1], hb))), fill: '#1b1f1b', stroke: '#F3F1EB', 'stroke-opacity': .35, 'stroke-width': 1}, g);
      if (N.k === 'az') {
        caja(g, -.5, 0, 20, 5.93, hb, .5, '#dedad0', 1); caja(g, 0, 5.93, 20, 13.6, hb, .5, '#dedad0', 1); caja(g, 7.48, 13.6, 20, 14.6, hb, .5, '#dedad0', 1);
        el('polygon', {points: pts([[0, 13.6], [7.48, 13.6], [7.48, 14.6], [20, 14.6], [20, 0], [-.5, 0], [-.5, 5.93], [0, 5.93]].map(q => P(q[0], q[1], hb + .5))), fill: '#dedad0', stroke: '#0D0F0D', 'stroke-width': 1.1, 'stroke-linejoin': 'round'}, g);
        el('polygon', {points: pts([P(7.6, 4.4, N.h + .26), P(14.3, 4.4, N.h + .26), P(14.3, .2, N.h + .26), P(7.6, .2, N.h + .26)]), fill: '#0D0F0D', stroke: '#F3F1EB', 'stroke-opacity': .5}, g);
        caja(g, 15.9, 3.6, 20, 6, N.h + .25, 2.5, '#cfcabf', 1);
        const t = P(11, 2.3, N.h + .3); el('text', {x: t[0], y: t[1] + 4, class: 'iso-t', 'text-anchor': 'middle', fill: '#F3F1EB'}, g, 'vacío');
      }
      const orden = [...N.cuartos].sort((p, q) => (q[3] + (14.6 - q[6])) - (p[3] + (14.6 - p[6])) || q[3] - p[3]).reverse().sort((p, q) => ((q[5] + (14.6 - q[4]))) - ((p[5] + (14.6 - p[4]))));
      for (const c of orden) {
        const gg = el('g', {class: 'cuarto', tabindex: 0, role: 'button', 'aria-label': c[1]}, g), vacio = c[0] === 'vacio';
        const top = vacio ? el('polygon', {points: pts([P(c[3], c[6], N.h), P(c[5], c[6], N.h), P(c[5], c[4], N.h), P(c[3], c[4], N.h)]), fill: '#0D0F0D', stroke: D.USOS.agua.c, 'stroke-dasharray': '5 4', 'stroke-width': 1.4}, gg)
          : caja(gg, c[3] + .08, c[4] + .08, c[5] - .08, c[6] - .08, N.h, c[0] === 'alberca' ? .18 : N.alto, D.USOS[c[2]].c);
        const m = P((c[3] + c[5]) / 2, (c[4] + c[6]) / 2, N.h + (vacio ? 0 : c[0] === 'alberca' ? .18 : N.alto));
        const corto = {estac: 'Estacionamiento', nucleo: 'Escalera', cocineta: 'Cocineta', social: 'Estancia y comedor', recibidor: 'Recibidor', lavado: 'Lavado', cocina: 'Cocina', vacio: 'Vacío', visitas: 'Visitas', escserv: 'Esc. servicio', distribuidor: 'Distribuidor', bano: 'Baño', rec01: 'Rec. 01', rec02: 'Rec. 02', rec03: 'Rec. 03'}[c[0]] || c[1];
        el('text', {x: m[0], y: m[1] + 4, class: 'iso-t', 'text-anchor': 'middle', fill: vacio ? '#F3F1EB' : '#0D0F0D'}, gg, corto);
        const elige = () => { sel = sel === c[0] ? null : c[0]; pinta(); alElegir && alElegir(sel ? c : null, N); };
        gg.addEventListener('click', elige); gg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elige(); } });
        capas[N.k].cuartos.push({c, gg, top});
      }
      // rótulo del nivel
      const r = P(20.6, 14.6, N.h + .3); const gr = el('g', {class: 'iso-r'}, g); capas[N.k].rot = gr;
      el('line', {x1: r[0] - 6, y1: r[1], x2: r[0] + 26, y2: r[1], stroke: '#F3F1EB', 'stroke-opacity': .5}, gr);
      el('text', {x: r[0] + 32, y: r[1] - 2, class: 'iso-n', fill: '#F3F1EB'}, gr, N.n);
      el('text', {x: r[0] + 32, y: r[1] + 15, class: 'iso-s', fill: '#9DA39A'}, gr, N.sub);
    }
    function pinta() {
      for (const k in capas) for (const q of capas[k].cuartos) { const apagado = (filtro && q.c[2] !== filtro) || (sel && q.c[0] !== sel); q.gg.style.opacity = apagado ? .22 : 1; q.gg.classList.toggle('sel', sel === q.c[0]); }
    }
    const dibuja = t => { T = t; const k = suave(t); for (const q in capas) capas[q].g.setAttribute('transform', `translate(0 ${(-capas[q].N.alza * k * S).toFixed(1)})`); for (const q in capas) capas[q].rot.style.opacity = k; };
    const ctl = control(fig, dibuja, {dur: 3});
    return {ctl, filtra(u) { filtro = filtro === u ? null : u; sel = null; pinta(); return filtro; }, limpia() { sel = null; filtro = null; pinta(); }};
  }

  // ---------- 2. Recorridos: quién entra por dónde (dos plantas lado a lado)
  function recorridos(fig) {
    const svg = fig.querySelector('svg'), S = 30, DX = CHICO ? 0 : 24.5, DY = CHICO ? 17.6 : 0;
    svg.setAttribute('viewBox', CHICO ? '-62 -44 700 1050' : '-62 -44 1410 560');
    let N = 0; const X = (x, n) => (x + n * DX) * S, Y = y => (y + N * DY) * S;
    const rot = [];
    const planta = (n, cuartos, titulo, y1) => {
      const g = el('g', {}, svg); N = n;
      const forma = n ? [[0, 13.6], [7.48, 13.6], [7.48, 14.6], [20, 14.6], [20, 0], [-.5, 0], [-.5, 5.93], [0, 5.93]] : [[0, 13.6], [20, 13.6], [20, 0], [0, 0]];
      el('polygon', {points: forma.map(q => X(q[0], n) + ',' + Y(q[1])).join(' '), fill: '#fff', stroke: '#121412', 'stroke-width': 3, 'stroke-linejoin': 'round'}, g);
      for (const c of cuartos) {
        const agua = c[0] === 'alberca' || c[0] === 'vacio';
        el('rect', {x: X(c[3], n), y: Y(c[4]), width: (c[5] - c[3]) * S, height: (c[6] - c[4]) * S, fill: agua ? '#d9eef1' : c[2] === 'comercio' ? '#fbf1cf' : c[2] === 'paso' ? '#fff' : '#f3f1eb', stroke: '#121412', 'stroke-width': 1.3, 'stroke-dasharray': c[0] === 'vacio' ? '6 5' : null}, g);
        const nom = {nucleo: ['Escalera', 'principal'], cocineta: ['Cocineta', 'y estancia'], social: ['Estancia,', 'comedor y bar'], recibidor: ['Recibidor'], lavado: ['Lavado'], cocina: ['Cocina'], vacio: ['Vacío sobre', 'la alberca'], visitas: ['Rec. de visitas'], escserv: ['Escalera', 'de servicio'], distribuidor: ['Distribuidor'], rec01: ['Recámara 01'], rec02: ['Recámara 02'], rec03: ['Recámara 03'], estac: ['Estacionamiento']}[c[0]] || [c[1]];
        nom.forEach((s, i) => rot.push(el('text', {x: X((c[3] + c[5]) / 2, n), y: Y((c[4] + c[6]) / 2) + 5 + (i - (nom.length - 1) / 2) * 17, 'text-anchor': 'middle', class: 'pl-t'}, g, s)));
      }
      el('text', {x: X(n ? -.5 : 0, n), y: Y(0) - 16, class: 'pl-n'}, g, titulo);
    };
    planta(0, D.PB, 'Planta baja', 13.6); planta(1, D.PA, 'Planta alta', 14.6);
    // calles
    N = 0; el('text', {x: X(10, 0), y: Y(13.6) + 44, 'text-anchor': 'middle', class: 'pl-c'}, svg, 'Calle de los locales · parque enfrente');
    el('text', {x: -40, y: Y(6.8), 'text-anchor': 'middle', class: 'pl-c', transform: `rotate(-90 -40 ${Y(6.8)})`}, svg, 'Calle lateral');
    const RUTAS = [
      // clientes: de la banqueta a cada local, y del lado de la terraza
      {c: '#C98A0B', a: 0, b: .3, n: 0, p: [[17.9, 14.6], [17.9, 11]]}, {c: '#C98A0B', a: .04, b: .3, n: 0, p: [[13.7, 14.6], [13.7, 11]]}, {c: '#C98A0B', a: .08, b: .3, n: 0, p: [[9.55, 14.6], [9.55, 11]]}, {c: '#C98A0B', a: .12, b: .3, n: 0, p: [[4.8, 14.6], [4.8, 11.4]]},
      {c: '#C98A0B', a: .16, b: .34, n: 0, p: [[-1, 9.8], [1.05, 9.8], [3.6, 9.8]]},
      // familia: portón, corredor, escalera principal; arriba, recibidor y de ahí a lo social o a las recámaras
      {c: '#1F7A1E', a: .36, b: .56, n: 0, p: [[-1, 3], [4, 3], [7, 5.2], [9.6, 5.2], [9.6, 7]]}, {c: '#1F7A1E', a: .5, b: .62, n: 0, p: [[9.6, 5.2], [17.8, 5.2], [17.8, 3]]},
      {c: '#1F7A1E', a: .58, b: .72, n: 1, p: [[9.6, 7], [9.6, 8.9], [6, 8.9], [3.6, 10]]}, {c: '#1F7A1E', a: .62, b: .72, n: 1, p: [[6, 8.9], [5, 3.4]]},
      {c: '#1F7A1E', a: .66, b: .8, n: 1, p: [[9.6, 8.9], [13.7, 8.9], [13.7, 11.6]]}, {c: '#1F7A1E', a: .72, b: .8, n: 1, p: [[13.7, 8.9], [17.6, 8.2]]}, {c: '#1F7A1E', a: .72, b: .8, n: 1, p: [[13.7, 10.8], [17.6, 11.8]]}, {c: '#1F7A1E', a: .72, b: .8, n: 1, p: [[13.7, 10.8], [10, 11.8]]},
      // servicio: de la escalera principal a la de servicio, sin entrar a la casa
      {c: '#2A62B8', a: .82, b: 1, n: 1, p: [[9.6, 7], [11.2, 5.2], [15, 5.2], [17.9, 4.8]]}
    ].map(r => { N = r.n; const d = 'M' + r.p.map(p => X(p[0], r.n).toFixed(0) + ' ' + Y(p[1]).toFixed(0)).join('L'); const path = el('path', {d, fill: 'none', stroke: r.c, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, svg); const L = path.getTotalLength(); path.setAttribute('stroke-dasharray', L); const f = r.p[r.p.length - 1], e = r.p[r.p.length - 2], an = Math.atan2(f[1] - e[1], f[0] - e[0]) * 180 / Math.PI; const fl = el('polygon', {points: '-2,-9 14,0 -2,9', fill: r.c, transform: `translate(${X(f[0], r.n)} ${Y(f[1])}) rotate(${an})`}, svg); return {...r, path, L, fl}; });
    // marcas fijas: escalera que conecta las dos plantas y subida a azotea
    const marca = (x, y, n, t, c) => { N = n; const g = el('g', {}, svg); el('circle', {cx: X(x, n), cy: Y(y), r: 15, fill: c}, g); el('text', {x: X(x, n), y: Y(y) + 5, 'text-anchor': 'middle', class: 'pl-m'}, g, t); return g; };
    rot.forEach(t => svg.appendChild(t));
    const m1 = marca(9.6, 7, 0, '↑', '#1F7A1E'), m2 = marca(9.6, 7, 1, '↑', '#1F7A1E'), m3 = marca(17.9, 4.8, 1, 'Az', '#2A62B8');
    return control(fig, t => { for (const r of RUTAS) { const k = suave(tramo(t, r.a, r.b)); r.path.setAttribute('stroke-dashoffset', (r.L * (1 - k)).toFixed(1)); r.path.style.opacity = k > 0 ? 1 : 0; r.fl.style.opacity = k > .96 ? 1 : 0; } m1.style.opacity = t > .5 ? 1 : .18; m2.style.opacity = t > .56 ? 1 : .18; m3.style.opacity = t > .95 ? 1 : .18; }, {dur: 11, inicio: 1});
  }

  // ---------- 3. Sol en corte norte–sur
  function solCorte(fig) {
    const svg = fig.querySelector('svg'), S = 40, lee = fig.querySelector('.lee');
    svg.setAttribute('viewBox', CHICO ? '-195 -600 945 716' : '-300 -610 1220 730');
    const X = y => y * S, Z = z => -z * S, LAT = D.LAT * Math.PI / 180, GIRO = D.GIRO * Math.PI / 180, DECL = {jun: 23.44, equ: 0, dic: -23.44};
    let fecha = 'dic';
    const sol = h => { const Dc = DECL[fecha] * Math.PI / 180, H = (h - 12) * Math.PI / 12, alt = Math.asin(Math.sin(LAT) * Math.sin(Dc) + Math.cos(LAT) * Math.cos(Dc) * Math.cos(H)), az = Math.atan2(-Math.cos(Dc) * Math.sin(H), Math.sin(Dc) * Math.cos(LAT) - Math.cos(Dc) * Math.sin(LAT) * Math.cos(H)); return {alt, sur: Math.cos(alt) * Math.sin(az - GIRO), arr: Math.sin(alt)}; };
    const orto = () => 12 - Math.acos(-Math.tan(LAT) * Math.tan(DECL[fecha] * Math.PI / 180)) * 12 / Math.PI;
    const gL = el('g', {}, svg), gE = el('g', {}, svg), gS = el('g', {}, svg);
    const caja = (y0, z0, y1, z1, f = '#F3F1EB', p = gE) => el('rect', {x: X(Math.min(y0, y1)), y: Z(Math.max(z0, z1)), width: Math.abs(y1 - y0) * S, height: Math.abs(z1 - z0) * S, fill: f}, p);
    // terreno y alberca
    el('rect', {x: -300, y: Z(0), width: 1220, height: 120, fill: '#1b1f1b'}, gE);
    caja(.5, -1.2, 3.6, .15, '#2d7f8c'); el('text', {x: X(2.05), y: Z(-.62), class: 'co-t', 'text-anchor': 'middle', fill: '#dff4f6'}, gE, 'Alberca');
    // estructura: colindancia norte, losas, pretiles, muros
    caja(-.22, 0, 0, 7.15); caja(0, 0, 13.6, .15); caja(3.6, -1.2, 3.75, .15); caja(.35, -1.2, .5, .15);
    caja(4.43, 3.07, 14.6, 3.4); caja(4.43, 6.4, 14.6, 6.65); caja(14.45, 6.65, 14.6, 7.15); caja(4.43, 6.65, 4.58, 7.15); caja(0, 6.65, .15, 7.15);
    for (const y of [5.93, 8.08]) caja(y - .07, .15, y + .07, 3.07);
    caja(13.45, 2.95, 13.6, 3.07); // dintel de cortina
    for (const y of [5.93, 8.08, 9.73]) caja(y - .07, 3.4, y + .07, 6.4);
    caja(14.45, 3.4, 14.6, 4.3); caja(14.45, 5.9, 14.6, 6.4); // fachada alta con ventana
    caja(4.43, 3.4, 4.5, 4.4, '#F3F1EB'); // antepecho hacia el vacío
    el('line', {x1: X(14.52), y1: Z(4.3), x2: X(14.52), y2: Z(5.9), stroke: '#8FB4E8', 'stroke-width': 3}, gE);
    // arcos del corredor (abiertos al patio)
    el('path', {d: `M${X(4.43)} ${Z(.15)}V${Z(2.1)}A${.75 * S} ${.75 * S} 0 0 1 ${X(5.93)} ${Z(2.1)}`, fill: 'none', stroke: '#F3F1EB', 'stroke-width': 2, 'stroke-dasharray': '5 5', opacity: .6}, gE);
    const T = (y, z, t, a = 'middle', c = 'co-t') => el('text', {x: X(y), y: Z(z), class: c, 'text-anchor': a, fill: '#D8DBD4'}, gE, t);
    el('text', {x: X(5.18), y: Z(1.55), class: 'co-t', 'text-anchor': 'middle', fill: '#D8DBD4', transform: `rotate(-90 ${X(5.18)} ${Z(1.55)})`}, gE, 'Corredor').classList.add('co-m'); T(7, 1.3, 'Escalera', 'middle', 'co-t co-m'); T(10.85, 1.3, 'Local 03'); T(12.1, 4.75, 'Recámara 01'); T(8.9, 4.75, 'Pasillo', 'middle', 'co-t co-m'); T(7, 4.75, 'Recibidor', 'middle', 'co-s co-m'); T(2.2, 4.9, CHICO ? 'Patio' : 'Patio a doble altura'); T(2.2, 4.35, 'abierto al cielo', 'middle', 'co-s co-m');
    T(14.75, 2.55, CHICO ? 'Volado' : 'Volado de 1.00 m', 'start', 'co-s'); T(16.6, -.62, CHICO ? 'Calle' : 'Banqueta y calle', 'middle', 'co-s'); T(CHICO ? 1.6 : -.5, 7.45, 'Colindancia', 'end', 'co-s');
    for (const [n, z] of [['+0.15', .15], ['+3.40', 3.4], ['+6.65', 6.65]]) { el('line', {x1: X(-1.9), y1: Z(z), x2: X(-.35), y2: Z(z), stroke: '#9DA39A', 'stroke-width': 1, 'stroke-dasharray': '3 4'}, gE); T(-2, z - .09, n + ' m', 'end', 'co-s'); }
    el('text', {x: X(-6.8), y: Z(-1.9), class: 'co-s', fill: '#9DA39A'}, gE, '← NORTE').classList.add('co-m'); el('text', {x: X(CHICO ? 18.4 : 22.3), y: Z(-1.9), class: 'co-s', fill: '#9DA39A', 'text-anchor': 'end'}, gE, 'SUR →');
    const RS = CHICO ? 520 : 560, astro = el('circle', {r: 17, fill: '#ffc21a'}, gS), halo = el('circle', {r: 28, fill: '#ffc21a', opacity: .3}, gS);
    const arco = el('path', {fill: 'none', stroke: '#ffc21a', 'stroke-width': 1.5, 'stroke-dasharray': '2 7', opacity: .7}, gS);
    const haz = pts => el('polygon', {points: pts.map(p => X(p[0]).toFixed(1) + ',' + Z(p[1]).toFixed(1)).join(' '), fill: '#ffc21a', opacity: .3}, gL);
    const mancha = (y0, z0, y1, z1) => el('line', {x1: X(y0), y1: Z(z0), x2: X(y1), y2: Z(z1), stroke: '#ffc21a', 'stroke-width': 7, 'stroke-linecap': 'round'}, gL);
    function dibuja(t) {
      const a = orto(), h = a + .4 + (24 - 2 * a - .8) * t, s = sol(h); gL.replaceChildren();
      // trayectoria aparente en el plano del corte
      let d = ''; for (let i = 0; i <= 40; i++) { const q = sol(a + (24 - 2 * a) * i / 40), b = Math.atan2(q.arr, q.sur); d += (i ? 'L' : 'M') + (X(7.3) + Math.cos(b) * RS).toFixed(0) + ' ' + (Z(0) - Math.sin(b) * RS).toFixed(0); } arco.setAttribute('d', d);
      const b = Math.atan2(s.arr, s.sur), cx = X(7.3) + Math.cos(b) * RS, cy = Z(0) - Math.sin(b) * RS;
      const rayo = (y, z) => el('line', {x1: X(y), y1: Z(z), x2: X(y) + Math.cos(b) * 900, y2: Z(z) - Math.sin(b) * 900, stroke: '#ffc21a', 'stroke-width': 1.5, 'stroke-dasharray': '6 7', opacity: .75}, gL); astro.setAttribute('cx', cx); astro.setAttribute('cy', cy); halo.setAttribute('cx', cx); halo.setAttribute('cy', cy);
      const tan = s.arr / Math.max(1e-4, Math.abs(s.sur)), delSur = s.sur > .02, delNorte = s.sur < -.02; let rec = 0, loc = 0, pat = 0;
      if (delSur) {
        // recámara: ventana con antepecho a 0.90 m y cerramiento a 2.50 m
        const yh = Math.max(9.8, 14.45 - 2.5 / tan), ys = Math.max(9.8, 14.45 - .9 / tan); if (ys > yh + .02) { haz([[14.45, 4.3], [14.45, 5.9], [yh, 3.4], [ys, 3.4]]); mancha(yh, 3.4, ys, 3.4); rec = 14.45 - yh; }
        else if (14.45 - .9 / tan < 9.8) { const zw0 = 3.4 + .9 - (14.45 - 9.8) * tan + 0, zw1 = Math.min(6.4, 5.9 - (14.45 - 9.8) * tan); if (zw1 > 3.4) { haz([[14.45, 4.3], [14.45, 5.9], [9.8, Math.max(3.4, zw1)], [9.8, Math.max(3.4, zw0)]]); mancha(9.8, Math.max(3.4, zw0), 9.8, Math.max(3.4, zw1)); rec = 4.65; } }
        // local: el volado de 1.00 m recorta el sol de la cortina
        const zt = Math.min(2.95, 3.07 - 1 * tan); if (zt > .2) { const yf = Math.max(8.15, 13.6 - (zt - .15) / tan); haz([[13.6, .15], [13.6, zt], [yf, .15]]); mancha(yf, .15, 13.6, .15); loc = 13.6 - yf; }
        // patio: el sol salva el pretil sur del vacío
        const yr = 4.43 - 7 / tan; if (yr > .1) { haz([[.15, 7.15], [4.43, 7.15], [yr, .15], [0, .15], [0, 7.15]]); mancha(0, .15, yr, .15); pat = yr; } else { const zw = 7.15 - 4.43 * tan; if (zw < 7.1) { haz([[.15, 7.15], [4.43, 7.15], [0, Math.max(.15, zw)]]); mancha(0, Math.max(.15, zw), 0, 7.1); } }
        // fachada: rayos que llegan
        rayo(14.6, 5.1); rayo(14.6, 3.07); rayo(4.43, 7.15);
      } else if (delNorte) {
        const yn = .15 + 7 / tan, yz = Math.min(5.9, 4.43 + 2.92 / tan); if (yn < yz) { haz([[.15, 7.15], [4.43, 7.15], [4.43, 3.07], [yz, .15], [yn, .15]]); mancha(Math.max(yn, 0), .15, yz, .15); pat = Math.min(4.43, yz) - yn; } rayo(.15, 7.15); rayo(4.43, 7.15);
      }
      const hh = Math.floor(h), mm = Math.floor((h - hh) * 60), alt = Math.round(s.alt * 180 / Math.PI);
      lee.innerHTML = `<b>${hh}:${String(mm).padStart(2, '0')} h</b> · sol a ${alt}° de altura, ${delSur ? 'del lado de la calle (sur)' : delNorte ? 'del lado del patio (norte)' : 'sobre el eje de la casa'}.<br>` +
        (delSur ? `Recámara: <b>${rec > .05 ? rec.toFixed(1) + ' m' : 'sin sol directo'}</b> · Local: <b>${loc > .05 ? loc.toFixed(1) + ' m' : 'en sombra bajo el volado'}</b> · Patio: <b>${pat > .1 ? 'sol en el piso' : 'sol en el muro'}</b>` : delNorte ? `Fachada de la calle en sombra. Patio: <b>${pat > .1 ? pat.toFixed(1) + ' m de sol en el piso' : 'sin sol directo'}</b>` : '');
    }
    const ctl = control(fig, dibuja, {dur: 12, inicio: .5});
    fig.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { fecha = b.dataset.f; fig.querySelectorAll('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); ctl.pon(); });
    fig.querySelector(`[data-f="${fecha}"]`)?.setAttribute('aria-pressed', 'true');
    return ctl;
  }

  // ---------- 4. Instalaciones por capas sobre un alzado esquemático
  function capas(fig, alCambiar) {
    const svg = fig.querySelector('svg'); svg.setAttribute('viewBox', '-70 -350 940 500');
    const S = 36, X = x => x * S, Z = z => -z * S;
    const gB = el('g', {}, svg), g = {};
    const r = (x0, z0, x1, z1, a = {}, p = gB) => el('rect', {x: X(x0), y: Z(z1), width: (x1 - x0) * S, height: (z1 - z0) * S, ...a}, p);
    // silueta: cuatro locales abajo, casa arriba, cubo de azotea, cisterna bajo tierra
    el('rect', {x: -70, y: 0, width: 940, height: 150, fill: '#e6e2d8'}, gB);
    r(0, .15, 20, 3.07, {fill: '#fff', stroke: '#121412', 'stroke-width': 2}); r(-.5, 3.07, 20, 6.65, {fill: '#fff', stroke: '#121412', 'stroke-width': 2}); r(-.5, 6.65, 20, 7.15, {fill: '#f3f1eb', stroke: '#121412', 'stroke-width': 1.5}); r(15.8, 7.15, 20, 9.4, {fill: '#fff', stroke: '#121412', 'stroke-width': 2});
    for (const x of [2.08, 7.48, 11.63, 15.78]) el('line', {x1: X(x), y1: Z(.15), x2: X(x), y2: Z(3.07), stroke: '#121412', 'stroke-width': 1.5}, gB);
    const T = (x, z, t, c = 'ca-t', a = 'middle', p = gB) => el('text', {x: X(x), y: Z(z), class: c, 'text-anchor': a}, p, t);
    CHICO || T(1.04, 1.5, 'Terraza', 'ca-s'); T(4.78, 1.5, 'Local 04'); T(9.55, 1.5, 'Local 03'); T(13.7, 1.5, 'Local 02'); T(17.9, 1.5, 'Local 01'); T(9.5, 5.1, 'Casa · planta alta'); T(9.5, 6.82, 'Azotea', 'ca-s'); T(17.9, 8.2, 'Cubo', 'ca-s');
    const capa = k => (g[k] = el('g', {class: 'capa'}, svg));
    const linea = (p, pts, c, a = {}) => el('path', {d: 'M' + pts.map(q => X(q[0]).toFixed(0) + ' ' + Z(q[1]).toFixed(0)).join('L'), fill: 'none', stroke: c, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', class: 'flujo', ...a}, p);
    const nodo = (p, x, z, t, c, w = 3.4) => { if (CHICO) w *= 1.5; const a = CHICO ? .62 : .42; r(x - w / 2, z - a, x + w / 2, z + a, {fill: c, rx: 8}, p); el('text', {x: X(x), y: Z(z) + (CHICO ? 8 : 5), class: 'ca-n', 'text-anchor': 'middle'}, p, t); };
    // agua
    { const p = capa('agua'), c = '#1b7f93';
      r(3, -3.1, 9, -.5, {fill: '#cfe9ee', stroke: c, 'stroke-width': 2, rx: 6}, p); T(6, -1.55, 'Cisterna', 'ca-t', 'middle', p); T(6, -2.25, '20,000 L', 'ca-s', 'middle', p);
      linea(p, [[-1.6, -.3], [1.2, -.3], [1.2, -1.6], [3, -1.6]], c); T(-1.7, -.75, 'Toma 19 mm', 'ca-s', 'start', p);
      linea(p, [[9, -1.6], [10.9, -1.6]], c); nodo(p, 12.4, -1.6, 'Bomba 2 HP', c, 3);
      linea(p, [[13.9, -1.6], [15.78, -1.6], [15.78, 8], [13.6, 8]], c); nodo(p, 11.5, 8, 'Tinacos 1,100 L', c, 4.2);
      linea(p, [[9.4, 8], [7, 8], [7, 2.7]], c); linea(p, [[3.8, 2.7], [18.9, 2.7]], c);
      for (const x of [3.8, 8.6, 12.7, 18.9]) linea(p, [[x, 2.7], [x, 2.15]], c);
      CHICO || T(10, -3.6, 'El agua sube una vez con la bomba y baja sola, por gravedad, a la casa y a cada local', 'ca-s', 'middle', p); }
    // drenaje
    { const p = capa('drenaje'), c = '#6b4a2b';
      for (const x of [3.4, 8.6, 12.7, 16.9]) linea(p, [[x, 6.65], [x, -.55]], c);
      linea(p, [[3.4, -.55], [16.9, -.89], [22.4, -1.0]], c); for (const x of [3.4, 8.6, 12.7, 16.9]) r(x - .45, -1.25, x + .45, -.45, {fill: '#efe3d3', stroke: c, 'stroke-width': 2}, p);
      T(22.5, -.55, 'A la red', 'ca-s', 'end', p); CHICO || T(10, -3.6, 'Registros de 40 × 60 cm · pendiente mínima de 2 %', 'ca-s', 'middle', p); CHICO || T(10, 7.5, 'Bajadas pluviales y sanitarias de 4 pulgadas', 'ca-s', 'middle', p); }
    // luz
    { const p = capa('luz'), c = '#C98A0B';
      linea(p, [[-1.6, 4.2], [-1.1, 4.2], [-1.1, .9], [-.2, .9]], c); T(-1.75, CHICO ? 5.6 : 4.6, 'Acometida', 'ca-s', 'start', p); nodo(p, .8, .9, 'Medición', c, 2.2);
      linea(p, [[.8, .48], [.8, -.4], [17.9, -.4]], c); for (const x of [4.78, 9.55, 13.7, 17.9]) { linea(p, [[x, -.4], [x, .55]], c); nodo(p, x, CHICO ? .78 : .95, 'QO-02', c, 1.9); }
      linea(p, [[1.9, .9], [2.7, .9], [2.7, 4.2]], c); nodo(p, 2.7, 4.6, 'QO-06 · PA', c, 3); linea(p, [[.8, -.4], [.8, -1.1], [20.6, -1.1], [20.6, 2.2], [19.6, 2.2]], c, {'stroke-dasharray': '2 9'}); nodo(p, 18.3, 2.5, 'QO-06 · PB', c, 3);
      CHICO || T(10, -3.6, 'Cada local con su tablero y sus circuitos; la casa, con un tablero por planta', 'ca-s', 'middle', p); }
    // gas
    { const p = capa('gas'), c = '#B33A2B';
      r(10.3, 7.2, 13.9, 8.3, {fill: '#f6dcd6', stroke: c, 'stroke-width': 2, rx: 18}, p); T(12.1, 7.6, 'Tanque 500 L', 'ca-n2', 'middle', p);
      linea(p, [[10.3, 7.75], [9.3, 7.75]], c); nodo(p, 8.2, 7.75, 'Regulador', c, CHICO ? 2.7 : 2.3); linea(p, [[7.05, 7.75], [5, 7.75], [5, 5.9]], c); nodo(p, 5, 5.5, 'Estufa', c, 1.9);
      linea(p, [[5, 7.75], [1.2, 7.75], [1.2, 5.9]], c); nodo(p, 1.4, 5.5, 'Calentador', c, 2.7);
      CHICO || T(10, -3.6, 'Tubería flexible CSST de acero inoxidable, con válvula antes de cada aparato', 'ca-s', 'middle', p); }
    const pon = k => { for (const q in g) g[q].style.display = q === k ? '' : 'none'; fig.querySelectorAll('[data-capa]').forEach(b => b.setAttribute('aria-pressed', b.dataset.capa === k)); alCambiar && alCambiar(k); };
    fig.querySelectorAll('[data-capa]').forEach(b => b.onclick = () => pon(b.dataset.capa)); pon('agua');
    return {pon};
  }

  window.SIENNA_DIA = {programa, recorridos, solCorte, capas, control};
})();
