// Der rote Faden: startet am Punkt im Logo, folgt der Scroll-Position,
// und endet als Strich unter der E-Mail-Adresse.
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const svg = $('#faden'), tip = svg.querySelector('circle');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const items = $$('main h2, main .gross, summary, .liste li, .schritte li, .raster li, .punkte li, dl > *, .kontakt a').filter((e) => !e.closest('.hero, .innen'));
const kreise = $('.kreise'), rakete = $('.rakete'), teile = $$('.kreise [data-weg]');
let len = 0, cur = 0, goal = 0, tempo = 0, running = false, last = 0;
let punkte = [], stuecke = [], ziel = [], kreisBox = null, kreisStand = -1, seite = 0, breite = 0;
const FEIN = 3, STUECK = 120, RASTER = 4; // Punktabstand, Punkte je Teilstück, Raster der Scroll-Tabelle

const box = (e) => { const r = e.getBoundingClientRect(); return {l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY}; };

// Zeichenstift: rechnet Geraden, Kurven und Schlaufen direkt in Punkte um.
// Bewusst ohne getPointAtLength: das blockiert die Seite bei dieser Länge sekundenlang.
function stift(x, y) {
  const roh = [{x, y}];
  const zu = (a, b) => { x = a; y = b; roh.push({x, y}); };
  const kurve = (ax, ay, bx, by, cx, cy) => {
    const x0 = x, y0 = y;
    for (let i = 1; i <= 40; i++) {
      const t = i / 40, u = 1 - t, p = u * u * u, q = 3 * u * u * t, r = 3 * u * t * t, s = t * t * t;
      zu(p * x0 + q * ax + r * bx + s * cx, p * y0 + q * ay + r * by + s * cy);
    }
  };
  return {
    zu, kurve,
    ecke: (ax, ay, cx, cy) => kurve(x + (ax - x) * 2 / 3, y + (ay - y) * 2 / 3, cx + (ax - cx) * 2 / 3, cy + (ay - cy) * 2 / 3, cx, cy),
    // Obere Hälfte einer Ellipse um (mx, my), von der aktuellen Seite zur anderen
    bogen: (mx, my, rx, ry, dir) => { for (let i = 1; i <= 40; i++) { const w = Math.PI * i / 40; zu(mx + dir * rx * Math.cos(w), my - ry * Math.sin(w)); } },
    // Gleichmäßig verteilte Punkte im Abstand FEIN
    punkte: () => {
      const aus = [roh[0]];
      let rest = FEIN, laenge = 0;
      for (let i = 1; i < roh.length; i++) {
        const a = roh[i - 1], b = roh[i], l = Math.hypot(b.x - a.x, b.y - a.y);
        laenge += l;
        let s = rest;
        for (; s <= l; s += FEIN) aus.push({x: a.x + (b.x - a.x) * s / l, y: a.y + (b.y - a.y) * s / l});
        rest = s - l;
      }
      aus.push(roh[roh.length - 1]);
      return [aus, laenge];
    },
  };
}

function build() {
  const w = breite = document.documentElement.clientWidth, small = w < 760;
  svg.style.height = $('footer').offsetTop + $('footer').offsetHeight + 'px';
  const edge = small ? 12 : Math.max(16, (w - 1080) / 2 + 8), r = small ? 46 : 70, R = small ? 18 : 34;
  const dot = box($('.marke i')), sx = dot.l + 3, sy = dot.b - 9;
  let x = w - edge;
  const f = stift(sx, sy);
  f.kurve(sx + 10, sy + 44, sx + 70, sy + 42, sx + 130, sy + 42);
  f.zu(x - 50, sy + 42);
  f.ecke(x, sy + 42, x, sy + 92);
  $$('main section:not(.nach)').slice(1).forEach((s, i) => {
    const g = box(s).t, n = x > w / 2 ? edge : w - edge, m = w / 2, dir = n > x ? 1 : -1, b = dir * R * 1.25;
    f.zu(x, g - r);
    if (i % 2 === 0) { // mit Schlaufe
      f.kurve(x, g, m + b, g + R * .7, m + b, g - R);
      f.bogen(m, g - R, R * 1.25, R, dir);
      f.kurve(m - b, g + R * .7, n, g, n, g + r);
    } else {
      f.kurve(x, g, (x + m) / 2, g, m, g);
      f.kurve((m * 3 - x) / 2, g, n, g, n, g + r);
    }
    x = n;
  });
  // Höhe über den Absatz messen: der Link selbst ist vor dem Einblenden noch 16px verschoben
  const mail = box($('.kontakt a')), y = box($('.kontakt')).t + $('.kontakt a').offsetHeight + 2;
  const links = x < w / 2;
  f.zu(x, y - 40);
  f.ecke(x, y, links ? x + 40 : x - 40, y);
  f.zu(links ? mail.r : mail.l, y);
  [punkte, len] = f.punkte();
  // Sichtbar sind kurze Teilstücke: pro Bild wird nur das aktive neu gezeichnet, nicht die ganze Seite
  svg.querySelectorAll('.stueck').forEach((e) => e.remove());
  stuecke = [];
  for (let a = 0; a < punkte.length - 1; a += STUECK) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    e.setAttribute('class', 'stueck');
    e.setAttribute('d', 'M' + punkte.slice(a, a + STUECK + 1).map((q) => q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join('L'));
    svg.insertBefore(e, tip);
    const l = e.getTotalLength();
    e.style.strokeDasharray = l + ' ' + (l + 20);
    stuecke.push({e, l, stand: -1});
  }
  // Tabelle Seitenhöhe -> Fadenlänge, geglättet: Kurven und Schlaufen verteilen sich auf mehr Scrollweg
  seite = document.documentElement.scrollHeight;
  let max = 0, k = 0;
  ziel = [];
  for (let y = 0; y <= seite; y += RASTER) {
    while (k < punkte.length && (max = Math.max(max, punkte[k].y)) <= y) k++;
    ziel.push(Math.min(len, k * FEIN));
  }
  for (let n = 0; n < 3; n++) ziel = glatt(ziel, 18);
  kreisBox = kreise && box(kreise);
  kreisStand = -1;
  cur = Math.min(cur, len);
  update();
  if (!running) zeichnen();
}

