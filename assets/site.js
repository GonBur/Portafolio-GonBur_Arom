/* GonBur_Arom · comportamiento del navegador. Sin dependencias. Mejora progresiva: el sitio se lee sin JS. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;

  /* Fuentes: la hoja se descarga con media=print (sin bloquear el pintado) y se activa al terminar de cargar. */
  var fonts = $('link[data-fonts]');
  if (fonts) {
    var showFonts = function () { fonts.media = 'all'; };
    if (fonts.sheet) showFonts(); else fonts.addEventListener('load', showFonts);
  }

  /* Tema claro/oscuro: el valor inicial lo pone un script en <head>. Aquí solo se alterna y se guarda. */
  var themeBtn = $('[data-theme-toggle]');
  function paintTheme() {
    var dark = root.dataset.theme === 'dark';
    if (themeBtn) themeBtn.setAttribute('aria-label', dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('gb-theme', root.dataset.theme); } catch (e) {}
      paintTheme();
    });
    paintTheme();
  }

  /* Menú móvil */
  var menuBtn = $('[data-menu-toggle]');
  var nav = $('#nav-principal');
  if (menuBtn && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Cerrar el menú' : 'Abrir el menú');
    };
    menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    nav.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); menuBtn.focus(); } });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }

  /* Filtros de proyectos (botones con aria-pressed) */
  var filters = $('[data-filters]');
  var list = $('[data-list]');
  var count = $('[data-count]');
  var empty = $('[data-empty]');
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  if (filters && list) {
    var state = { tipo: '', tech: '' };
    var apply = function () {
      var shown = 0;
      $$('.card', list).forEach(function (c) {
        var ok = (!state.tipo || c.dataset.tipo === state.tipo) && (!state.tech || (' ' + c.dataset.tech + ' ').indexOf(' ' + state.tech + ' ') > -1);
        c.parentNode === list && (c.hidden = !ok);
        if (ok) shown++;
      });
      if (count) count.textContent = plural(shown, 'proyecto', 'proyectos');
      if (empty) empty.hidden = shown !== 0;
    };
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter-group]');
      if (!b) return;
      state[b.dataset.filterGroup] = b.dataset.filterValue;
      $$('[data-filter-group="' + b.dataset.filterGroup + '"]', filters).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      apply();
    });
    apply();
  }

  /* Filtro de texto del blog */
  var blogFilter = $('[data-blog-filter]');
  if (blogFilter && list) {
    var run = function () {
      var q = blogFilter.value.trim().toLowerCase();
      var shown = 0;
      $$('.card', list).forEach(function (c) { var ok = !q || (c.dataset.q || '').indexOf(q) > -1; c.hidden = !ok; if (ok) shown++; });
      if (count) count.textContent = q ? plural(shown, 'artículo', 'artículos') : '';
      if (empty) empty.hidden = shown !== 0;
    };
    blogFilter.addEventListener('input', run);
  }

  /* Progreso de lectura */
  var bar = $('[data-progress]');
  if (bar) {
    var wrap = bar.parentNode;
    var ticking = false;
    var update = function () {
      var art = $('[data-article]') || document.body;
      var r = art.getBoundingClientRect();
      var total = r.height - window.innerHeight * 0.6;
      var pct = total > 0 ? Math.min(100, Math.max(0, Math.round((-r.top / total) * 100))) : 100;
      bar.style.width = pct + '%';
      wrap.setAttribute('aria-valuenow', String(pct));
      ticking = false;
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* Galería con <dialog> */
  var lb = $('[data-lightbox]');
  if (lb && typeof lb.showModal === 'function') {
    $$('[data-gallery] button').forEach(function (b) {
      b.addEventListener('click', function () {
        var im = $('img', lb);
        im.src = b.dataset.full; im.alt = b.dataset.alt || '';
        $('[data-lb-cap]', lb).textContent = b.dataset.cap || b.dataset.alt || '';
        lb.showModal();
      });
    });
    $('[data-lb-close]', lb).addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
  }

  /* Buscador global: carga search-index.json y filtra en el navegador */
  var input = $('[data-search-input]');
  if (input) {
    var status = $('[data-search-status]');
    var out = $('[data-search-results]');
    var indexData = null;
    var base = document.querySelector('link[rel="icon"]').href.replace(/favicon\.svg.*$/, '');
    var fold = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
    var render = function (q) {
      out.textContent = '';
      var terms = fold(q).split(/\s+/).filter(Boolean);
      if (!terms.length) { status.textContent = 'Escribe para buscar en habilidades, proyectos, trabajos y artículos.'; return; }
      var hits = indexData.filter(function (it) { var hay = fold(it.t + ' ' + it.x); return terms.every(function (t) { return hay.indexOf(t) > -1; }); });
      status.textContent = hits.length ? plural(hits.length, 'resultado', 'resultados') + ' para «' + q + '»' : 'Sin resultados para «' + q + '». Prueba con una tecnología (HTML, Git) o con una palabra del título.';
      hits.forEach(function (it) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.className = 'card'; a.href = base + it.u;
        var k = document.createElement('span'); k.className = 'mono'; k.textContent = it.k;
        var t = document.createElement('span'); t.className = 'hd'; t.textContent = it.t;
        a.appendChild(k); a.appendChild(t); li.appendChild(a); out.appendChild(li);
      });
    };
    status.textContent = 'Cargando índice de búsqueda…';
    fetch(base + 'search-index.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      indexData = d;
      var q = new URLSearchParams(location.search).get('q') || '';
      input.value = q; render(q);
      input.addEventListener('input', function () { render(input.value); });
    }).catch(function () {
      status.textContent = 'No se pudo cargar el índice de búsqueda. Recarga la página o recorre el sitio con el menú.';
    });
  }
  /* Formulario de contacto: arma el mensaje y abre WhatsApp. No hay servidor: la persona debe pulsar «enviar» en WhatsApp. */
  var wf = $('[data-wa-form]');
  if (wf) {
    var wstatus = $('[data-wa-status]', wf);
    var clean = function (v) { return String(v || '').replace(/\s+/g, ' ').trim(); };
    wf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!wf.checkValidity()) { wstatus.textContent = 'Revisa los campos marcados: el nombre y el mensaje son obligatorios.'; wf.reportValidity(); return; }
      var f = new FormData(wf);
      var lines = ['Hola Arom, te escribo desde tu portafolio.', '', 'Nombre: ' + clean(f.get('nombre'))];
      if (clean(f.get('contacto'))) lines.push('Contacto: ' + clean(f.get('contacto')));
      lines.push('Motivo: ' + clean(f.get('motivo')), '', String(f.get('mensaje')).trim());
      var link = 'https://wa.me/' + wf.dataset.wa + '?text=' + encodeURIComponent(lines.join('\n'));
      var w = window.open(link, '_blank');
      if (w) { w.opener = null; wstatus.textContent = 'Se abrió WhatsApp con tu mensaje listo. Pulsa enviar allí para que me llegue.'; }
      else { wstatus.textContent = 'Abriendo WhatsApp…'; location.href = link; }
    });
  }

  /* Escritura animada de la portada: el nombre y después el rol. El texto real queda siempre en el HTML (sin JS o con
     «reducir movimiento» se ve completo). Termina sola en «Desarrollador web»: no hay bucle infinito. */
  (function () {
    var h1 = $('[data-typing]');
    var role = $('[data-typing-role]');
    if (!h1 || !role || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var frases; try { frases = JSON.parse(role.getAttribute('data-frases')); } catch (e) { return; }
    if (!frases || !frases.length) return;
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var cur = document.createElement('span'); cur.className = 'tw-cur'; cur.setAttribute('aria-hidden', 'true');

    /* El nombre: cada letra va en su <span> (ocupa su sitio desde el inicio, así la página no se mueve). */
    var texto = h1.textContent, chars = [];
    h1.textContent = '';
    texto.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { h1.appendChild(document.createTextNode(part)); return; }
      var w = document.createElement('span'); w.className = 'tw-w';
      part.split('').forEach(function (ch) { var c = document.createElement('span'); c.className = 'tw-c'; c.textContent = ch; w.appendChild(c); chars.push(c); });
      h1.appendChild(w);
    });
    var rolEl = $('.tw-role', role); rolEl.textContent = '';
    role.insertBefore(cur, rolEl.nextSibling);

    var typeName = async function () {
      for (var i = 0; i < chars.length; i++) {
        chars[i].classList.add('on');
        chars[i].parentNode.insertBefore(cur, chars[i].nextSibling);
        await wait(70 + Math.random() * 50);
      }
    };
    var typeRole = async function (t) {
      for (var i = 1; i <= t.length; i++) { rolEl.textContent = t.slice(0, i); await wait(55 + Math.random() * 35); }
    };
    var eraseRole = async function () {
      for (var i = rolEl.textContent.length - 1; i >= 0; i--) { rolEl.textContent = rolEl.textContent.slice(0, i); await wait(28); }
    };
    (async function () {
      await wait(350);
      await typeName();
      await wait(450);
      role.insertBefore(cur, rolEl.nextSibling);
      for (var k = 0; k < frases.length; k++) {
        await typeRole(frases[k]);
        if (k < frases.length - 1) { await wait(1500); await eraseRole(); await wait(200); }
      }
      await wait(900);
      cur.classList.add('fin');
    })();
  })();

})();
