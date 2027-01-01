// Página de Sienna: portada, aparición al hacer scroll, subnavegación, diagramas, galería y fachada con puntos.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const D = window.SIENNA, DIA = window.SIENNA_DIA, QUIETO = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // ---- aparición
  const ver = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('ya'); ver.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px', threshold: .08});
  $$('.rv').forEach(e => ver.observe(e));

  // ---- portada: tres vistas que se relevan, cifras que cuentan y un paralaje leve
  { const imgs = $$('.port-f img'), btns = $$('.port-p button'); let i = 0, reloj = null;
    const pon = n => { i = (n + imgs.length) % imgs.length; imgs.forEach((m, k) => m.classList.toggle('on', k === i)); btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
    const anda = () => { clearInterval(reloj); if (!QUIETO) reloj = setInterval(() => document.hidden || pon(i + 1), 6500); };
    btns.forEach((b, k) => b.onclick = () => { pon(k); anda(); }); anda();
    $$('.cifras b[data-n]').forEach(b => { const n = +b.dataset.n; if (QUIETO || n < 10) return; const t0 = performance.now() + 700; const f = t => { const k = Math.min(1, Math.max(0, (t - t0) / 1300)), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(n * e); k < 1 && requestAnimationFrame(f); }; b.textContent = '0'; requestAnimationFrame(f); });
  }

  // ---- subnavegación: sección activa y avance de lectura
  { const enl = $$('#sub-nav a'), secs = enl.map(a => $(a.getAttribute('href'))), port = $('#portada'); let tic = false;
    const mide = () => { tic = false; const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
      $('#sub-nav').style.setProperty('--av', h > 0 ? Math.min(1, y / h).toFixed(4) : 0);
      if (!QUIETO && y < innerHeight) port.style.setProperty('--sc', (y / innerHeight).toFixed(3));
      let act = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .4) act = i; });
      enl.forEach((a, i) => { if (i === act) { if (!a.hasAttribute('aria-current')) { a.setAttribute('aria-current', 'true'); const c = a.closest('nav,div,ul'); c.scrollWidth > c.clientWidth && c.scrollTo({left: a.offsetLeft - (c.clientWidth - a.offsetWidth) / 2, behavior: QUIETO ? 'auto' : 'smooth'}); } } else a.removeAttribute('aria-current'); }); };
    addEventListener('scroll', () => { if (!tic) { tic = true; requestAnimationFrame(mide); } }, {passive: true}); mide();
  }

  // ---- tres niveles: isométrico con filtro por uso
  { const fig = $('#d-prog'), info = $('#prog-info'), usos = $('#usos');
    usos.innerHTML = Object.entries(D.USOS).map(([k, u]) => `<button type="button" data-uso="${k}" aria-pressed="false"><i style="background:${u.c}"></i>${u.n}</button>`).join('');
    const base = info.innerHTML;
    const prog = DIA.programa(fig, (c, N) => { info.innerHTML = c ? `<p class="et"><i style="background:${D.USOS[c[2]].c}"></i>${N.n} · ${D.USOS[c[2]].n}</p><h3>${c[1]}</h3><p class="med">${c[7]}</p><p>${c[8]}</p>` : base; });
    $$('button', usos).forEach(b => b.onclick = () => { const f = prog.filtra(b.dataset.uso); $$('button', usos).forEach(x => x.setAttribute('aria-pressed', x.dataset.uso === f)); info.innerHTML = f ? `<p class="et"><i style="background:${D.USOS[f].c}"></i>${D.USOS[f].n}</p><h3>${{comercio: 'Lo que da a la calle', social: 'Donde se convive', descanso: 'Donde se duerme', agua: 'Aire, agua y luz', servicio: 'Lo que hace funcionar todo', paso: 'Por donde se llega'}[f]}</h3><p>${{comercio: 'Cuatro locales en planta baja. Todos abren directo a la banqueta y ninguno comparte acceso con la casa.', social: 'Cocineta y estancia junto a la alberca, abajo. Estancia, comedor, bar y cocina en la esquina, arriba.', descanso: 'Cuatro recámaras en planta alta, separadas del área social por el distribuidor.', agua: 'La alberca en un patio a doble altura y la terraza hacia la calle lateral.', servicio: 'Estacionamiento para dos autos, lavado con alacena y un baño completo para las recámaras.', paso: 'Corredor, escalera principal, recibidor, distribuidor y la escalera de servicio a la azotea.'}[f]}</p>` : base; });
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); prog.ctl.anima(0, 1, 2.2); } }, {threshold: .35}).observe(fig);
  }

  // ---- cómo funciona: pestañas con dibujo diferido
  { const hechos = {};
    const INS = {
      agua: ['Una sola subida, todo baja por gravedad', 'La toma llena una cisterna de 20,000 litros. Una bomba de 2 HP sube el agua a los tinacos de la azotea y de ahí baja a la casa y a los locales.', [['Dotación de la casa', '750 L al día'], ['Dotación por local', '1,500 L al día'], ['Tubería', 'Polipropileno termofusionado, 19 y 13 mm']]],
      drenaje: ['Todo baja con pendiente de 2 %', 'Aguas negras, jabonosas y de lluvia bajan hasta los registros de planta baja. La azotea conduce la lluvia a las bajadas para que no se encharque.', [['Bajadas', '4 pulgadas, con codo de 45° al pie'], ['Registros', '40 × 60 cm, con tapa visible'], ['Prueba', 'De hermeticidad antes de cubrir']]],
      luz: ['Un tablero por local', 'Cada local tiene su tablero y dos circuitos, con protecciones independientes. La casa lleva un tablero por planta, con circuitos aparte para cocina, lavado, bomba y tiras LED.', [['Locales', 'Tablero QO-02 en cada uno'], ['Casa', 'Tablero QO-06 por planta'], ['Fachada', 'Arbotantes, plafones y tira LED']]],
      gas: ['Del tanque a cada aparato', 'Un tanque estacionario de 500 litros alimenta estufa y calentador con tubería flexible de acero inoxidable. Cada aparato tiene su válvula, visible y al alcance.', [['Sistema', 'CSST, sin soldaduras'], ['Control', 'Regulador, medidor y válvula general'], ['Prueba', 'De hermeticidad con aire o gas inerte']]]
    };
    function abre(k) {
      if (k === 'luz' && !hechos.luz) hechos.luz = DIA.solCorte($('#d-sol'));
      if (k === 'rec') { if (!hechos.rec) hechos.rec = DIA.recorridos($('#d-rec')); hechos.rec.anima(0, 1, 6); }
      if (k === 'are' && !hechos.are) { hechos.are = 1; areas('pb'); }
      if (k === 'ins' && !hechos.ins) hechos.ins = DIA.capas($('#d-ins'), c => { const [t, p, d] = INS[c]; $('#ins-txt').innerHTML = `<p>${p}</p><dl>${d.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`; $('#d-ins h3').textContent = t; });
    }
    const tabs = $$('[role=tab]');
    const elige = t => { tabs.forEach(x => { const s = x === t; x.setAttribute('aria-selected', s); x.tabIndex = s ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !s; }); abre(t.id.slice(2)); };
    tabs.forEach((t, i) => { t.onclick = () => elige(t); t.onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); elige(n); } }; });
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); abre('luz'); } }, {rootMargin: '300px'}).observe($('#p-luz'));

    function areas(niv) {
      const L = (niv === 'pb' ? D.PB : D.PA).filter(c => c[0] !== 'vacio'), max = Math.max(...L.map(D.area));
      $('#bar').innerHTML = [...L].sort((a, b) => D.area(b) - D.area(a)).map((c, i) => `<button type="button" title="${c[8]}"><span>${c[1]}</span><i style="width:${(D.area(c) / max * 100).toFixed(0)}%;background:${D.USOS[c[2]].c};animation-delay:${i * 40}ms"></i><span>${c[7].replace(' la escalera', '').replace(' de espejo', '')}</span></button>`).join('');
      $$('[data-an]').forEach(b => b.setAttribute('aria-pressed', b.dataset.an === niv)); $$('.p3').forEach(f => f.classList.toggle('off', f.dataset.niv !== niv));
    }
    $$('[data-an]').forEach(b => b.onclick = () => areas(b.dataset.an)); $$('.p3').forEach(f => f.onclick = () => areas(f.dataset.niv));
  }

  // ---- fachada con puntos
  { const fig = $('#fach'), info = $('#fach-info');
    const P = [[36, 33, 'Porcelanato beige', 'Gran formato sobre el portón. Es el paño liso de la fachada: da un fondo tranquilo a la piedra.'], [26.6, 44, 'Tira de luz LED', 'Una línea vertical empotrada en el porcelanato. De noche marca el acceso sin deslumbrar.'], [63, 46, 'Piedra Galarza blanca', 'Sillares en formatos grandes entre las ventanas. Es lo que le da peso y textura al volumen de arriba.'], [58.6, 37, 'Alucobond negro', 'Remata arriba y abajo cada ventana alta. El contraste alarga los vanos y ordena la fachada.'], [30, 69, 'Portón tipo madera', 'Herrería con acabado tipo madera, de 5.70 m. Es la entrada de la casa y del estacionamiento.'], [66.5, 71, 'Herrería negra', 'Reja y barandales de la terraza, según diseño, en negro mate.'], [54, 79, 'Jardineras de piedra', 'El mismo sillar de arriba baja a las jardineras: la terraza queda protegida y con verde.'], [54.6, 65.5, 'Lámparas de plafón', 'Cuelgan sobre la terraza. Junto con los arbotantes, dan la luz cálida de la fachada.']];
    const ver = i => { $$('.pin', fig).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); info.innerHTML = `<p class="et">${i + 1} de ${P.length} · Fachada de acceso</p><h3>${P[i][2]}</h3><p>${P[i][3]}</p><ol>${P.map((p, k) => `<li><button type="button" data-k="${k}" aria-pressed="${k === i}">${k + 1}</button></li>`).join('')}</ol>`; $$('[data-k]', info).forEach(b => b.onclick = () => ver(+b.dataset.k)); };
    P.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.style.left = p[0] + '%'; b.style.top = p[1] + '%'; b.style.animationDelay = (i * .3) + 's'; b.textContent = i + 1; b.setAttribute('aria-label', p[2]); b.onclick = () => ver(i); fig.appendChild(b); });
    ver(2);
  }

  // ---- galería: abre cualquier imagen y permite pasar a la siguiente
  { const lupa = $('#lupa'), img = $('img', lupa), pie = $('p', lupa); let grupo = [], i = 0;
    const pon = n => { i = (n + grupo.length) % grupo.length; const b = grupo[i]; img.src = b.dataset.img; img.alt = $('img', b).alt; pie.textContent = `${$('span', b).textContent} · ${i + 1} de ${grupo.length}`; img.style.animation = 'none'; img.offsetWidth; img.style.animation = ''; };
    $$('.tira').forEach(t => { const bs = $$('button', t); bs.forEach((b, k) => b.onclick = () => { grupo = bs; pon(k); lupa.showModal(); }); });
    $('#lupa-x').onclick = () => lupa.close(); $('#lupa-a').onclick = () => pon(i - 1); $('#lupa-s').onclick = () => pon(i + 1);
    lupa.addEventListener('click', e => { if (e.target === lupa) lupa.close(); });
    lupa.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') pon(i - 1); if (e.key === 'ArrowRight') pon(i + 1); });
    let x0 = null; lupa.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive: true}); lupa.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50) pon(i + (d < 0 ? 1 : -1)); });
  }

  // ---- compartir
  { const b = $('#compartir'); b.onclick = async () => { const d = {title: document.title, text: 'Sienna: negocio abajo, casa arriba. Recórrelo en 3D.', url: location.href.split('#')[0]}; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); b.textContent = 'Enlace copiado'; setTimeout(() => { b.textContent = 'Compartir este proyecto'; }, 2200); } } catch (e) {} }; }
})();