// Gleitender Mittelwert über 2r+1 Werte
function glatt(a, r) {
  const n = a.length, sum = [0];
  a.forEach((v, i) => sum.push(sum[i] + v));
  return a.map((_, i) => { const q = Math.min(r, i, n - 1 - i); return (sum[i + q + 1] - sum[i - q]) / (2 * q + 1); });
}

function update() {
  const vh = innerHeight, end = seite - vh, p = end > 0 ? Math.min(1, Math.max(0, scrollY / end)) : 1;
  const y = Math.max(0, scrollY + vh * (.6 + .4 * p)) / RASTER, i = Math.min(ziel.length - 1, Math.floor(y)), j = Math.min(ziel.length - 1, i + 1);
  goal = still || p > .995 ? len : ziel[i] + (ziel[j] - ziel[i]) * (y - Math.floor(y));
  // Die drei Kreise schieben sich ineinander, dann zündet die Rakete
  if (kreise) {
    const q = still ? 1 : Math.max(0, Math.min(1, (vh * 1.02 - kreisBox.t + scrollY) / (vh * .3 + (kreisBox.b - kreisBox.t) * .55)));
    const weg = (1 - q) ** 2;
    if (q !== kreisStand) teile.forEach((t) => { const [a, b] = t.dataset.weg.split(','); t.setAttribute('transform', `translate(${a * weg} ${b * weg})`); });
    kreisStand = q;
    rakete.classList.toggle('an', q > .93);
  }
  if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
}

// Große Zahlen in den Cases zählen einmal hoch
function zaehlen(e) {
  const m = e && !still && !e.dataset.fertig && e.textContent.match(/^(\+?)(\d+)(.*)$/);
  if (!m) return;
  e.dataset.fertig = 1;
  const start = performance.now(), text = e.textContent;
  requestAnimationFrame(function lauf(t) {
    const q = Math.min(1, Math.max(0, (t - start) / 1100));
    e.textContent = q < 1 ? m[1] + Math.round(m[2] * (1 - (1 - q) ** 4)) + m[3] : text;
    if (q < 1) requestAnimationFrame(lauf);
  });
}

// Gedämpfte Feder: beschleunigt und bremst weich, ohne zu überschwingen
function frame(now) {
  const dt = last ? Math.min(.25, (now - last) / 1000) : 1 / 60, w = 9;
  last = now;
  const d = cur - goal, t = (tempo + w * d) * dt, e = Math.exp(-w * dt);
  cur = Math.max(0, Math.min(len, goal + (d + t) * e));
  tempo = (tempo - w * t) * e;
  if (still || (Math.abs(goal - cur) < .3 && Math.abs(tempo) < 4)) { cur = goal; tempo = 0; }
  zeichnen();
  running = cur !== goal;
  if (running) requestAnimationFrame(frame);
}

function zeichnen() {
  stuecke.forEach((s, i) => {
    const an = Math.max(0, Math.min(s.l, cur - i * STUECK * FEIN));
    if (an === s.stand) return;
    s.stand = an;
    s.e.style.strokeDashoffset = s.l - an;
    s.e.style.visibility = an > 0 ? 'visible' : 'hidden';
  });
  const f = cur / FEIN, a = punkte[Math.min(punkte.length - 1, Math.floor(f))], b = punkte[Math.min(punkte.length - 1, Math.floor(f) + 1)], m = f - Math.floor(f);
  tip.setAttribute('cx', a.x + (b.x - a.x) * m); tip.setAttribute('cy', a.y + (b.y - a.y) * m);
  svg.classList.toggle('ziel', cur === len);
}

// Inhalte blenden einmal ein, sobald sie ins Bild kommen, unabhängig vom Faden.
// Ausgeblendet wird erst (Klasse js), wenn der Beobachter wirklich bereitsteht.
if (!still && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((l) => l.forEach((e) => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
    e.target.classList.add('an');
    if (e.isIntersecting) zaehlen(e.target.querySelector('.riesig'));
    io.unobserve(e.target);
  }), {rootMargin: innerWidth < 760 ? '0px 0px 25% 0px' : '0px 0px -8% 0px'});
  document.documentElement.classList.add('js');
  items.forEach((e) => io.observe(e));
}

addEventListener('scroll', update, {passive: true});
new ResizeObserver(build).observe($('main'));
// Am Handy ändert die ein- und ausfahrende Adressleiste nur die Höhe: dann nicht neu aufbauen
addEventListener('resize', () => document.documentElement.clientWidth !== breite ? build() : update());
// Link von einer Unterseite auf einen Case: gleich aufklappen
const oeffnen = () => {
  const c = location.hash.startsWith('#case-') && document.getElementById(location.hash.slice(1));
  if (c) { c.open = true; c.scrollIntoView(); }
};
addEventListener('hashchange', oeffnen);
oeffnen();
