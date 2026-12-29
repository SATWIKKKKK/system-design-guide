{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('sdg-' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('sdg-' + k, JSON.stringify(v)) } catch {} } };
const view = $('#view'), LEVEL = { core: 'Core', rec: 'Recommended', opt: 'Optional' };
const cache = {}, load = n => cache[n] ??= fetch(`data/${n}.json`).then(r => { if (!r.ok) throw Error(n); return r.json() }).catch(e => { delete cache[n]; throw e });
let topics, lessons, byId, done = new Set(store.get('done', [])), spy, turn = 0;

const words = t => t.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${esc(w)}</span>`).join(' ');
const hours = m => m < 60 ? m + ' min' : Math.round(m / 60) + ' hours';
const row = l => `<li><a href="#${l.id}"${done.has(l.id) ? ' class="isdone"' : ''}><span class="n">${l.num}</span><span><b>${esc(l.name)}</b><span>${esc(l.desc)}</span></span><span class="side"><span>${l.min} min</span><span class="lvl ${l.level}">${LEVEL[l.level]}</span></span></a></li>`;
const probTable = ps => `<div class="tbl"><table><thead><tr><th>Problem</th><th>Level</th><th>Solved in</th></tr></thead><tbody>${ps.map(([u, id, t, lv, cat, s]) => `<tr><td><a href="${esc(u)}">${id}</a> ${esc(t)}<br><span class="soft small">${esc(cat)}</span></td><td>${lv}</td><td><a href="#${s}">${esc(byId[s].name)}</a></td></tr>`).join('')}</tbody></table></div>`;

/* Home map: each box opens the lesson part that explains it */
const NODES = [
  ['client', 'Phone or browser', 'sends a request', 'how-to-approach'], ['cdn', 'CDN', 'nearby copies', 'blocks-traffic--cdn'],
  ['lb', 'Load balancer', 'spreads traffic', 'blocks-traffic--load-balancer'], ['gw', 'API gateway', 'auth and limits', 'api-gateway'],
  ['svc', 'Service', 'your code', 'how-to-approach', 'hot'], ['cache', 'Cache', 'answers in 1 ms', 'distributed-cache'],
  ['db', 'Database', 'the truth', 'blocks-data'], ['queue', 'Queue or log', 'work for later', 'message-queue'], ['work', 'Workers', 'slow jobs', 'job-scheduler'], ['blob', 'Object storage', 'photos, video', 'blocks-async--presigned-urls']];
const WIDE = { w: 1160, h: 330, at: { client: [0, 128], cdn: [245, 0], lb: [245, 128], gw: [490, 128], svc: [735, 128], cache: [980, 0], db: [980, 128], queue: [735, 262], work: [980, 262], blob: [490, 0] } };
const TALL = { w: 400, h: 560, at: { client: [0, 0], cdn: [220, 0], lb: [0, 122], gw: [220, 122], svc: [220, 244], cache: [0, 244], db: [0, 366], blob: [220, 366], queue: [220, 488], work: [0, 488] } };
function drawMap() {
  const box = $('#map'); if (!box) return;
  const tall = box.clientWidth < 700, L = tall ? TALL : WIDE, W = 180, H = 68, a = k => L.at[k];
  const r = k => [a(k)[0] + W, a(k)[1] + H / 2], l = k => [a(k)[0], a(k)[1] + H / 2], t = k => [a(k)[0] + W / 2, a(k)[1]], b = k => [a(k)[0] + W / 2, a(k)[1] + H];
  const ln = (p, q, c = '') => `<path d="M${p}L${q}" class="${c}" marker-end="url(#mh)"/>`, gap = ([x, y], dx, dy) => [x + dx, y + dy];
  const paths = tall
    ? [ln(r('client'), gap(l('cdn'), -5, 0)), ln(b('client'), gap(t('lb'), 0, -5)), ln(r('lb'), gap(l('gw'), -5, 0)), ln(b('gw'), gap(t('svc'), 0, -5)), ln(l('svc'), gap(r('cache'), 5, 0)), ln([240, 312], gap([160, 366], 4, -4)), ln(b('svc'), gap(t('blob'), 0, -5)), `<path class="async" d="M385 312V482" marker-end="url(#mh)"/>`, ln(l('queue'), gap(r('work'), 5, 0), 'async')]
    : [`<path d="M90 128V34H240" marker-end="url(#mh)"/>`, ln(r('client'), gap(l('lb'), -5, 0)), ln(r('lb'), gap(l('gw'), -5, 0)), ln(r('gw'), gap(l('svc'), -5, 0)), ln(r('svc'), gap(l('db'), -5, 0)), `<path d="M860 128V34H975" marker-end="url(#mh)"/>`, `<path d="M790 128V34H675" marker-end="url(#mh)"/>`, ln(b('svc'), gap(t('queue'), 0, -5), 'async'), ln(r('queue'), gap(l('work'), -5, 0), 'async')];
  const trip = tall ? 'M90 34V156H310V278H90V400' : 'M90 162H1070';
  box.innerHTML = `<svg viewBox="-2 -2 ${L.w + 4} ${L.h + 4}" role="group" aria-label="Map of a typical system. Each part links to its lesson."><defs><marker id="mh" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1L8 5L1 9" style="stroke-dasharray:none"/></marker></defs>${paths.join('')}<circle r="6" class="dotm"><animateMotion dur="5s" repeatCount="indefinite" path="${trip}"/></circle>${NODES.map(([k, n, s, to, c]) => `<a href="#${to}" class="${c || ''}"><rect x="${a(k)[0]}" y="${a(k)[1]}" width="${W}" height="${H}" rx="14"/><text x="${a(k)[0] + 16}" y="${a(k)[1] + 30}">${n}</text><text x="${a(k)[0] + 16}" y="${a(k)[1] + 50}">${s}</text></a>`).join('')}</svg>`;
}
new ResizeObserver(() => { const m = $('#map'), k = m && m.clientWidth < 700; if (m && m.dataset.k !== String(k)) { m.dataset.k = k; drawMap() } }).observe(view);

