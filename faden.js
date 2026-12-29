// Der rote Faden: startet am Punkt im Logo, folgt der Scroll-Position,
// schaltet unterwegs die Inhalte ein und endet als Strich unter der E-Mail-Adresse.
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const svg = $('#faden'), path = svg.querySelector('path'), tip = svg.querySelector('circle');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const items = $$('main h2, main .gross, summary, .liste li, .schritte li, .raster li, .punkte li, dl > *, .kontakt a').filter((e) => !e.closest('.hero, .innen'));
const kreise = $('.kreise'), rakete = $('.rakete'), teile = $$('.kreise [data-weg]');
let len = 0, cur = 0, goal = 0, table = [], running = false, last = 0;

const box = (e) => { const r = e.getBoundingClientRect(); return {l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY}; };

function build() {
  const w = document.documentElement.clientWidth, small = w < 760;
  svg.style.height = document.querySelector('footer').offsetTop + $('footer').offsetHeight + 'px';
  const edge = small ? 12 : Math.max(16, (w - 1080) / 2 + 8), r = small ? 46 : 70, R = small ? 18 : 34;
  const dot = box($('.marke i')), sx = dot.l + 3, sy = dot.b - 9;
  let x = w - edge;
  let d = `M${sx} ${sy} C${sx + 10} ${sy + 44} ${sx + 70} ${sy + 42} ${sx + 130} ${sy + 42} L${x - 50} ${sy + 42} Q${x} ${sy + 42} ${x} ${sy + 92}`;
  $$('main section').slice(1).forEach((s, i) => {
    const g = box(s).t, n = x > w / 2 ? edge : w - edge, m = w / 2, dir = n > x ? 1 : -1, b = dir * R * 1.25;
    d += ` L${x} ${g - r}`;
    if (i % 2 === 0) { // mit Schlaufe
      d += ` C${x} ${g} ${m + b} ${g + R * .7} ${m + b} ${g - R} A${R * 1.25} ${R} 0 0 ${dir > 0 ? 0 : 1} ${m - b} ${g - R} C${m - b} ${g + R * .7} ${n} ${g} ${n} ${g + r}`;
    } else d += ` C${x} ${g} ${(x + m) / 2} ${g} ${m} ${g} S${n} ${g} ${n} ${g + r}`;
    x = n;
  });
  const mail = box($('.kontakt a')), y = mail.b + 2;
  const links = x < w / 2;
  d += ` L${x} ${y - 40} Q${x} ${y} ${links ? x + 40 : x - 40} ${y} L${links ? mail.r : mail.l} ${y}`;
  path.setAttribute('d', d);
  len = path.getTotalLength();
  path.style.strokeDasharray = len;
  // Tabelle: bis zu welcher Seitenhöhe reicht der Faden bei welcher Länge
  table = [];
  let max = 0;
  for (let l = 0; l <= len; l += 12) { max = Math.max(max, path.getPointAtLength(l).y); table.push([max, l]); }
  update();
}

function update() {
  const vh = innerHeight, end = document.documentElement.scrollHeight - vh, p = end > 0 ? Math.min(1, scrollY / end) : 1;
  const y = scrollY + vh * (.6 + .4 * p);
  let lo = 0, hi = table.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; table[m][0] <= y ? lo = m : hi = m - 1; }
  goal = still || p > .995 ? len : table[lo][1];
  const line = still ? Infinity : scrollY + vh * (.78 + .22 * p);
  items.forEach((e) => e.classList.toggle('an', box(e).t < line));
  // Die drei Kreise schieben sich ineinander, dann zündet die Rakete
  const k = kreise.getBoundingClientRect(), q = still ? 1 : Math.max(0, Math.min(1, (vh * 1.02 - k.top) / (vh * .3 + k.height * .55)));
  const weg = (1 - q) ** 2;
  teile.forEach((t) => { const [a, b] = t.dataset.weg.split(','); t.setAttribute('transform', `translate(${a * weg} ${b * weg})`); });
  rakete.classList.toggle('an', q > .93);
  if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
}

function frame(now) {
  const dt = Math.min(250, now - last || 16);
  last = now;
  cur = still ? goal : cur + (goal - cur) * (1 - Math.exp(-dt / 170));
  if (Math.abs(goal - cur) < .5) cur = goal;
  path.style.strokeDashoffset = len - cur;
  const pt = path.getPointAtLength(cur);
  tip.setAttribute('cx', pt.x); tip.setAttribute('cy', pt.y);
  svg.classList.toggle('ziel', cur === len);
  running = cur !== goal;
  if (running) requestAnimationFrame(frame);
}

document.documentElement.classList.add('js');
addEventListener('scroll', update, {passive: true});
new ResizeObserver(build).observe($('main'));
addEventListener('resize', build);
