(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = n => n.toLocaleString('es-MX');
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const el = (tag, attrs = {}, html = '') => {
    const e = document.createElement(tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    e.innerHTML = html;
    return e;
  };
  const goTo = id => { const t = document.getElementById(id); if (t) t.scrollIntoView({ behavior: 'smooth' }); };

  /* ---------- tooltip ---------- */
  const tip = $('#tip');
  function showTip(text, x, y) {
    tip.textContent = text; tip.hidden = false;
    const w = tip.offsetWidth;
    tip.style.left = Math.min(x + 14, innerWidth - w - 10) + 'px';
    tip.style.top = (y + 16) + 'px';
  }
  const hideTip = () => { tip.hidden = true; };
  function addTip(node, text) {
    node.addEventListener('mousemove', e => showTip(text, e.clientX, e.clientY));
    node.addEventListener('mouseleave', hideTip);
    node.addEventListener('focus', () => { const r = node.getBoundingClientRect(); showTip(text, r.left + 20, r.top); });
    node.addEventListener('blur', hideTip);
  }

  /* ---------- gráfica de barras ---------- */
  function bars(box, items, opts = {}) {
    box.innerHTML = '';
    const max = opts.max || Math.max(...items.map(i => i.max || i.v));
    items.forEach(i => {
      const b = el('div', { class: 'bar', tabindex: '0' });
      b.innerHTML = `<div class="row"><span>${i.l}</span><b>${i.d || fmt(i.v)}</b></div><div class="track"></div>`;
      const f = el('div', { class: 'fill' + (i.min != null ? ' range' : '') });
      if (i.min != null) { f.style.setProperty('--x', (i.min / max * 100) + '%'); f.style.setProperty('--w', ((i.max - i.min) / max * 100) + '%'); }
      else f.style.setProperty('--w', (i.v / max * 100) + '%');
      $('.track', b).appendChild(f);
      let t = `${i.l}: ${i.d || fmt(i.v)}${opts.unit ? ' ' + opts.unit : ''}`;
      if (i.v && opts.total) t += ` (${Math.round(i.v / opts.total * 100)} % de lo que muestra la gráfica)`;
      if (i.note) t += `. ${i.note}`;
      addTip(b, t);
      box.appendChild(b);
    });
  }

  function seg(id, onChange) {
    const box = $(id);
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', box).forEach(x => x.setAttribute('aria-pressed', x === b));
      onChange(b.dataset.k);
    });
  }

  /* ---------- cifras ---------- */
  function renderKpis() {
    const k = $('#kpis');
    DATA.kpis.forEach(x => {
      const b = el('button', { class: 'kpi', type: 'button' }, `<b>${x.n}</b><span>${x.t}</span>`);
      b.addEventListener('click', () => goTo(x.to));
      k.appendChild(b);
    });
    bars($('#chart-years'), DATA.years, { unit: 't' });
  }

  function renderLlegada(k) {
    const list = k === 'mes' ? DATA.meses : DATA.municipios;
    const total = list.reduce((a, b) => a + b.v, 0);
    bars($('#chart-llegada'), list, { unit: 't', total });
    $('#chart-llegada').classList.toggle('alt2', k === 'mun');
    $('#src-llegada').textContent = (k === 'mes'
      ? 'Toneladas recogidas de junio a octubre de 2025. '
      : 'Los cinco municipios con más sargazo en la temporada 2025. ') + 'Fuente: Gobierno de Quintana Roo / SEMAR.';
  }

  /* ---------- riesgos ---------- */
  function renderRiesgos() {
    const ol = $('#steps'), det = $('#step-detail');
    const pick = i => {
      $$('button', ol).forEach((b, j) => b.setAttribute('aria-pressed', i === j));
      det.innerHTML = `<b>${DATA.pasos[i].t}.</b> ${DATA.pasos[i].d}`;
    };
    DATA.pasos.forEach((p, i) => {
      const li = el('li'); const b = el('button', { type: 'button', 'aria-pressed': 'false' }, p.t);
      b.addEventListener('click', () => pick(i)); li.appendChild(b); ol.appendChild(li);
    });
    pick(0);
    const rc = $('#risk-cards');
    DATA.riesgos.forEach(r => rc.appendChild(el('details', { class: 'risk' }, `<summary>${r.t}</summary><p>${r.d}</p>`)));
  }

  function renderBiogas(k) {
    const items = k === 'todo' ? DATA.biogas : DATA.biogas.filter(x => x.g === k);
    bars($('#chart-biogas'), items, { max: 380, unit: 'litros de metano por kg' });
  }

  /* ---------- usos ---------- */
  let tema = 'Todos';
  function renderUsos() {
    const list = DATA.usos.filter(u => tema === 'Todos' || u.tema === tema);
    const box = $('#uses'); box.innerHTML = '';
    list.forEach(u => box.appendChild(el('article', { class: 'use', 'data-t': u.tema },
      `<div class="band"></div><div class="body"><div class="badges"><span class="badge">${u.tema}</span><span class="badge">${u.e}</span>${u.riesgo ? '<span class="badge r">Ojo: arsénico</span>' : ''}</div><h3>${u.t}</h3><p>${u.d}</p></div>`)));
    $('#uses-count').textContent = `${list.length} de ${DATA.usos.length} formas de aprovecharlo`;
  }
  function setupUsos() {
    const temas = ['Todos', ...new Set(DATA.usos.map(u => u.tema))];
    const box = $('#chips');
    temas.forEach(t => {
      const b = el('button', { class: 'chip', type: 'button', 'aria-pressed': t === 'Todos' }, t);
      b.addEventListener('click', () => { tema = t; $$('.chip', box).forEach(x => x.setAttribute('aria-pressed', x === b)); renderUsos(); });
      box.appendChild(b);
    });
    renderUsos();
  }

  /* ---------- qué se hace ---------- */
  function renderAcciones() {
    const box = $('#acc');
    DATA.acciones.forEach(a => box.appendChild(el('article', { class: 'info' }, `<h3>${a.t}</h3><p>${a.d}</p>`)));
  }

  /* ---------- preguntas y glosario con búsqueda ---------- */
  function renderFaq(q) {
    const n = norm(q.trim());
    const words = n.split(/\s+/).filter(Boolean);
    const hit = txt => !words.length || words.every(w => norm(txt).includes(w));
    const faq = DATA.faq.filter(f => hit(f.q + ' ' + f.a + ' ' + f.k));
    const gl = DATA.glosario.filter(g => hit(g.t + ' ' + g.d));
    const fb = $('#faq'); fb.innerHTML = '';
    faq.forEach((f, i) => {
      const cites = [...(f.r || [])].sort((a, b) => refNum(a) - refNum(b)).map(id => `<a href="#ref-${id}">[${refNum(id)}]</a>`).join(' ');
      const d = el('details', { class: 'q' }, `<summary>${f.q}</summary><p>${f.a}</p>${cites ? `<p class="cites">Fuentes: ${cites}</p>` : ''}<button type="button" class="more" data-go="${f.go}">Ver la sección →</button>`);
      if (n && i === 0) d.open = true;
      fb.appendChild(d);
    });
    const gb = $('#gloss'); gb.innerHTML = '';
    gl.forEach(g => { gb.appendChild(el('dt', {}, g.t)); gb.appendChild(el('dd', {}, g.d)); });
    $('#faq-count').textContent = !n ? `${faq.length} preguntas` : (faq.length || gl.length
      ? `${faq.length} ${faq.length === 1 ? 'pregunta' : 'preguntas'} y ${gl.length} ${gl.length === 1 ? 'término' : 'términos'} para «${q.trim()}»`
      : `No encontramos nada para «${q.trim()}». Prueba con otra palabra, como «arsénico», «biogás» o «cenotes».`);
    $('#gloss-count').textContent = n && !gl.length ? 'Ningún término coincide con tu búsqueda.' : '';
  }
  function setupFaq() {
    const main = $('#q2');
    main.addEventListener('input', () => renderFaq(main.value));
    $('#faq').addEventListener('click', e => { const m = e.target.closest('.more'); if (m) goTo(m.dataset.go); });
    renderFaq('');
  }

  /* ---------- referencias ---------- */
  const refNum = id => DATA.refs.findIndex(r => r.id === id) + 1;
  let refFiltro = 'Todas';
  function renderReads() {
    const academicas = DATA.refs.filter(r => !r.prensa);
    const list = academicas.filter(r => refFiltro === 'Todas' || (refFiltro === 'En español' && r.idioma === 'Español') || (refFiltro === 'Acceso abierto' && r.abierto));
    const box = $('#reads'); box.innerHTML = '';
    list.forEach(r => {
      const link = r.url ? `<a class="ext" href="${r.url}" target="_blank" rel="noopener">Leer →</a>` : '<span class="nolink">Sin enlace directo</span>';
      box.appendChild(el('article', { class: 'use read' },
        `<div class="body"><div class="badges"><span class="badge">${r.idioma}</span>${r.nivel ? `<span class="badge lvl">${r.nivel}</span>` : ''}${r.abierto ? '<span class="badge">Acceso abierto</span>' : ''}</div><h3>${r.t}</h3><p>${r.para}</p><div class="rlinks">${link}<a href="#ref-${r.id}">Ver referencia [${refNum(r.id)}]</a></div></div>`));
    });
    $('#reads-count').textContent = `${list.length} de ${academicas.length} lecturas`;
  }
  function setupRefs() {
    const box = $('#ref-chips');
    ['Todas', 'En español', 'Acceso abierto'].forEach(t => {
      const b = el('button', { class: 'chip', type: 'button', 'aria-pressed': t === 'Todas' }, t);
      b.addEventListener('click', () => { refFiltro = t; $$('.chip', box).forEach(x => x.setAttribute('aria-pressed', x === b)); renderReads(); });
      box.appendChild(b);
    });
    renderReads();
    $('#origin').innerHTML = DATA.origen.map(o =>
      `<div class="orow"><p>${o.d}</p><p class="ocite">${[...o.r].sort((a, b) => refNum(a) - refNum(b)).map(id => `<a href="#ref-${id}">[${refNum(id)}]</a>`).join(' ')}</p></div>`).join('');
    $('#refs').innerHTML = DATA.refs.map(r =>
      `<li id="ref-${r.id}"><span>${r.apa}${r.url ? ` <a class="ext" href="${r.url}" target="_blank" rel="noopener">${r.url.replace('https://', '')}</a>` : ''}</span></li>`).join('');
  }

  /* ---------- buscador de documentos ---------- */
  function searchDocs(query) {
    const words = norm(query.trim()).split(/\s+/).filter(w => w.length > 1);
    if (!words.length) return null;
    const scored = DATA.refs.map(r => {
      const meta = norm(r.t + ' ' + r.para + ' ' + (r.temas || ''));
      const snippets = (r.dice || []).map(d => {
        const hay = norm(d[0] + ' ' + d[1]);
        return { text: d[1], n: words.filter(w => hay.includes(w)).length };
      });
      const wordsHit = words.filter(w => meta.includes(w) || snippets.some(s => norm(s.text).includes(w)) || (r.dice || []).some(d => norm(d[0]).includes(w)));
      return { r, hit: wordsHit.length, snippets: snippets.filter(s => s.n > 0).sort((a, b) => b.n - a.n), all: wordsHit.length === words.length };
    }).filter(x => x.hit > 0);
    const exact = scored.filter(x => x.all);
    const list = (exact.length ? exact : scored).sort((a, b) => (b.hit + b.snippets.length) - (a.hit + a.snippets.length));
    return { list, partial: !exact.length && scored.length > 0 };
  }
  function showResults(query) {
    const box = $('#results'), out = searchDocs(query);
    if (!out) { box.hidden = true; return; }
    box.hidden = false;
    $('#results-title').textContent = `Documentos sobre «${query.trim()}»`;
    const list = $('#results-list'); list.innerHTML = '';
    if (!out.list.length) {
      $('#results-note').textContent = 'Todavía no tenemos un documento con enlace sobre ese tema. Prueba con otra palabra (biogás, lixiviados, agricultura, pretratamiento, foro Cancún) o revisa la lista completa más abajo.';
      return;
    }
    $('#results-note').textContent = (out.partial ? 'Ninguno coincide con todas las palabras; estos coinciden con alguna. ' : '') + `${out.list.length} ${out.list.length === 1 ? 'documento' : 'documentos'}.`;
    out.list.forEach(({ r, snippets }) => {
      const link = r.url ? `<a class="ext" href="${r.url}" target="_blank" rel="noopener">Abrir el documento →</a>` : '<span class="nolink">Sin enlace directo</span>';
      const sn = (snippets.length ? snippets : []).slice(0, 2).map(s => `<li>${s.text}</li>`).join('');
      list.appendChild(el('article', { class: 'use read' },
        `<div class="body"><div class="badges"><span class="badge">${r.prensa ? 'Nota de prensa' : 'Estudio'}</span><span class="badge">${r.idioma}</span>${r.abierto ? '<span class="badge">Acceso abierto</span>' : ''}</div><h3>${r.t}</h3>${sn ? `<ul class="said">${sn}</ul>` : `<p>${r.para}</p>`}<div class="rlinks">${link}<a href="#ref-${r.id}">Ver referencia [${refNum(r.id)}]</a></div></div>`));
    });
  }
  function setupSearch() {
    const input = $('#f-q');
    const run = (q, go) => { input.value = q; showResults(q); if (go) goTo('referencias'); };
    $('#finder').addEventListener('submit', e => { e.preventDefault(); run(input.value, true); });
    input.addEventListener('input', () => showResults(input.value));
    $$('.quick button').forEach(b => b.addEventListener('click', () => run(b.dataset.q, true)));
    $('#results-clear').addEventListener('click', () => { input.value = ''; showResults(''); });
  }

  /* ---------- menú, barra y scroll ---------- */
  const top = $('#top'), menu = $('#menu'), burger = $('#burger');
  const onScroll = () => top.classList.toggle('solid', scrollY > 60);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  $$('#menu a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) $$('#menu a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main .sec').forEach(s => io.observe(s));
  }

  /* ---------- escena del hero ---------- */
  (function scene() {
    const g = $('#sargasso'); if (!g) return;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const NS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 70; i++) {
      const y = 500 + Math.pow(rnd(), 1.4) * 300, sc = 0.25 + (y - 490) / 330 * 1.3;
      const x = rnd() * 1440, w = (30 + rnd() * 60) * sc, h = w * (0.12 + rnd() * 0.1);
      const e = document.createElementNS(NS, 'ellipse');
      e.setAttribute('cx', x); e.setAttribute('cy', y); e.setAttribute('rx', w); e.setAttribute('ry', h);
      e.setAttribute('opacity', (0.55 + rnd() * 0.4).toFixed(2));
      if (rnd() > .6) e.setAttribute('fill', '#7C7A32');
      g.appendChild(e);
      if (rnd() > .5) {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', x + (rnd() - .5) * w); c.setAttribute('cy', y - h * .6); c.setAttribute('r', Math.max(1.5, 2.2 * sc));
        c.setAttribute('fill', '#D9B04A'); g.appendChild(c);
      }
    }
  })();

  renderKpis(); renderLlegada('mes'); renderRiesgos(); renderBiogas('todo');
  setupUsos(); renderAcciones(); setupFaq(); setupRefs(); setupSearch();
  seg('#seg-llegada', renderLlegada); seg('#seg-biogas', renderBiogas);
})();