const PATHS = [['core', '2 weeks', 'Core only', 'The basics plus the designs asked almost everywhere. Do these in order, about two a day at first, then one.'], ['rec', '6 weeks', 'Core and recommended', 'Adds ledgers, bookings, gateways, Kafka, logging and LLM apps. Covers nearly every question product companies ask.'], ['opt', '3 months', 'Everything', 'Adds exchanges, maps, auctions, video calls and other specialist designs, for senior roles or those industries.']];
const inPath = (l, p) => p === 'opt' || l.level === 'core' || (p === 'rec' && l.level === 'rec');
function home() {
  const next = lessons.find(l => inPath(l, store.get('path', 'core')) && !done.has(l.id)) || lessons[0];
  view.innerHTML = `<div class="view"><header class="band lead"><h1 class="rv">${words('50 system designs, worked end to end')}</h1><p>Start with the basics, then see how real products are built. Every lesson opens with a one-minute summary, then goes all the way down.</p><div class="row"><a class="btn main" href="#${next.id}">${done.size ? 'Continue with ' : 'Start with '}${next.num}</a><a class="btn" href="#practice">Practice questions</a></div>
<div class="map"><span class="tag">Follow one request</span><span class="tag r">Tap any part</span><div id="map"></div></div></header>
<div style="height:clamp(40px,5vw,72px)"></div>
<section class="panel"><div class="split"><div><h2>How long have you got?</h2><div class="row" id="paths" style="margin-top:20px">${PATHS.map(p => `<button data-p="${p[0]}">${p[1]}</button>`).join('')}</div><h3 id="pn" style="margin-top:24px"></h3><p id="pt"></p></div><div><div class="big" id="pc"></div><p id="ps" style="margin-top:8px"></p><div class="bar"><i id="pb"></i></div></div></div></section>
<section class="band"><h2>Every lesson</h2><div id="list"></div></section>
<section class="band" style="padding-top:0"><h2>Getting the most from a lesson</h2><div class="cols"><div><h3>Read the summary first</h3><p class="soft">It gives you the main idea, three design moves and the usual trap. Revisit it the night before an interview.</p></div><div><h3>Do not skip the middle</h3><p class="soft">Requirements, estimates, the overall design, the deep dives and the trade-offs table are what interviewers grade.</p></div><div><h3>Try the problem before the solution</h3><p class="soft">Work through the <a href="#problems">HLD Arena problem</a> yourself, then compare your sizing with the worked answer.</p></div></div></section></div>`;
  drawMap();
  const paint = () => {
    const p = store.get('path', 'core'), P = PATHS.find(x => x[0] === p), ls = lessons.filter(l => inPath(l, p)), d = ls.filter(l => done.has(l.id)).length;
    $$('#paths button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === p));
    $('#pn').textContent = P[2]; $('#pt').textContent = P[3]; $('#pc').textContent = `${d}/${ls.length}`;
    $('#ps').textContent = `lessons done. About ${hours(ls.filter(l => !done.has(l.id)).reduce((s, l) => s + l.min, 0))} of reading left.`; $('#pb').style.width = d / ls.length * 100 + '%';
    $('#list').innerHTML = topics.map(t => { const x = ls.filter(l => l.topic === t.id); return x.length ? `<section class="topic"><header><h3><a href="#topic-${t.id}">${esc(t.name)}</a></h3><p class="soft">${esc(t.lede)}</p></header><ul class="les">${x.map(row).join('')}</ul></section>` : '' }).join('');
  };
  $('#paths').onclick = e => { const p = e.target.dataset.p; if (p) { store.set('path', p); paint() } };
  paint();
}
async function topic(id) {
  const i = topics.findIndex(t => t.id === id), t = topics[i], ls = lessons.filter(l => l.topic === id), ps = (await load('problems')).filter(p => ls.some(l => l.id === p[5]));
  const P = topics[i - 1], N = topics[i + 1];
  return () => { view.innerHTML = `<div class="view"><header class="band head"><p class="crumb"><a href="#home">All lessons</a></p><h1 class="rv">${words(t.name)}</h1><p>${esc(t.title)}. ${esc(t.lede)}</p></header><section class="band" style="padding-top:0"><ul class="les">${ls.map(l => row({ ...l, desc: l.crux })).join('')}</ul></section>
${ps.length ? `<section class="band" style="padding-top:0"><h2>Practice problems solved here</h2>${probTable(ps)}</section>` : ''}
<section class="band" style="padding-top:0"><h2>References</h2><ol class="refs" style="margin-top:20px">${t.refs.map(([u, n, s]) => `<li><a href="${esc(u)}">${esc(n)}</a><small>${esc(s)}</small></li>`).join('')}</ol><nav class="pager" aria-label="More topics">${P ? `<a href="#topic-${P.id}"><small>Previous topic</small><b>${esc(P.name)}</b></a>` : ''}${N ? `<a href="#topic-${N.id}"><small>Next topic</small><b>${esc(N.name)}</b></a>` : ''}</nav></section></div>` };
}
async function lesson(l) {
  const r = await fetch(`lessons/${l.id}.html`); if (!r.ok) throw Error(l.id);
  const body = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('main').innerHTML;
  const i = lessons.indexOf(l), P = lessons[i - 1], N = lessons[i + 1], t = topics.find(t => t.id === l.topic);
  return () => {
    view.innerHTML = `<div class="view"><header class="band head"><p class="crumb"><a href="#home">All lessons</a> / <a href="#topic-${t.id}">${esc(t.name)}</a> / ${l.num}</p><h1 class="rv" tabindex="-1">${words(l.name)}</h1><p>${esc(l.lede)}</p><div class="pills"><span class="lvl ${l.level}">${LEVEL[l.level]}</span><span class="pill">${l.min} min read</span>${l.meta.map(m => `<span class="pill">${esc(m)}</span>`).join('')}</div><div class="pills" style="margin-top:8px">${l.sources.map(s => `<a class="pill" href="${esc(s[0])}" title="${esc(s[3])}">${esc(s[2])}</a>`).join('')}<a class="pill" href="https://coderraj07.github.io/system-design-notes/${l.topic}/${l.id}.html">Original lesson</a></div></header>
<section class="panel short"><div class="split"><div><h2 style="font-size:16px;letter-spacing:-.01em;font-weight:600">In one minute</h2><p class="crux">${esc(l.crux)}</p></div><ol>${l.moves.map(m => `<li>${esc(m)}</li>`).join('')}<li><b>Watch out</b>${esc(l.trap)}</li></ol></div></section>
<div class="band wrap"><nav class="toc" aria-label="Chapters"><details${innerWidth >= 1060 ? ' open' : ''}><summary>Chapters</summary><ol>${l.toc.map(([a, n, b]) => `<li><a href="#${l.id}--${a}"><span>${n.replace(/^0/, '')}</span>${esc(b)}</a></li>`).join('')}</ol></details></nav>
<div><article>${body}</article><div class="finish" style="max-width:780px"><b>Finished this lesson?</b><button id="done"></button><a class="btn" style="background:#fff;color:var(--forest)" href="#practice" id="drill">Test yourself</a></div><nav class="pager" style="max-width:780px" aria-label="More lessons">${P ? `<a href="#${P.id}"><small>Previous</small><b>${esc(P.name)}</b></a>` : ''}${N ? `<a href="#${N.id}"><small>Next</small><b>${esc(N.name)}</b></a>` : ''}</nav></div></div></div>`;
    const b = $('#done'), paint = () => { const d = done.has(l.id); b.setAttribute('aria-pressed', d); b.textContent = d ? 'Done' : 'Mark as done' };
    b.onclick = () => { done.has(l.id) ? done.delete(l.id) : done.add(l.id); store.set('done', [...done]); paint() }; paint();
    $('#drill').onclick = () => store.set('deck', l.id);
    $$('.tbl,.figure,pre', view).forEach(e => { if (e.scrollWidth > e.clientWidth + 1) e.tabIndex = 0 });
    const links = Object.fromEntries($$('.toc a').map(a => [a.hash.slice(1), a]));
    spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && links[e.target.id]) { $$('.toc [aria-current]').forEach(a => a.removeAttribute('aria-current')); const a = links[e.target.id], n = $('.toc'); a.setAttribute('aria-current', 'true'); if (n.scrollHeight > n.clientHeight) n.scrollTop = a.offsetTop - n.offsetTop - n.clientHeight / 2 } }), { rootMargin: '-20% 0px -70% 0px' });
    $$('article .chapter').forEach(s => spy.observe(s));
  };
}
async function problems() {
  const ps = await load('problems'), cats = [...new Set(ps.map(p => p[4]))].sort(), lv = [...new Set(ps.map(p => p[3]))];
  return () => {
    view.innerHTML = `<div class="view band tool"><h1 class="rv">${words('63 practice problems with worked answers')}</h1><p class="soft">Each opens on HLD Arena. Try it first, then check the sizing, failure handling and cost table in the lesson.</p><div class="filters"><select id="pl" aria-label="Level"><option value="">All levels</option>${lv.map(x => `<option>${x}</option>`).join('')}</select><select id="pk" aria-label="Category"><option value="">All categories</option>${cats.map(x => `<option>${esc(x)}</option>`).join('')}</select></div><p class="small soft" id="pcn" role="status"></p><div id="pt2"></div></div>`;
    const f = () => { const x = ps.filter(p => (!$('#pl').value || p[3] === $('#pl').value) && (!$('#pk').value || p[4] === $('#pk').value)); $('#pcn').textContent = x.length + (x.length === 1 ? ' problem' : ' problems'); $('#pt2').innerHTML = x.length ? probTable(x) : '<p>No problem matches both filters. Widen one of them.</p>' };
    $('#pl').onchange = $('#pk').onchange = f; f();
  };
}
async function practice() {
  const all = (await load('quiz')).map((q, i) => [...q, q[0] + ':' + q[2].slice(0, 60)]);
  return () => {
    const known = new Set(store.get('known', [])); let deck = [], cur, open;
    view.innerHTML = `<div class="view band tool"><h1 class="rv">${words('Answer out loud, then check')}</h1><p class="soft">${all.length.toLocaleString()} questions from the lessons, including the follow-ups interviewers like to ask.</p><div class="filters"><select id="deck" aria-label="Questions from"><option value="">Every lesson</option>${topics.map(t => `<optgroup label="${esc(t.name)}">${lessons.filter(l => l.topic === t.id).map(l => `<option value="${l.id}">${l.num} ${esc(l.name)}</option>`).join('')}</optgroup>`).join('')}</select></div><div class="flash" id="card" aria-live="polite"></div><p class="small soft" id="score"></p></div>`;
    const sel = $('#deck'); sel.value = store.get('deck', ''); if (sel.selectedIndex < 0) sel.value = '';
    const pool = () => all.filter(q => !sel.value || q[0] === sel.value);
    const start = () => { deck = pool().filter(q => !known.has(q[4])); for (let i = deck.length; i > 1;) { const j = Math.random() * i-- | 0;[deck[i], deck[j]] = [deck[j], deck[i]] } next() };
    const next = () => { cur = deck.shift(); open = false; draw() };
    const draw = () => {
      const p = pool(), k = p.filter(q => known.has(q[4])).length; $('#score').textContent = `${k} of ${p.length} known in this set.`;
      $('#card').innerHTML = !cur ? `<h2>You know every question in this set.</h2><p>Pick another lesson, or go through these again.</p><div class="row"><button class="main" data-a="reset">Start this set again</button></div>`
        : `<a class="small soft" href="#${cur[0]}--${cur[1]}">${esc(byId[cur[0]].name)}</a><h2>${esc(cur[2])}</h2>${open ? `<p>${esc(cur[3])}</p>` : ''}<div class="row">${open ? '<button class="main" data-a="yes">I knew it</button><button data-a="no">Ask me again</button>' : '<button class="main" data-a="show">Show answer</button><button data-a="no">Skip</button>'}</div>`;
    };
    $('#card').onclick = e => { const a = e.target.dataset.a; if (!a) return; if (a === 'show') { open = true; draw() } else if (a === 'reset') { pool().forEach(q => known.delete(q[4])); store.set('known', [...known]); start() } else { if (a === 'yes') { known.add(cur[4]); store.set('known', [...known]) } else deck.push(cur); next() } $('#card button')?.focus({ preventScroll: true }) };
    sel.onchange = () => { store.set('deck', sel.value); start() }; start();
  };
}
async function wordlist() {
  const ws = await load('words');
  return () => {
    view.innerHTML = `<div class="view band tool"><h1 class="rv">${words('Every term, in plain words')}</h1><div class="filters"><input id="wq" type="search" placeholder="Filter ${ws.length.toLocaleString()} terms" aria-label="Filter terms"></div><p class="small soft" id="wn" role="status"></p><dl class="glossary words" id="wl"></dl><button id="wm" style="margin-top:20px">Show more</button></div>`;
    let n = 80; const f = () => { const q = $('#wq').value.trim().toLowerCase(), x = ws.filter(w => !q || w[0].toLowerCase().includes(q) || w[1].toLowerCase().includes(q)).sort((a, b) => q ? b[0].toLowerCase().startsWith(q) - a[0].toLowerCase().startsWith(q) : 0); $('#wn').textContent = x.length ? x.length + (x.length === 1 ? ' term' : ' terms') : 'No term matches. Try a shorter word.'; $('#wl').innerHTML = x.slice(0, n).map(w => `<dt>${esc(w[0])}</dt><dd>${esc(w[1])}<br>${w[2].slice(0, 4).map(s => `<a href="#${s}--words">${esc(byId[s].name.replace(/^Design (an? )?/, '').replace(/^./, c => c.toUpperCase()))}</a>`).join('')}</dd>`).join(''); $('#wm').hidden = x.length <= n; $('#wm').style.display = x.length <= n ? 'none' : '' };
    $('#wq').oninput = () => { n = 80; f() }; $('#wm').onclick = () => { n += 200; f() }; f();
  };
}
const F = [['dau', 'Daily active users', 10e6], ['act', 'Reads per user a day', 20], ['wr', 'Writes per user a day', 1], ['pk', 'Peak, times average', 5], ['kb', 'Size of one item, KB', 2], ['yr', 'Years kept', 5], ['rf', 'Copies of the data', 3], ['rps', 'Requests one server handles a second', 1000]];
const big = n => n >= 1e12 ? +(n / 1e12).toPrecision(3) + 'T' : n >= 1e9 ? +(n / 1e9).toPrecision(3) + 'B' : n >= 1e6 ? +(n / 1e6).toPrecision(3) + 'M' : n >= 1e4 ? +(n / 1e3).toPrecision(3) + 'K' : n >= 10 ? Math.round(n).toLocaleString() : String(+n.toPrecision(2));
const bytes = b => { let i = 0; while (b >= 1000 && i < 6) { b /= 1000; i++ } return +b.toPrecision(3) + ' ' + ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'][i] };
function estimate() {
  view.innerHTML = `<div class="view band tool"><h1 class="rv">${words('Estimate a system in a minute')}</h1><p class="soft">Change a number and read the working. The point is the right order of magnitude, not the exact figure. <a href="#numbers-and-estimation">Lesson 0.2</a> explains the method.</p><div class="est"><div class="fields">${F.map(([k, n]) => `<label for="e-${k}">${n}<input id="e-${k}" type="number" inputmode="decimal" min="0" step="any"></label>`).join('')}<button id="ereset" style="grid-column:1/-1;justify-self:start">Reset example</button></div><dl class="outs" id="outs" aria-live="polite"></dl></div></div>`;
  const s = store.get('est', {}); F.forEach(([k, , d]) => $('#e-' + k).value = s[k] ?? d);
  const calc = () => {
    const v = {}; F.forEach(([k]) => v[k] = Math.max(0, +$('#e-' + k).value || 0)); store.set('est', v);
    const D = 86400, r = v.dau * v.act / D, w = v.dau * v.wr / D, day = v.dau * v.wr * v.kb * 1000, tot = day * 365 * v.yr * v.rf, pk = (r + w) * v.pk, hot = v.dau * v.act * .2 * v.kb * 1000;
    $('#outs').innerHTML = [['Average reads', big(r) + '/s', `${big(v.dau)} × ${big(v.act)} ÷ 86,400 seconds`], ['Average writes', big(w) + '/s', `${big(v.dau)} × ${big(v.wr)} ÷ 86,400 seconds`], ['Peak requests', big(pk) + '/s', `(reads + writes) × ${big(v.pk)}`], ['Servers at peak', v.rps ? Math.max(pk ? 2 : 0, Math.ceil(pk / v.rps * 1.3)).toLocaleString() : 'Enter a rate', `peak ÷ ${big(v.rps)} a server, plus 30% headroom, at least two`], ['New data a day', bytes(day), `${big(v.dau * v.wr)} writes × ${big(v.kb)} KB`], [`Storage, ${big(v.yr)} years`, bytes(tot), `daily data × 365 × ${big(v.yr)} × ${big(v.rf)} copies`], ['Read bandwidth at peak', bytes(r * v.pk * v.kb * 1000) + '/s', `peak reads × ${big(v.kb)} KB`], ['Cache, upper bound', bytes(hot), "20% of a day's reads, as if none repeat"]].map(([a, b, c]) => `<div><dt>${a}</dt><dd>${b}</dd><dd>${c}</dd></div>`).join('');
  };
  $('.fields').oninput = calc; $('#ereset').onclick = () => { F.forEach(([k, , d]) => $('#e-' + k).value = d); calc() }; calc();
}

/* Routing: #home, #topic-<id>, #<lesson>, #<lesson>--<chapter> */
let shown = '';
async function route() {
  if (!byId) return;
  const h = location.hash.slice(1) || 'home', [page, part] = h.split('--'), my = ++turn;
  if (h === 'view') return;
  if (page === shown) { if (byId[page]) { const e = part && document.getElementById(h); e ? e.scrollIntoView() : scrollTo(0, 0) } return }
  const simple = { problems, practice, words: wordlist }, t = page.startsWith('topic-') && topics.find(t => t.id === page.slice(6)), l = byId[page];
  let draw;
  try { draw = l ? await lesson(l) : t ? await topic(t.id) : simple[page] ? await simple[page]() : page === 'estimate' ? estimate : home }
  catch { if (my === turn) { shown = ''; view.innerHTML = `<div class="band"><h2>That page did not load</h2><p>Check your connection, then try again.</p><button class="main" id="again" style="margin-top:16px">Try again</button></div>`; $('#again').onclick = route } return }
  if (my !== turn) return;
  spy?.disconnect(); const first = !shown; draw(); shown = page;
  const name = l ? l.name : t ? t.name : { problems: 'Practice problems', practice: 'Practice', words: 'Word list', estimate: 'Estimator' }[page];
  document.title = name ? name + ' · System design guide' : 'System design guide';
  const nav = simple[page] || page === 'estimate' ? page : 'home'; $$('.top nav a').forEach(a => a.hash === '#' + nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const e = part && document.getElementById(h); e ? e.scrollIntoView() : scrollTo(0, 0);
  if (!first && !e) view.focus({ preventScroll: true });
}
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const c = e.target.closest('.copy'); if (c) navigator.clipboard?.writeText($('code', c.parentElement).innerText).then(() => { c.textContent = 'Copied'; setTimeout(() => c.textContent = 'Copy', 1400) }, () => {});
  const a = e.target.closest('a[href^="#"]'); if (a) { if (innerWidth < 1060) a.closest('.toc details')?.removeAttribute('open'); if (a.hash === location.hash && a.id !== 'skip') route() }
});
$('#skip').onclick = e => { e.preventDefault(); view.focus() };
$('#theme').onclick = () => { const r = document.documentElement, dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; r.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('sdg-theme', r.dataset.theme) } catch {} };

