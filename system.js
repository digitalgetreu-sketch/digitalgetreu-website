// Schaubilder: Persona-Umschalter und die Lern-Animation des Algorithmus
(() => {
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const knoepfe = [...document.querySelectorAll('[data-persona]')], stufen = [...document.querySelectorAll('[data-stufen]')];
  const zeige = (n) => {
    knoepfe.forEach((k, i) => k.setAttribute('aria-pressed', i === n));
    stufen.forEach((s, i) => { s.hidden = i !== n; });
  };
  knoepfe.forEach((k, i) => k.addEventListener('click', () => zeige(i)));
  if (knoepfe.length) zeige(0);

  // Animationen laufen nur, solange ihre Tafel sichtbar ist
  const cv = document.getElementById('algo');
  let sichtbar = false;
  const io = new IntersectionObserver((l) => l.forEach((e) => {
    e.target.classList.toggle('laeuft', e.isIntersecting);
    if (e.target === feld) { sichtbar = e.isIntersecting; if (sichtbar && !ruhig) requestAnimationFrame(bild); }
  }), {rootMargin: '-8% 0px'});
  const feld = cv && cv.parentElement;
  document.querySelectorAll('.tafel').forEach((t) => io.observe(t));
  if (!cv) return;

  const c = cv.getContext('2d'), RUNDEN = 6, PRO_RUNDE = 24, DAUER = 1900;
  let zufall = 23; // fester Startwert, damit die Treffer von Runde zu Runde steigen
  const rnd = () => (zufall = (zufall * 16807) % 2147483647) / 2147483647;
  // Käufer sitzen in zwei Gruppen, dazwischen alle anderen
  const nester = [[.72, .32], [.3, .74]];
  const leute = Array.from({length: 230}, () => {
    const x = .03 + rnd() * .94, y = .04 + rnd() * .92, d = Math.min(...nester.map(([a, b]) => Math.hypot(x - a, y - b)));
    return {x, y, d, kauft: rnd() < (d < .19 ? .82 : .035)};
  });
  const runden = Array.from({length: RUNDEN}, (_, n) => {
    const schaerfe = n / (RUNDEN - 1);
    return leute.map((p, i) => [rnd() * (1 - schaerfe * .93) + Math.max(0, p.d - .1) * schaerfe * 2.2, i]).sort((a, b) => a[0] - b[0]).slice(0, PRO_RUNDE).map(([, i]) => i);
  });
  const text = document.getElementById('runde'), treffer = document.getElementById('treffer');
  let w = 0, h = 0, start = 0, runde = -1;
  const groesse = () => {
    const d = Math.min(2, devicePixelRatio || 1); w = feld.clientWidth; h = feld.clientHeight;
    cv.width = w * d; cv.height = h * d; c.setTransform(d, 0, 0, d, 0, 0);
    if (ruhig) malen(RUNDEN - 1, 1);
  };
  function malen(n, q) {
    c.clearRect(0, 0, w, h);
    const r = w < 420 ? 3.2 : 4.4, jetzt = new Set(runden[n]);
    if (n !== runde) { runde = n; text.textContent = `Runde ${n + 1}`; treffer.textContent = `${runden[n].filter((i) => leute[i].kauft).length} von ${PRO_RUNDE} passen`; }
    leute.forEach((p, i) => {
      const x = p.x * w, y = p.y * h, an = jetzt.has(i), e = Math.min(1, Math.max(0, q * 2.2 - (runden[n].indexOf(i) / PRO_RUNDE) * .8));
      if (an && e > 0) {
        c.beginPath(); c.arc(x, y, r + 5 + (1 - e) * 16, 0, 7); c.strokeStyle = `rgba(28,26,23,${.85 * e})`; c.lineWidth = 2; c.stroke();
      }
      c.beginPath(); c.arc(x, y, r * (an && p.kauft ? 1 + .55 * e : 1), 0, 7); c.fillStyle = p.kauft ? '#FF5A2F' : '#D3C08D'; c.fill();
    });
  }
  function bild(t) {
    if (!sichtbar) { start = 0; return; }
    if (!start) start = t;
    const s = (t - start) / DAUER, n = Math.min(RUNDEN - 1, Math.floor(s));
    malen(n, Math.min(1, s - n));
    if (s > RUNDEN + 1.2) start = t;
    requestAnimationFrame(bild);
  }
  new ResizeObserver(groesse).observe(feld);
  groesse(); io.observe(feld);
})();

// Cases laufen langsam hin und her; Maus, Finger, Tastatur, offener Case oder Knopf halten an
(() => {
  const reihe = document.querySelector('.reihe'), knopf = document.querySelector('.reihe-stop');
  if (!reihe || !knopf || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let pos = 0, richtung = 1, maus = false, ruheBis = 0, sichtbar = false, gestoppt = false, zuletzt = 0;
  const warte = () => { ruheBis = performance.now() + 4000; };
  reihe.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') maus = true; });
  reihe.addEventListener('pointerleave', () => { maus = false; });
  ['pointerdown', 'touchmove', 'wheel'].forEach((n) => reihe.addEventListener(n, warte, {passive: true}));
  knopf.addEventListener('click', () => { gestoppt = !gestoppt; knopf.setAttribute('aria-pressed', gestoppt); knopf.textContent = gestoppt ? 'Weiter' : 'Pause'; });
  reihe.addEventListener('toggle', (e) => {
    if (e.target.open) reihe.scrollLeft += e.target.getBoundingClientRect().left - reihe.getBoundingClientRect().left;
  }, true);
  new IntersectionObserver((l) => { sichtbar = l[0].isIntersecting; }).observe(reihe);
  requestAnimationFrame(function lauf(t) {
    const dt = Math.min(50, t - zuletzt) / 1000; zuletzt = t;
    const max = reihe.scrollWidth - reihe.clientWidth;
    if (Math.abs(reihe.scrollLeft - pos) > 2) pos = reihe.scrollLeft;
    if (sichtbar && !gestoppt && !maus && t > ruheBis && !reihe.querySelector('[open]') && !reihe.matches(':focus-within')) {
      pos = Math.max(0, Math.min(max, pos + richtung * 30 * dt));
      if (pos >= max) richtung = -1; else if (pos <= 0) richtung = 1;
      reihe.scrollLeft = pos;
    }
    requestAnimationFrame(lauf);
  });
})();
