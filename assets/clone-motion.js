// Motion for a site copy, the same on every page (owner 24.12: «вообще 0 анимаций… навожусь на логотип, ничего… каталог — резко серый фон…
// телефон — ничего… уровня Awwwards»). Hover and press states live in clone-improve.css; this script adds what CSS alone cannot:
// a soft ripple where the finger or mouse pressed, sections and cards rising into view as the page is scrolled, a reading-progress line,
// and the thin two-colour strips (orange to 62%, then dark), which looked like a progress bar stuck at 60%, drawn in when they come into view.
(function () {
  if (window.__cxMotion) return; window.__cxMotion = 1;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
  root.classList.add('cx-motion');

  // press: a ripple from the point of the press, on buttons and button-like links
  document.addEventListener('pointerdown', function (e) {
    if (calm) return;
    var b = e.target.closest('button, .btn, [role=button], input[type=submit], a[class*=btn]'); if (!b || b.disabled) return;
    var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, w = document.createElement('span');
    w.className = 'cx-ripple'; w.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (e.clientX - r.left - s / 2) + 'px;top:' + (e.clientY - r.top - s / 2) + 'px';
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.classList.add('cx-has-ripple'); b.appendChild(w); setTimeout(function () { w.remove(); }, 700);
  }, { passive: true });

  // strips: CSS rules of a thin line split by a hard colour stop are turned into a line that draws itself in from the left
  var hosts = [];
  try {
    for (var i = 0; i < document.styleSheets.length; i++) {
      var rules; try { rules = document.styleSheets[i].cssRules; } catch (x) { continue; }
      for (var j = 0; j < rules.length; j++) {
        var r = rules[j]; if (!r.style || !r.selectorText) continue;
        var css = r.style.cssText, h = parseFloat(r.style.height), bg = css;
        if (!(h > 0 && h <= 6) || !/gradient\(\s*90deg/.test(css) || !/(\d+)%\s*,\s*[^,%]+?\s\1%/.test(css)) continue;
        var sel = r.selectorText.split(',').map(function (s) { return s.trim(); });
        sel.forEach(function (s) {
          var host = s.replace(/::?(before|after)$/, ''), pseudo = s.slice(host.length);
          var accent = (bg.match(/var\(--(?:brand|accent)[^)]*\)|#[0-9a-f]{3,6}/i) || ['var(--accent,#e96200)'])[0];
          r.style.setProperty('background', accent); r.style.transformOrigin = 'left center'; r.style.transition = 'transform 1.1s cubic-bezier(.2,.8,.2,1)';
          if (!calm) r.style.transform = 'scaleX(0)';
          document.styleSheets[i].insertRule(host + '.cx-in' + pseudo + '{transform:scaleX(1)}', rules.length);
          hosts.push(host);
        });
      }
    }
  } catch (x) {}

  // reading progress: a thin line at the very top shows how far the page is read
  if (!calm && document.body.scrollHeight > innerHeight * 1.6) {
    var bar = document.createElement('div'); bar.className = 'cx-progress'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
    var tick = function () { var m = document.documentElement.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (m > 0 ? Math.min(1, scrollY / m) : 0) + ')'; };
    addEventListener('scroll', tick, { passive: true }); tick();
  }

  // only inside cards and galleries: on the first screen the well multiplied the hero shot over the orange shape (24.12)
  // a product shot on white is marked, so its frame becomes a soft well and the white melts into it (owner 24.12: «на белом фоне детали с фоном выглядят не круто»)
  var white = function (img) { try { var c = document.createElement('canvas'); c.width = c.height = 12; var x = c.getContext('2d'); x.drawImage(img, 0, 0, 12, 12); var d = x.getImageData(0, 0, 12, 12).data, w = 0; [0, 11, 132, 143].forEach(function (i) { var p = i * 4; if (d[p] > 232 && d[p + 1] > 232 && d[p + 2] > 232) w++; }); img.classList.toggle('cx-white', w >= 3); if (w >= 3 && img.parentElement) img.parentElement.classList.add('cx-well'); } catch (e) {} };
  // a picture still loading shows up softly when it arrives, never pops in (lovably.com, from Korsano's references)
  [].forEach.call(document.querySelectorAll('main :is(.pcard,.card,.product-card,.pimg,.pic,.gal,article) img'), function (i) { if (i.closest('.hero, [class*=hero], header')) return; if (i.complete && i.naturalWidth) white(i); else { if (!calm) i.classList.add('cx-load'); i.addEventListener('load', function () { white(i); i.classList.remove('cx-load'); }, { once: true }); i.addEventListener('error', function () { i.classList.remove('cx-load'); }, { once: true }); } });

  // reveal: what is below the first screen rises into view; what is already seen is never hidden
  var list = [].slice.call(document.querySelectorAll(['main section', 'main article', '.pcard', '.card', 'footer', '.foot', 'h2'].concat(hosts).join(',')));
  if (!('IntersectionObserver' in window)) { list.forEach(function (e) { e.classList.add('cx-in'); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (!en.isIntersecting) return; var e = en.target; e.classList.add('cx-in'); io.unobserve(e); }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  var seen = {};
  list.forEach(function (e) {
    if (seen[e] && e === seen[e]) return;
    var r = e.getBoundingClientRect();
    if (r.top < innerHeight * 0.92) { e.classList.add('cx-in'); return; }
    if (!calm && !e.matches('footer, .foot') && !e.closest('header, nav, .cx-rv')) {
      e.classList.add('cx-rv');
      var sib = e.parentElement ? [].indexOf.call(e.parentElement.children, e) : 0; e.style.setProperty('--cx-d', Math.min(sib % 4, 3) * 70 + 'ms');
    }
    io.observe(e);
  });
})();