/* Search: lessons, chapters and words */
const box = $('#box'), q = $('#q'), hits = $('#hits');
async function search() {
  const s = q.value.trim().toLowerCase(), ts = s.split(/\s+/).filter(Boolean);
  if (!ts.length) { hits.innerHTML = '<p class="soft">Try “hot key”, “idempotency” or “websocket”.</p>'; return }
  let ix, ws; try { [ix, ws] = await Promise.all([load('search'), load('words')]) } catch { hits.innerHTML = '<p>Search did not load. Check your connection and type again.</p>'; return }
  if (q.value.trim().toLowerCase() !== s) return;
  const sc = (...f) => { let n = 0; for (const t of ts) { const i = f.findIndex(x => x.toLowerCase().includes(t)); if (i < 0) return 0; n += [9, 4, 1][i] ?? 1 } return n }, out = [];
  lessons.forEach(l => { const n = sc(l.name, l.desc, l.lede); if (n) out.push([n + 6, '#' + l.id, l.name, `Lesson ${l.num}`]) });
  ix.forEach(([a, c, h, hs, b]) => { const n = sc(h, hs, b); if (n) out.push([n, `#${a}--${c}`, h, `${byId[a].name}${hs.split(' · ').filter(x => ts.some(t => x.toLowerCase().includes(t))).slice(0, 2).map(x => ' · ' + x).join('')}`]) });
  ws.forEach(w => { const n = sc(w[0]); if (n) out.push([n + (w[0].toLowerCase() === s ? 9 : -1), `#${w[2][0]}--words`, w[0], w[1]]) });
  out.sort((a, b) => b[0] - a[0]);
  hits.innerHTML = out.length ? out.slice(0, 40).map((o, i) => `<a href="${o[1]}"${i ? '' : ' class="sel"'}><b>${esc(o[2])}</b><span>${esc(o[3])}</span></a>`).join('') : '<p>Nothing found. Try one shorter word.</p>'; hits.scrollTop = 0;
}
const openBox = () => { if (!box.open) { box.showModal(); q.select(); search() } };
$('#find').onclick = openBox; q.oninput = search; hits.onclick = e => { if (e.target.closest('a')) box.close() }; box.onclick = e => { if (e.target === box) box.close() };
q.onkeydown = e => { const as = $$('a', hits), i = as.findIndex(a => a.classList.contains('sel')); if (e.key === 'Enter') { e.preventDefault(); as[i]?.click() } else if (/^Arrow(Up|Down)$/.test(e.key) && as.length) { e.preventDefault(); const n = as[Math.min(as.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))]; as[i]?.classList.remove('sel'); n.classList.add('sel'); n.scrollIntoView({ block: 'nearest' }) } };
addEventListener('keydown', e => { if (e.key === '/' && !e.metaKey && !e.ctrlKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); openBox() } });

const boot = () => Promise.all([load('topics'), load('lessons')]).then(([t, l]) => { topics = t; lessons = l; byId = Object.fromEntries(l.map(x => [x.id, x])); return route() }).catch(() => { view.innerHTML = '<div class="band"><h2>The guide did not load</h2><p>It needs to be served from a web address, not opened as a file. Check your connection and reload.</p></div>' });
boot();
}
