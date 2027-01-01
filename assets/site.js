/* Live TMS field on a cortex. No libraries.
   Field: closed-form solution for magnetic dipoles outside a spherically
   symmetric conductor (Sarvas 1987, by reciprocity). Coil = layer of dipoles. */
(() => {
'use strict';
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- page furniture ---------- */
const bar = $('.bar'), nav = $('#nav'), menu = $('.menu');
const solid = () => bar.classList.toggle('solid', scrollY > innerHeight * .6 || nav.classList.contains('open'));
addEventListener('scroll', solid, {passive: true}); solid();
const setMenu = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu'; solid(); };
menu.onclick = () => setMenu(!nav.classList.contains('open'));
nav.onclick = e => { if (e.target.closest('a')) setMenu(false); };
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

const box = $('#box');
$$('.zoom').forEach(b => b.onclick = () => { const i = $('img', box); i.src = b.dataset.full; i.alt = b.getAttribute('aria-label').replace(/^Enlarge[^:]*: /, ''); box.showModal(); });
box.onclick = e => { if (e.target === box || e.target.closest('.close')) box.close(); };

const film = $('#film'), reel = $('video', film);
const show = (src, poster) => { reel.poster = poster; reel.src = src; film.showModal(); reel.play().catch(() => {}); };
$('.watch').onclick = () => show('videos/mist-making-of.mp4', 'videos/mist-making-of-poster.jpg');
$$('.play').forEach(a => a.onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(a.getAttribute('href'), a.dataset.poster); });
film.onclick = e => { if (e.target === film || e.target.closest('.close')) film.close(); };
film.onclose = () => reel.pause();

/* front panel: a scope that holds still. Pointing at a link sweeps in that link's pulse train once, then stops, so it doesn't pull the eye from the text. */
{
  const el = $('#scope'), g = el.getContext('2d'), name = $('#chan'), sort = $('#wave');
  const saw = (t, p) => ((t % p) + p) % p, box = (x, a, b) => x >= a && x < b ? 1 : 0;
  const WAVES = { // t in divisions; ten divisions across the screen
    idle: ['', t => 0],
    sym: ['Symmetric biphasic', t => { const x = saw(t, 1.25); return box(x, .2, .42) - box(x, .42, .64); }],
    bi: ['Bidirectional', t => { const x = saw(t, 2); return box(x, .3, .55) - box(x, 1.3, 1.55); }],
    uni: ['Unidirectional', t => box(saw(t, 1), .3, .55)],
    burst: ['Burst', t => { const x = saw(t, 2.5); return x < 1.2 ? box(saw(x, .4), .1, .24) * 1 : 0; }],
    brief: ['Brief pulse', t => { const x = saw(t, 2.5); return box(x, .4, .62) - box(x, 1.65, 1.87); }],
    ultra: ['Ultrabrief pulse', t => { const x = saw(t, 1.25); return box(x, .3, .37) - box(x, .92, .99); }]
  };
  let wave = 'sym', W = 0, H = 0, dpr = 1, ys, beam = 0, clock = 0, y = 0, last = 0, run = false; const PERIOD = 900;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = Math.round(el.clientWidth * dpr); H = Math.round(el.clientHeight * dpr); if (!W || (el.width === W && el.height === H)) return; el.width = W; el.height = H; ys = new Float32Array(W + 1); beam = 0; };
  const MID = .42, level = v => H * MID - v * H * .29;
  const put = (x, now) => { const target = WAVES[wave][1](x / W * 10 + clock); y += (target - y) * (1 - Math.exp(-14 / dpr / (W / dpr / 330))); ys[x] = y + (Math.random() - .5) * .022; };
  function paint(now) {
    g.clearRect(0, 0, W, H); g.lineWidth = dpr; g.strokeStyle = '#ffffff14'; g.beginPath();
    for (let i = 1; i < 10; i++) { const x = Math.round(i * W / 10) + .5; g.moveTo(x, 0); g.lineTo(x, H); } for (let i = 1; i < 6; i++) { const v = Math.round(i * H / 6) + .5; g.moveTo(0, v); g.lineTo(W, v); } g.stroke();
    g.strokeStyle = '#ffffff3d'; g.beginPath(); for (let i = 1; i < 50; i++) { const x = Math.round(i * W / 50) + .5, k = (i % 5 ? 2 : 4) * dpr; g.moveTo(x, H * MID - k); g.lineTo(x, H * MID + k); } g.stroke();
    g.lineJoin = g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
    const step = Math.max(8, Math.round(W / 60));
    for (const [w, a, c] of [[9, .10, '242,58,64'], [4.5, .26, '242,58,64'], [1.7, 1, '255,120,112']]) for (let s = 0; s < W; s += step) {
      const f = 1;
      g.lineWidth = w * dpr; g.strokeStyle = `rgba(${c},${a * f * f})`; g.beginPath(); let pen = false;
      for (let x = s; x <= Math.min(W, s + step); x++) { if (run && x > beam && x < beam + W * .035) { pen = false; continue; } const v = level(ys[x]); pen ? g.lineTo(x, v) : g.moveTo(x, v); pen = true; } g.stroke();
    }
    if (run) { const x = Math.min(W, beam), v = level(y), r = g.createRadialGradient(x, v, 0, x, v, 11 * dpr); r.addColorStop(0, '#fff'); r.addColorStop(.22, '#ff9d94'); r.addColorStop(1, '#f23a4000'); g.fillStyle = r; g.fillRect(x - 12 * dpr, v - 12 * dpr, 24 * dpr, 24 * dpr); }
    g.globalCompositeOperation = 'source-over';
  }
  const still = () => { size(); if (!W) return; clock = 0; y = 0; for (let x = 0; x <= W; x++) put(x, 0); paint(0); };
  function sweep(now) {
    const dt = Math.min(60, now - (last || now)); last = now; const to = beam + dt / PERIOD * W;
    for (let x = Math.ceil(beam); x <= Math.min(W, to); x++) put(x, now); beam = to; if (beam >= W) run = false; paint(now); if (run) requestAnimationFrame(sweep);
  }
  const pick = a => { if (wave === a.dataset.w && a.classList.contains('live')) return; wave = a.dataset.w; name.textContent = a.dataset.n; sort.textContent = WAVES[wave][0]; $$('.front a').forEach(x => x.classList.toggle('live', x === a)); if (calm) return still(); beam = 0; y = 0; last = 0; if (!run) { run = true; requestAnimationFrame(sweep); } };
  $$('.front a').forEach(a => { a.addEventListener('pointerenter', () => pick(a)); a.addEventListener('focus', () => pick(a)); });
  sort.textContent = WAVES[wave][0];
  still(); new ResizeObserver(() => { if (!run) still(); }).observe(el);
}

const papers = $$('.paper'), more = $('#more'); let group = '', all = false;
const showPapers = () => { let n = 0; papers.forEach(p => { const ok = !group || p.dataset.group === group; if (ok) n++; p.hidden = !ok || (!group && !all && n > 8); }); more.hidden = !!group; more.textContent = all ? 'Show fewer papers' : 'Show more papers'; };
$$('.filters button').forEach(b => b.onclick = () => { group = b.dataset.g; $$('.filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); showPapers(); });
more.onclick = () => { const y = more.getBoundingClientRect().top; all = !all; showPapers(); if (all) $('a', papers[8]).focus({preventScroll: true}); else scrollBy({top: more.getBoundingClientRect().top - y, behavior: 'instant'}); };
showPapers();

$$('.soon').forEach(b => { if (new Date() > new Date(b.dataset.until)) b.remove(); }); // the Upcoming label drops off by itself after the event

const form = $('#form');
form.addEventListener('submit', e => { // Formspree takes it from here: its page asks for the human check, then sends the message
  let bad = null;
  [form.elements.name, form.elements.email].forEach(i => {
    const err = i.nextElementSibling, empty = !i.value.trim(), wrong = !empty && !i.checkValidity();
    if (i.name === 'email') err.textContent = wrong ? 'That email address looks incomplete.' : 'Where can I email you back?';
    err.hidden = !(empty || wrong); i.setAttribute('aria-invalid', empty || wrong); if ((empty || wrong) && !bad) bad = i;
  });
  if (bad) { e.preventDefault(); bad.focus(); }
});

/* Keep in touch: each keystroke is an action potential. It jumps down the axon from node to node and the butterfly
   at the far end twitches. Type fast and it lifts off. Hover on the neuron to send one signal;
   click it and the signal sends the butterfly on a lap around the section and home again. */
(() => {
  // where things are in the two drawings (images/neuron.webp and neuron-small.webp), in thousandths of the image width
  const MAP = {"wide":{"h":840,"soma":[310,400,56],"segs":[[[403,509],[409,516],[417,524],[424,531],[432,539],[440,546],[448,553],[456,559],[464,566]],[[474,573],[482,579],[491,585],[500,590],[509,596],[519,601],[528,605],[538,610],[548,614]],[[559,618],[569,621],[579,624],[589,627],[600,629],[610,630],[621,631],[631,632],[642,632]],[[654,631],[664,630],[674,628],[685,625],[695,622],[704,618],[714,613],[723,607],[732,601]],[[741,594],[749,587],[756,579],[763,571],[769,563],[775,554],[781,545],[786,536],[791,527]],[[796,515],[799,506],[803,496],[806,486],[809,476],[812,466],[814,455],[817,445],[818,434]],[[820,422],[822,412],[823,402],[824,391],[825,381],[825,370],[826,360],[826,349],[826,338]],[[827,326],[826,316],[826,305],[826,295],[825,284],[825,274],[824,263],[823,253],[822,242]]],"inlets":[[[33,415],[45,415],[60,417],[75,421],[88,429],[101,437],[116,441],[131,441],[147,438],[158,436],[174,433],[190,429],[206,425],[222,421],[238,418],[254,413],[269,409],[310,400]],[[40,251],[57,247],[70,251],[81,260],[92,271],[105,280],[123,292],[137,301],[150,310],[164,320],[177,329],[192,337],[211,348],[225,356],[239,364],[253,373],[267,381],[310,400]],[[45,496],[51,486],[60,473],[71,461],[84,452],[99,447],[115,444],[131,441],[147,438],[158,436],[174,433],[190,429],[206,425],[222,421],[238,418],[254,413],[269,409],[310,400]],[[49,361],[58,368],[73,373],[88,376],[105,376],[121,374],[137,370],[152,365],[166,357],[175,352],[188,346],[202,345],[216,351],[230,359],[244,367],[258,375],[272,383],[310,400]],[[54,203],[67,204],[73,218],[77,238],[81,253],[92,270],[105,280],[123,292],[137,301],[155,314],[168,323],[187,335],[201,343],[220,353],[235,361],[253,373],[267,381],[310,400]],[[55,555],[69,545],[83,537],[96,528],[109,518],[126,505],[137,493],[145,480],[149,465],[155,447],[165,437],[180,432],[195,427],[217,423],[233,419],[249,415],[264,410],[310,400]],[[61,600],[77,599],[92,594],[113,590],[129,589],[148,586],[160,577],[171,566],[186,549],[196,536],[209,519],[219,506],[229,493],[243,476],[253,463],[267,446],[277,434],[310,400]],[[62,302],[72,296],[86,288],[100,285],[114,288],[128,295],[137,301],[150,310],[164,320],[177,329],[192,337],[206,345],[216,351],[230,359],[244,367],[258,375],[272,383],[310,400]],[[91,657],[107,660],[119,647],[126,634],[136,615],[145,601],[157,583],[168,570],[182,554],[192,541],[206,523],[216,510],[229,493],[240,480],[253,463],[263,450],[277,434],[310,400]],[[99,492],[109,498],[122,502],[130,498],[140,489],[146,475],[149,465],[153,451],[162,440],[170,435],[185,430],[201,426],[211,424],[228,420],[243,416],[254,413],[269,409],[310,400]],[[106,156],[117,170],[128,181],[143,197],[154,210],[165,222],[179,238],[191,250],[202,262],[219,274],[234,278],[249,282],[264,293],[271,307],[277,322],[285,342],[291,357],[310,400]],[[127,691],[121,675],[121,655],[125,640],[133,620],[142,606],[154,587],[168,570],[179,558],[192,541],[202,528],[216,510],[229,493],[240,480],[253,463],[263,450],[277,434],[310,400]],[[130,111],[136,128],[144,147],[153,160],[167,176],[180,187],[198,199],[216,207],[228,214],[239,231],[247,245],[256,265],[263,286],[269,301],[277,322],[283,337],[291,357],[310,400]],[[173,728],[171,711],[173,689],[175,668],[179,646],[186,626],[189,610],[189,589],[186,569],[188,550],[199,532],[212,515],[222,502],[236,485],[250,467],[263,450],[277,434],[310,400]],[[198,303],[201,308],[204,318],[205,323],[204,331],[205,335],[208,342],[213,348],[217,350],[225,356],[230,359],[239,364],[249,370],[253,373],[262,378],[267,381],[277,386],[310,400]],[[207,80],[202,96],[201,112],[203,133],[207,149],[215,170],[221,185],[227,200],[235,220],[242,235],[251,255],[258,270],[263,286],[271,306],[277,322],[285,342],[291,357],[310,400]]],"tips":[[[820,220],[820,200],[820,180],[822,155],[828,137],[844,120],[860,110],[866,90],[861,71],[853,48]],[[820,220],[820,200],[820,175],[823,150],[833,129],[849,118],[872,111],[896,115],[919,123],[943,132]],[[820,220],[820,200],[820,175],[817,153],[799,140],[782,131],[760,119],[739,110],[719,119],[700,135]],[[820,220],[820,200],[820,175],[819,157],[804,142],[786,133],[765,121],[750,109],[739,88],[727,73]],[[820,220],[820,195],[820,170],[812,147],[791,136],[765,121],[747,105],[741,80],[755,67],[780,50]]],"perch":[820,20]},"slim":{"h":540,"soma":[210,250,35],"segs":[[[275,320],[280,326],[287,332],[293,337],[299,343],[306,349],[313,354],[319,359],[326,364]],[[339,373],[346,377],[353,382],[360,386],[368,391],[375,395],[383,399],[391,403],[398,406]],[[412,413],[420,416],[428,419],[436,422],[444,425],[452,428],[460,431],[468,433],[476,436]],[[491,440],[499,442],[508,444],[516,445],[524,447],[533,448],[541,450],[550,451],[558,452]],[[574,453],[582,454],[590,454],[599,455],[607,455],[616,455],[625,454],[633,454],[642,453]],[[657,452],[665,451],[674,449],[682,448],[690,446],[699,444],[707,442],[715,439],[723,436]],[[738,431],[745,427],[753,424],[760,419],[768,415],[775,410],[782,406],[789,400],[795,395]],[[806,384],[812,378],[817,371],[822,364],[827,357],[831,350],[835,342],[839,335],[842,327]]],"inlets":[[[25,213],[23,204],[31,197],[42,195],[50,195],[62,197],[75,199],[84,201],[97,203],[110,205],[122,208],[131,211],[143,216],[154,222],[162,227],[173,233],[184,239],[210,250]],[[40,381],[40,372],[41,360],[47,350],[56,341],[66,334],[77,326],[87,318],[97,310],[104,305],[116,299],[127,293],[139,287],[151,281],[163,275],[174,268],[184,261],[210,250]],[[53,262],[58,270],[63,277],[73,285],[80,290],[86,295],[97,300],[104,301],[112,299],[124,295],[131,291],[139,287],[151,281],[159,277],[166,273],[177,266],[184,261],[210,250]],[[58,169],[55,177],[55,185],[62,193],[68,196],[80,200],[88,201],[97,203],[110,205],[118,207],[131,211],[139,214],[146,218],[158,224],[165,229],[177,235],[184,239],[210,250]],[[72,115],[79,110],[90,111],[100,117],[110,125],[120,134],[126,140],[135,150],[141,161],[147,173],[150,185],[152,198],[153,206],[156,217],[163,226],[173,233],[184,239],[210,250]],[[95,434],[100,426],[109,417],[116,407],[123,396],[129,384],[135,373],[142,362],[150,351],[156,345],[167,338],[178,331],[186,324],[191,313],[194,301],[197,289],[200,276],[210,250]],[[122,53],[128,64],[139,70],[149,77],[159,86],[168,96],[176,106],[184,116],[192,126],[201,137],[209,147],[214,157],[216,169],[213,181],[210,194],[207,206],[205,219],[210,250]],[[158,489],[152,476],[148,465],[150,449],[156,438],[164,428],[176,417],[183,408],[187,397],[189,380],[190,367],[190,354],[191,336],[191,323],[193,310],[196,293],[199,280],[210,250]]],"tips":[[[850,300],[849,287],[849,269],[846,258],[837,245],[827,239],[811,230],[801,223],[788,213],[790,197]],[[850,300],[850,281],[848,264],[841,249],[827,239],[811,230],[795,221],[779,217],[766,222],[756,237]],[[850,300],[849,287],[850,275],[850,256],[852,244],[858,228],[864,218],[868,203],[867,194],[855,180]],[[850,300],[850,281],[850,263],[852,244],[858,228],[875,212],[892,207],[909,209],[925,217],[944,233]]],"perch":[850,155]}};
  const sec = $('#contact-me'), el = $('#nerve'), g = el.getContext('2d'), msg = form.elements.message, load = f => { const i = new Image(); i.src = 'images/' + f; i.onload = () => layout(); return i; }, ready = i => i.complete && i.naturalWidth;
  const PIC = {wide: load('neuron.webp'), slim: load('neuron-small.webp')}, bf = load('butterfly-sketch.webp');
  const HOP = 52, IN = 130, RED = '242,58,64', spikes = [], puffs = [], trail = [];
  let W = 0, H = 0, S, segs, inlets, tips, perch, pic, hot, mask, box, unit = 1, seen = false, on = false, last = 0, energy = 0, phase = 0, lift = 0, trip = null, spot = null, hello = false;
  const line = (c, P, w, col) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  const sheet = () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(box[2] * box[4]); c.height = Math.round(box[3] * box[4]); x.scale(box[4], box[4]); return x; };
  function layout() {
    const b = sec.getBoundingClientRect(), f = msg.getBoundingClientRect(), wide = innerWidth > 1000, M = MAP[wide ? 'wide' : 'slim'], pad = $('h2', sec).getBoundingClientRect().left - b.left, gap = $('.gap', sec).getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = b.width; H = b.height; pic = PIC[wide ? 'wide' : 'slim']; if (!W) return;
    const w = wide ? Math.min(700, W - pad * .5 - (f.right - b.left) - 10) : Math.min(520, W - pad * 2 + 12), q = w / 1000, x = wide ? f.right - b.left + 10 : pad - 6, y = wide ? f.top - b.top + f.height * .5 - M.soma[1] * q : gap.top - b.top;
    const at = p => [p[0] * q, p[1] * q]; box = [x, y, w, M.h * q, dpr]; unit = q * 1.7;
    S = [...at(M.soma), M.soma[2] * q]; segs = M.segs.map(P => P.map(at)); inlets = M.inlets.map(P => P.map(at)); tips = M.tips.map(P => P.map(at)); const p = at(M.perch); perch = [p[0] + x, p[1] + y - 58 * unit * .72];
    el.width = Math.round(W * dpr); el.height = Math.round(H * dpr);
    if (ready(pic)) { hot = sheet(); hot.drawImage(pic, 0, 0, box[2], box[3]); hot.globalCompositeOperation = 'source-in'; hot.fillStyle = '#ff4a4f'; hot.fillRect(0, 0, box[2], box[3]); mask = sheet(); }
    draw(performance.now());
  }
  const along = (P, t) => { const n = P.length - 1, x = Math.max(0, Math.min(.9999, t)) * n, i = Math.floor(x), f = x - i; const q = k => P[Math.max(0, Math.min(n, k))], c = k => .5 * (2 * q(i)[k] + (q(i + 1)[k] - q(i - 1)[k]) * f + (2 * q(i - 1)[k] - 5 * q(i)[k] + 4 * q(i + 1)[k] - q(i + 2)[k]) * f * f + (3 * q(i)[k] - q(i - 1)[k] - 3 * q(i + 1)[k] + q(i + 2)[k]) * f * f * f); return [c(0), c(1)]; };
  function draw(now) {
    if (!box) return; const dpr = el.width / W, u = unit, q = box[2] / 1000; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.width, el.height); g.setTransform(dpr, 0, 0, dpr, 0, 0); if (ready(pic)) g.drawImage(pic, ...box.slice(0, 4));
    // each part glows for the most recent spike through it: a soft red light, and the pencil lines themselves turn red
    const fade = (t, k) => t < 0 ? 0 : Math.exp(-t / k), glow = (d, k) => spikes.reduce((m, s) => Math.max(m, fade(now - s.t - d, k)), 0);
    if (mask && spikes.length) {
      const m = mask; m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, box[2], box[3]); const lit = (P, w, a) => { if (a > .03) line(m, P, w, `rgba(${RED},${a})`); };
      for (const s of spikes) { const t = now - s.t, D = inlets[s.d]; if (t < IN + 60) { const i = Math.min(D.length - 1, Math.floor(t / IN * D.length)); lit(D.slice(Math.max(0, i - 5), i + 1), 24 * q, 1); } }
      const k = glow(IN, 130); if (k > .03) { m.beginPath(); m.arc(S[0], S[1], S[2] * 1.9, 0, 7); const c = m.createRadialGradient(S[0], S[1], S[2] * .3, S[0], S[1], S[2] * 1.9); c.addColorStop(0, `rgba(${RED},${k})`); c.addColorStop(1, `rgba(${RED},0)`); m.fillStyle = c; m.fill(); }
      segs.forEach((P, i) => lit(P, 36 * q, glow(IN + 30 + i * HOP, 85))); const e = glow(IN + 30 + segs.length * HOP, 150); tips.forEach(P => lit(P, 26 * q, e));
      g.globalAlpha = .34; g.drawImage(m.canvas, ...box.slice(0, 4)); g.globalAlpha = 1; m.globalCompositeOperation = 'source-in'; m.drawImage(hot.canvas, 0, 0, box[2], box[3]); g.drawImage(m.canvas, ...box.slice(0, 4)); g.drawImage(m.canvas, ...box.slice(0, 4));
    }
    for (const p of puffs) { const t = (now - p.t) / 420; if (t < 0 || t > 1) continue; g.beginPath(); g.arc(p.x + p.dx * t, p.y - 26 * u * t, 2.4 * u * (1 - t * .5), 0, 7); g.fillStyle = `rgba(${RED},${1 - t})`; g.fill(); }
    for (const p of trail) { const t = (now - p.t) / 2200; if (t < 1) { g.beginPath(); g.arc(p.x, p.y, 1.8, 0, 7); g.fillStyle = `rgba(${RED},${.8 * (1 - t)})`; g.fill(); } }
    let x = perch[0], y = perch[1] - lift, tilt = -.16 + Math.sin(phase * .5) * .05 * Math.min(1, energy);
    if (trip) { const p = along(trip.P, trip.k), q = along(trip.P, Math.min(1, trip.k + .01)); x = p[0]; y = p[1]; tilt = Math.max(-.7, Math.min(.7, (q[0] - p[0]) * .06)); }
    const z = 134 * u / 300, fold = Math.cos(Math.min(1.35, .12 + 1.3 * Math.min(1, energy) * (.5 - .5 * Math.cos(phase))));
    if (ready(bf)) { g.save(); g.translate(x, y); g.rotate(tilt); g.scale(z, z); for (const s of [-1, 1]) g.drawImage(bf, s < 0 ? 0 : 210, 0, 210, 420, s < 0 ? -150 * fold : 0, -165, 150 * fold, 300); g.drawImage(bf, 195, 175, 31, 154, -11, -40, 22, 110); g.restore(); }
    spot = [x, y];
  }
  function step(now) {
    const dt = Math.min(50, now - last || 16); last = now;
    for (const s of spikes) if (!s.hit && now - s.t > IN + 30 + segs.length * HOP) { s.hit = true; if (s.launch) fly(); energy = Math.min(1.6, energy + .55); tips.forEach(Q => { const e = Q[Q.length - 1]; for (let i = 0; i < 3; i++) puffs.push({t: now + i * 40, x: box[0] + e[0] + (Math.random() - .5) * 6, y: box[1] + e[1] - 7 * unit, dx: (Math.random() - .5) * 18}); }); }
    while (spikes.length && now - spikes[0].t > IN + segs.length * HOP + 900) spikes.shift();
    while (puffs.length && now - puffs[0].t > 600) puffs.shift(); while (trail.length && now - trail[0].t > 2200) trail.shift();
    if (trip) { energy = 1.1; trip.k += dt / trip.ms; if (!trip.dot || now - trip.dot > 70) { trip.dot = now; const p = along(trip.P, trip.k); trail.push({t: now, x: p[0], y: p[1]}); } if (trip.k >= 1) { if (trip.home) { trip = null; energy = .8; } else trip = {k: 0, ms: 2600, home: true, P: [[W + 120, H * .5], [W * .93, H * .3], [perch[0] - 90 * unit, perch[1] - 50], perch]}; } }
    else energy *= Math.exp(-dt / 520);
    phase += dt * (.012 + .016 * Math.min(1, energy)); const up = Math.max(0, energy - .75) * 58 * unit; lift += (up - lift) * (1 - Math.exp(-dt / 160));
    draw(now); if (seen && (spikes.length || puffs.length || trail.length || trip || energy > .004 || lift > .1)) requestAnimationFrame(step); else on = false;
  }
  const go = () => { if (!on && seen && !calm) { on = true; last = 0; requestAnimationFrame(step); } };
  function fire(launch) { const now = performance.now(); if (calm || (!launch && spikes.length && now - spikes[spikes.length - 1].t < 45)) return; spikes.push({t: now, d: Math.floor(Math.random() * inlets.length), launch}); go(); }
  form.addEventListener('input', () => fire());
  const at = e => { const b = sec.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  sec.addEventListener('pointermove', e => { if (calm || !spot || trip) return; const p = at(e); if (Math.hypot(p[0] - spot[0], p[1] - spot[1]) < 62 * unit) { energy = Math.min(1.5, energy + .12); go(); } });
  // is the pointer on the drawing: cell body, any dendrite, the axon or its tips
  const onCell = p => { if (!box) return false; const x = p[0] - box[0], y = p[1] - box[1], r = Math.max(13, 13 * unit); return Math.hypot(x - S[0], y - S[1]) < S[2] * 1.5 || [inlets, segs, tips].some(A => A.some(P => P.some(q => Math.hypot(q[0] - x, q[1] - y) < r))); };
  const onFly = p => spot && Math.hypot(p[0] - spot[0], p[1] - spot[1]) < 62 * unit;
  let over = false;
  sec.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const was = over; over = !e.target.closest('form') && onCell(at(e)); if (over && !was && !trip) fire(); });
  sec.addEventListener('pointerleave', () => { over = false; });
  sec.addEventListener('click', e => { if (trip || spikes.some(s => s.launch && !s.hit) || e.target.closest('form,a')) return; const p = at(e); if (onCell(p) || onFly(p)) fire(true); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !hello) { hello = true; setTimeout(() => fire(), 900); } else go(); }).observe(sec);
  new ResizeObserver(layout).observe(sec); document.fonts && document.fonts.ready.then(layout);
  function fly() { const p = [perch[0], perch[1] - lift]; trip = {k: 0, ms: 4200, P: [p, [W * .7, H * .2], [W * .48, H * .5], [W * .3, H * .74], [W * .2, H * .5], [W * .36, H * .36], [W * .5, H * .62], [W * .68, H * .8], [W * .84, H * .5], [W + 120, H * .12]]}; go(); }
})();

/* ---------- coil controls ---------- */
let kind = '8', size = 35, R = 35, onCoil = () => {};
const slider = $('#size');
slider.oninput = () => { size = +slider.value; onCoil(); };
let onMontage = () => {}, onTms = () => {}, onDbs = () => {}, onFus = () => {}, offFus = () => {};
const LABEL = {tms: 'Zhi’s own cortex, from an MRI, drawn in zeros and ones, under a magnetic stimulation coil. Red shows where the induced electric field is strongest. Drag the coil to move it.',
  d: 'Zhi’s own cortex, faded to a ghost of zeros and ones, with two deep brain stimulation leads reaching the subcallosal cingulate. An illustration, not a field simulation. Tap a contact to make it active.',
  u: 'Zhi’s own cortex, faded to a ghost of zeros and ones, with a focused ultrasound transducer on the head and its beam converging deep in the brain. An illustration, not an acoustic simulation. Drag the transducer to move it.',
  e: 'Zhi’s own cortex, from an MRI, drawn in zeros and ones, with two electroconvulsive therapy electrodes. Red shows where the electric field is strongest. Drag an electrode to move it.'};
const tmsBtn = $('[data-k="tms"]'), coilMenu = $('#coils'); let coil = '8';
const choose = mode => { const was = kind, e = mode === 'e', d = mode === 'd', u = mode === 'u', m = e || d || u; $('#brain').setAttribute('aria-label', LABEL[m ? mode : 'tms']); kind = m ? mode : coil; slider.max = e ? 55 : 70; slider.parentNode.firstChild.textContent = e ? 'Electrode size' : d ? 'Amplitude' : u ? 'Focal depth' : 'Coil size';
  if (was === 'u' && !u) offFus(); if (e && was !== 'e') onMontage('bt'); if (d && was !== 'd') onDbs(); if (u && was !== 'u') onFus(); if (!m && (was === 'e' || was === 'd' || was === 'u')) onTms(); size = +slider.value; $$('[data-k]').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === mode)); onCoil(); };
const showMenu = on => { coilMenu.hidden = !on; tmsBtn.setAttribute('aria-expanded', on); };
tmsBtn.onclick = () => { if (kind === 'e' || kind === 'd' || kind === 'u') choose('tms'); showMenu(coilMenu.hidden); };
$('[data-k="e"]').onclick = () => { showMenu(false); choose('e'); };
$('[data-k="d"]').onclick = () => { showMenu(false); choose('d'); };
$('[data-k="u"]').onclick = () => { showMenu(false); choose('u'); };
$$('[data-coil]').forEach(b => b.onclick = () => { coil = b.dataset.coil; $$('[data-coil]').forEach(x => x.setAttribute('aria-checked', x === b)); tmsBtn.setAttribute('aria-label', 'TMS, ' + b.textContent + ' coil'); showMenu(false); tmsBtn.focus({preventScroll: true}); choose('tms'); });
addEventListener('pointerdown', e => { if (!e.target.closest('.tms')) showMenu(false); }); addEventListener('keydown', e => { if (e.key === 'Escape') showMenu(false); });

/* ---------- brain ---------- */
const cv = $('#brain'), gl = cv.getContext('webgl2', {antialias: true, alpha: false});
if (!gl || !window.CORTEX) { $('.fallback').hidden = false; cv.hidden = true; $$('.spot').forEach(b => b.hidden = true); $('.tune').hidden = true; return; }
const V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const C = window.CORTEX, N = C.n, ctr = C.ctr, q = new Int16Array(bytes(C.pos).buffer), ao0 = bytes(C.ao), half = new Uint16Array(bytes(C.idx).buffer), NV = q.length / 3;
const pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), ao = new Uint8Array(NV), idx = new Uint32Array(half.length * 2); ao.set(ao0);
for (let i = 0; i < q.length; i++) pos[i] = q[i] / 200 - ctr[i % 3];
idx.set(half); for (let i = 0; i < half.length; i++) idx[half.length + i] = half[i] + N / 2;
// cortex.js stores the fine vertices; the fine triangles are the coarse ones split in four, in this order
const fine = new Uint32Array(idx.length * 4), mids = new Map(); let nv = N;
const mid = (a, b) => {
  const key = a < b ? a * NV + b : b * NV + a; let m = mids.get(key); if (m !== undefined) return m; m = nv++; mids.set(key, m); return m; };
for (let i = 0, o = 0; i < idx.length; i += 3, o += 12) { const a = idx[i], b = idx[i + 1], c = idx[i + 2], x = mid(a, b), y = mid(b, c), z = mid(c, a); fine.set([a, x, z, x, b, y, z, y, c, x, y, z], o); }
for (let i = 0; i < fine.length; i += 3) {
  const [a, b, c] = [fine[i] * 3, fine[i + 1] * 3, fine[i + 2] * 3], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
  for (const k of [a, b, c]) { nor[k] += x; nor[k + 1] += y; nor[k + 2] += z; }
}
for (let i = 0; i < NV * 3; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }

const NL = 48, CN = new Float32Array(NL), setDisc = al => { // coefficient of r^n P_n inside the brain for unit current through a disc on the scalp
  const a = [.86, .88, .94], sg = [.33, 1.79, .0083, .43], x = Math.cos(al), P = [1, x];
  for (let n = 1; n < NL + 1; n++) P[n + 1] = ((2 * n + 1) * x * P[n] - n * P[n - 1]) / (n + 1);
  for (let n = 1; n < NL; n++) { let A = 1, B = 0; for (let j = 0; j < 3; j++) { const r = a[j], v = A * r ** n + B * r ** -(n + 1), f = sg[j] * (n * A * r ** (n - 1) - (n + 1) * B * r ** -(n + 2)) / sg[j + 1];
      const A2 = ((n + 1) * v / r + f) / ((2 * n + 1) * r ** (n - 1)); B = (v - A2 * r ** n) * r ** (n + 1); A = A2; }
    CN[n] = (2 * n + 1) / (4 * Math.PI * sg[3] * (n * A - (n + 1) * B)) * (P[n - 1] - P[n + 1]) / ((2 * n + 1) * (1 - x)); } };
const ECT = `
uniform bool ect;uniform vec3 el0,el1,sc;uniform float cn[${NL}];
vec3 pad(vec3 q,vec3 e){float r=min(length(q),.84),mu=dot(normalize(q),e),a=1.,b=mu,da=0.,db=1.,rn=1.,er=0.,et=0.;
 for(int n=1;n<${NL};n++){er+=cn[n]*float(n)*rn*b;et+=cn[n]*rn*db;rn*=r;float k=float(n),c=((2.*k+1.)*mu*b-k*a)/(k+1.),dc=da+(2.*k+1.)*b;a=b;b=c;da=db;db=dc;}
 vec3 d=normalize(q);return er*d+et*(e-mu*d);}
vec3 ectField(vec3 p){vec3 q=p/sc;return pad(q,el0)-pad(q,el1);}`;
const M = 96, FIELD = `
vec3 field(vec3 p){vec3 e=vec3(0.);for(int i=0;i<${M};i++){vec3 r=dip[i].xyz;float w=dip[i].w;if(w==0.)continue;
 vec3 a=r-p;float A=length(a),L=length(r),ar=dot(a,r),F=A*(L*A+L*L-dot(p,r));
 float g=(A*A/L+ar/A+2.*A+2.*L)*dot(r,axis)-(A+2.*L+ar/A)*dot(p,axis);
 e-=w*(F*cross(p,axis)-g*cross(p,r))/(F*F);}return e;}`;
const prog = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return {p, u}; };
// the glass brain: "far" draws the inside of the far wall, otherwise the near surface
const P1 = prog(`layout(location=0)in vec3 P;layout(location=2)in float O;layout(location=3)in vec4 F;layout(location=4)in vec3 S;uniform mat4 vp;uniform float peak;invariant gl_Position;out vec3 n;out float o;out float t;
void main(){gl_Position=vp*vec4(P,1.);n=S;o=O;t=length(F.xyz)/peak;}`,
`in vec3 n;in float o;in float t;uniform vec3 eye,lamp,right,up;uniform bool far;uniform float dp,tm,heat;out vec4 c;const vec3 INK=vec3(.1098);
float hh(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 N=normalize(n);float x=clamp(t,0.,1.),cav=smoothstep(.10,.85,o);
 if(far){c=vec4(INK,1.);return;}
 c=vec4(INK,1.);}`);
const P2 = prog(`layout(location=0)in vec3 P;layout(location=1)in vec3 Q;layout(location=2)in vec2 S;uniform mat4 vp;uniform vec2 slide;out vec3 n;out vec2 s;void main(){n=Q;s=S;gl_Position=vp*vec4(P,1.);gl_Position.xy+=slide*gl_Position.w;}`,
`in vec3 n;in vec2 s;uniform vec3 eye,lamp;out vec4 c;void main(){vec3 N=normalize(n);float l=dot(N,lamp)*.5+.5,h=max(dot(N,normalize(lamp+eye)),0.),r=pow(1.-max(dot(N,eye),0.),3.);
 vec3 k=s.x>1.5?mix(vec3(.35,.02,.03),vec3(1.,.20,.22),l*1.05)+pow(h,40.)*.3:mix(vec3(.30),vec3(.90),l*1.05)*s.x+pow(h,s.x<.5?24.:50.)*mix(.16,.4,s.x)+r*.10*(1.-s.x);c=vec4(mix(vec3(.1098),k,s.y),1.);}`);

const buf = (loc, d, n, t = gl.FLOAT, nz = false) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, t, nz, 0, 0); return b; };
const ib = d => { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW); };
// the field is solved once per coil move, on the graphics card, and kept as a value on every vertex; turning the brain costs nothing extra
let fresh = false;
const SOLVE = (() => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, `layout(location=0)in vec3 P;uniform vec4 dip[${M}];uniform vec3 axis;out vec4 E;${FIELD}${ECT}
// stream function of the induced field: E = p x grad(psi), so the field lines on each sphere are its contours, and they crowd where the field is strong
float stream(vec3 p){float q=dot(p,p),s=0.;for(int i=0;i<${M};i++){vec3 r=dip[i].xyz;float w=dip[i].w;if(w==0.)continue;vec3 a=r-p;float A=length(a),L=length(r),B=A+L;s-=w*2.*dot(axis,a/A+r/L)/(B*B-q);}return s;}
void main(){E=ect?vec4(ectField(P),0.):vec4(field(P),stream(P));}`], [gl.FRAGMENT_SHADER, 'out vec4 c;void main(){c=vec4(0.);}']].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); gl.attachShader(p, o); }); gl.transformFeedbackVaryings(p, ['E'], gl.SEPARATE_ATTRIBS); gl.linkProgram(p); const L = n => gl.getUniformLocation(p, n); return {p, dip: L('dip'), axis: L('axis'), ect: L('ect'), el0: L('el0'), el1: L('el1'), sc: L('sc'), cn: L('cn')}; })();
const store = (P, n) => { const e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, e); gl.bufferData(gl.ARRAY_BUFFER, n * 16, gl.DYNAMIC_COPY); const va = gl.createVertexArray(); gl.bindVertexArray(va); buf(0, P, 3); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return {e, va, n}; };
const onBrain = store(pos, NV), tf = gl.createTransformFeedback(); let onShell = null;
function solve() { if (fresh) return; fresh = true; gl.useProgram(SOLVE.p); gl.uniform4fv(SOLVE.dip, dips); gl.uniform3fv(SOLVE.axis, axis); gl.uniform1i(SOLVE.ect, kind === 'e'); gl.uniform3fv(SOLVE.el0, els[0]); gl.uniform3fv(SOLVE.el1, els[1]); gl.uniform3fv(SOLVE.sc, SC); gl.uniform1fv(SOLVE.cn, CN); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf);
  for (const {e, va, n} of [onBrain, onShell]) { gl.bindVertexArray(va); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, e); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback(); }
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(null); }
// the glass gets a gently smoothed copy of the surface: small bumps go, the folds and the overall size stay (Taubin smoothing)
const smoothPos = (() => { let a = Float32Array.from(pos); for (let r = 0; r < 16; r++) { const b = new Float32Array(NV * 3), w = new Float32Array(NV); for (let i = 0; i < fine.length; i += 3) { const p = fine[i], q = fine[i + 1], s = fine[i + 2]; for (let k = 0; k < 3; k++) { const x = a[p * 3 + k], y = a[q * 3 + k], z = a[s * 3 + k]; b[p * 3 + k] += y + z; b[q * 3 + k] += x + z; b[s * 3 + k] += x + y; } w[p] += 2; w[q] += 2; w[s] += 2; } const m = r % 2 ? -.53 : .5; for (let i = 0; i < NV; i++) for (let k = 0; k < 3; k++) b[i * 3 + k] = a[i * 3 + k] + m * (b[i * 3 + k] / w[i] - a[i * 3 + k]); a = b; } return a; })();
// softened normals, so the glass shows the big folds and not every wrinkle
const calmN = nor, calmN0 = (() => { let a = nor; for (let r = 0; r < 7; r++) { const b = new Float32Array(NV * 3); for (let i = 0; i < fine.length; i += 3) { const p = fine[i] * 3, q = fine[i + 1] * 3, s = fine[i + 2] * 3; for (let k = 0; k < 3; k++) { const m = a[p + k] + a[q + k] + a[s + k]; b[p + k] += m; b[q + k] += m; b[s + k] += m; } } for (let i = 0; i < NV * 3; i += 3) { const l = Math.hypot(b[i], b[i + 1], b[i + 2]) || 1; b[i] /= l; b[i + 1] /= l; b[i + 2] /= l; } a = b; } return a; })();
const attach = (div, e = onBrain.e) => { gl.bindBuffer(gl.ARRAY_BUFFER, e); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(3, div); if (!div && e === onBrain.e) buf(4, calmN, 3); };
const va1 = gl.createVertexArray(); gl.bindVertexArray(va1); buf(0, smoothPos, 3); buf(2, ao, 1, gl.UNSIGNED_BYTE, true); attach(0); ib(fine);
// the digits live on the cortex: fixed spots, evenly spaced, that turn with the brain
const spotsOn = (() => { const D = 1.45, g = new Map(), out = [], key = (a, b, c) => (a + 100) * 40000 + (b + 100) * 200 + c + 100;
  const order = Array.from({length: NV}, (_, i) => i); for (let i = NV - 1, z = 7; i > 0; i--) { z = (z * 48271) % 2147483647; const j = z % (i + 1), t = order[i]; order[i] = order[j]; order[j] = t; }
  for (const i of order) { const x = smoothPos[i * 3], y = smoothPos[i * 3 + 1], w = smoothPos[i * 3 + 2], a = Math.floor(x / D), b = Math.floor(y / D), c = Math.floor(w / D); let free = true;
    for (let da = -1; da < 2 && free; da++) for (let db = -1; db < 2 && free; db++) for (let dc = -1; dc < 2 && free; dc++) for (const j of g.get(key(a + da, b + db, c + dc)) || []) if ((smoothPos[j * 3] - x) ** 2 + (smoothPos[j * 3 + 1] - y) ** 2 + (smoothPos[j * 3 + 2] - w) ** 2 < D * D) { free = false; break; }
    if (free) { const k = key(a, b, c); g.has(k) ? g.get(k).push(i) : g.set(k, [i]); out.push(i); } }
  return Uint32Array.from(out); })();
const va3 = gl.createVertexArray(); gl.bindVertexArray(va3); buf(0, smoothPos, 3); buf(2, ao, 1, gl.UNSIGNED_BYTE, true); attach(0); ib(spotsOn);
const DIG = prog(`layout(location=0)in vec3 P;layout(location=2)in float O;layout(location=3)in vec4 F;layout(location=4)in vec3 S;uniform mat4 vp;uniform vec3 eye,lamp;uniform float peak,dp,tm,heat,st,dim,ghost;uniform int fx;uniform vec3 hot,far1,far2;uniform bool idp,flying;uniform float ft,spread,ripple,floorY;uniform vec2 res,p0,p1,p2,mid,span;
flat out float al;
out vec3 col;flat out float bit;flat out vec3 idc;float hh(float v){return fract(sin(v*12.9898)*43758.5453);}
void main(){gl_Position=vp*vec4(P+eye*2.,1.);vec3 N=normalize(S);float f=dot(N,eye),x=clamp(length(F.xyz)/peak,0.,1.),cav=smoothstep(.10,.85,O),fc=max(f,0.),rim=1.-fc,l=max(dot(N,lamp),0.);
 float q=smoothstep(.15,.52,x*heat),lum=clamp(pow(cav,2.4)*(.06+1.35*l*l)*(.45+.55*fc)+.30*rim*rim*cav*cav,0.,1.);
 col=mix(mix(vec3(.17),vec3(1.),lum),mix(vec3(.36,.07,.09),vec3(1.,.33,.36),min(1.,lum*1.3+.5)),q)*smoothstep(-.05,.2,f)+vec3(.1098)*(1.-smoothstep(-.05,.2,f));
 float act=0.;
 if(fx==1){for(int k=0;k<7;k++){float a=st-.2-.7*float(k);if(a<0.)continue;float d=distance(P,hot),w=(d-a*120.)/13.,b=a-.35,d1=distance(P,far1)/20.,d2=distance(P,far2)/20.;
   act+=exp(-d*d/600.)*exp(-a/.22)+.8*exp(-w*w)*exp(-a/.75);if(b>0.)act+=(exp(-d1*d1)+exp(-d2*d2))*smoothstep(0.,.12,b)*exp(-b/.28);}}
 if(fx==2){if(st<1.2)act=x*(.55+.35*sin(st*15.));else if(st<7.){float w=sin(distance(P,vec3(60.,40.,0.))*.085-st*11.)+sin(distance(P,vec3(-50.,-60.,30.))*.07-st*8.5);act=smoothstep(1.2,3.6,st)*smoothstep(-.1,1.5,w)*(1.-smoothstep(6.6,7.,st)*.3);}}
 if(fx==3){vec3 m=vec3(abs(P.x),P.y,P.z);float on=1.-smoothstep(5.4,6.,st);for(int k=0;k<3;k++){vec3 c=k==0?hot:k==1?far1:far2;float a=st-.5-.35*float(k),d=distance(m,c);if(a>0.)act+=exp(-d*d/260.)*(.7+.3*sin(a*11.-d*.25))*min(1.,a*1.4)*on;}}
 act=clamp(act,0.,1.)*smoothstep(-.05,.2,f);
 col=mix(col*dim,vec3(1.,.42,.44)*(.85+.15*lum),act);
 float id=float(gl_VertexID);al=ghost>0.?mix(ghost,1.,act):1.;
 if(flying){vec2 to=(gl_Position.xy/gl_Position.w*vec2(.5,-.5)+.5)*res,o=to-mid;float r1=hh(mod(id,991.)*.37+.11),r2=hh(mod(id,881.)*.53+.7),r3=hh(mod(id,769.)*.91+.3);
  float k=clamp((ft-900.*clamp((to.x-span.x)/(span.y-span.x),0.,1.)-260.*r1)/2600.,0.,1.),e=k<.5?2.*k*k:1.-pow(2.-2.*k,2.)/2.,u=1.-e,open=.46+.54*e*e*e,loose=u*u*(3.-2.*u),wave=sin(3.14159*e)*sqrt(u),a=r2*6.283,m=75.*sqrt(-log(1.-r3*.97));
  vec2 q=u*u*u*p0+3.*u*u*e*p1+3.*u*e*e*p2+e*e*e*mid+o*open+vec2(cos(a),sin(a))*m*spread*loose+wave*ripple*vec2(sin(o.y*.016+e*7.),.78*sin(o.x*.012+e*8.));
  al=min(1.,k*6.)*(floorY>0.?clamp((floorY-q.y)/24.,0.,1.):1.);gl_Position.xy=(q/res-.5)*vec2(2.,-2.)*gl_Position.w;}
 float h1=hh(mod(id,997.)*.731),rate=act>.35?7.:x*heat>.25+.3*hh(mod(id,613.))?4.5:.55;
 bit=step(.5,hh(mod(id,4093.)*.0917+floor(tm*rate+h1*9.)*.417));
 int n=gl_VertexID+1;idc=vec3(n&255,(n>>8)&255,(n>>16)&255)/255.;
 gl_PointSize=idp?3.*dp:8.*dp;if(f<-.05)gl_Position=vec4(2.,2.,2.,1.);}`,
`in vec3 col;flat in float al;flat in float bit;flat in vec3 idc;uniform bool idp;out vec4 c;
void main(){if(idp){c=vec4(idc,1.);return;}vec2 p=(gl_PointCoord-.5)*vec2(10.56,-10.56);
 float d0=abs(length(p/vec2(1.85,3.05))-1.)*1.85-.66;
 vec2 pa=p-vec2(0.,-3.05);float d1=length(pa-vec2(0.,clamp(pa.y,0.,6.1)))-.7;
 vec2 ba=vec2(-1.4,-1.35),fa=p-vec2(0.,3.05);d1=min(d1,length(fa-ba*clamp(dot(fa,ba)/dot(ba,ba),0.,1.))-.66);
 float ink=1.-smoothstep(-.44,.44,bit>.5?d1:d0);if(ink<.05)discard;c=vec4(col,ink*al);}`);
// field lines: contours of the stream function on a smooth shell wrapped just outside the brain, so every line is one unbroken loop
const SHELL = prog(`layout(location=0)in vec3 P;layout(location=1)in vec3 Q;layout(location=3)in vec4 F;uniform mat4 vp;uniform float peak;out vec3 n;out float v;out float t;void main(){gl_Position=vp*vec4(P,1.);n=Q;v=F.w*75./peak;t=length(F.xyz)/peak;}`,
`in vec3 n;in float v;in float t;uniform vec3 eye;uniform float dpr,gap;out vec4 c;void main(){float x=clamp(t,0.,1.),s=v/gap,w=fwidth(s),d=abs(fract(s)-.5)/w/dpr;
 float half_=mix(.42,.62,smoothstep(.3,.9,x)),ln=1.-smoothstep(half_-.35/dpr,half_+.65/dpr,d),halo=exp(-d*d*.09),a=smoothstep(.10,.55,x)*smoothstep(.02,.32,dot(normalize(n),eye))*smoothstep(.6,.3,w*dpr);
 vec3 k=mix(vec3(.80,.52,.52),mix(vec3(1.,.27,.29),vec3(1.,.90,.85),smoothstep(.80,1.40,t)*.85),smoothstep(.14,.42,x));c=vec4(k*(ln*.98+halo*.20)*a,ln*a);}`);
const shell = (() => {
  let V3 = [], T = []; { const g = (1 + Math.sqrt(5)) / 2; V3 = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(V.norm); T = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; }
  let R3 = null;
  const split = () => { const m = new Map(), at = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let i = m.get(k); if (i === undefined) { i = V3.length; V3.push(V.norm(V.add(V3[a], V3[b]))); if (R3) R3.push((R3[a] + R3[b]) / 2); m.set(k, i); } return i; }; T = T.flatMap(([a, b, c]) => { const x = at(a, b), y = at(b, c), z = at(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; }); };
  const blur = n => { while (n--) { const s = new Float32Array(V3.length), w = new Float32Array(V3.length); for (const [a, b, c] of T) { const m = R3[a] + R3[b] + R3[c]; for (const i of [a, b, c]) { s[i] += m; w[i] += 3; } } R3 = Array.from(s, (x, i) => x / w[i]); } };
  for (let i = 0; i < 4; i++) split();
  const U = new Float32Array(N * 3), L = new Float32Array(N); for (let i = 0; i < N; i++) { const l = L[i] = Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); for (let k = 0; k < 3; k++) U[i * 3 + k] = pos[i * 3 + k] / l; }
  R3 = V3.map(([x, y, z]) => { let m = 40; for (let i = 0, j = 0; i < N; i++, j += 3) if (L[i] > m && U[j] * x + U[j + 1] * y + U[j + 2] * z > .990) m = L[i]; return m; }); // farthest cortex within 8 degrees
  blur(6); split(); blur(4); split(); blur(6);
  const n = V3.length, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), I = new Uint32Array(T.flat()); V3.forEach((v, i) => { for (let k = 0; k < 3; k++) P[i * 3 + k] = v[k] * (R3[i] + 2); });
  for (const [a, b, c] of T) { const p = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], m = V.cross(V.add(p(b), p(a), -1), V.add(p(c), p(a), -1)); for (const i of [a, b, c]) for (let k = 0; k < 3; k++) Q[i * 3 + k] += m[k]; }
  for (let i = 0; i < n; i++) { const m = V.norm([Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]]); Q.set(m, i * 3); }
  onShell = store(P, n); const va = gl.createVertexArray(); gl.bindVertexArray(va); buf(0, P, 3); buf(1, Q, 3); attach(0, onShell.e); ib(I); gl.bindVertexArray(null); return {va, n: I.length};
})();


/* the coil and its handle are swept tubes, rebuilt as the coil moves; vertex = position, normal, (shade, fade) */
const TUBE = 10, CAP = 14000, cp = new Float32Array(CAP * 3), cn = new Float32Array(CAP * 3), cs = new Float32Array(CAP * 2); let nvert = 0, topo = '', tris = [], ntri = 0;
const va2 = gl.createVertexArray(); gl.bindVertexArray(va2); const bp = buf(0, cp, 3), bn = buf(1, cn, 3), bs = buf(2, cs, 2), bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bindVertexArray(null);
const COS = Array.from({length: TUBE}, (_, j) => Math.cos(j / TUBE * 2 * Math.PI)), SIN = COS.map((_, j) => Math.sin(j / TUBE * 2 * Math.PI));
// one ring: center c, frame a/b, radius r, tilt = normal's lean along direction t
function ring(c, a, b, t, r, tilt, shade, fade, link) {
  const m = 1 / Math.hypot(1, tilt); let i = nvert * 3;
  for (let j = 0; j < TUBE; j++) for (let k = 0; k < 3; k++, i++) { const d = a[k] * COS[j] + b[k] * SIN[j]; cp[i] = c[k] + d * r; cn[i] = (d + t[k] * tilt) * m; }
  for (let j = 0, q = nvert * 2; j < TUBE; j++) { cs[q++] = shade; cs[q++] = fade; }
  if (tris && link) for (let j = 0; j < TUBE; j++) { const p = nvert - TUBE + j, e = nvert - TUBE + (j + 1) % TUBE; tris.push(p, p + TUBE, e, e, p + TUBE, e + TUBE); }
  nvert += TUBE;
}

/* coil state: direction from head center, twist, wing radius */
// ECT placements, as directions on the unit sphere (x right, y front, z up)
const MONTAGE = {rul: [[.84, .52, .14], [.24, .02, .97]], bt: [[.85, .50, -.14], [-.85, .50, -.14]], bf: [[.50, .82, .28], [-.50, .82, .28]]};
const els = [[0, 0, 1], [1, 0, 0]]; els.c = [];
const SC = C.scalp, targets = { dlpfc: C.targets.dlpfc, motor: C.targets.motor, sma: C.targets.sma };
const dirOf = p => V.norm(V.add(p, ctr, -1));
const setMontage = m => MONTAGE[m].forEach((e, i) => els[i].splice(0, 3, ...V.norm(e)));
setMontage('bt');
let dir = dirOf(targets.dlpfc), goal = dirOf(targets.dlpfc), twist = 0, twGoal = 0;
let yaw = 2.05, pitch = .42, yawG = yaw, pitchG = pitch, dirty = true, seen = true, peak = 1;
const dips = new Float32Array(M * 4); let axis = [0, 0, 1], frame;

// Zhi's butterfly winding, traced from his CAD model: one conductor, six turns per wing.
// Units are thousandths of the wing width, with the body at x = 0 and the head up.
const WING = {"path":[[-24,-287],[-19,-251],[-15,-211],[-13,-171],[-13,-132],[-16,-93],[-21,-55],[-29,-18],[-39,18],[-52,53],[-68,86],[-85,116],[-105,141],[-132,169],[-163,199],[-196,229],[-227,259],[-259,290],[-291,321],[-322,350],[-354,379],[-386,407],[-419,435],[-452,461],[-486,486],[-520,511],[-555,534],[-590,555],[-625,576],[-661,594],[-698,610],[-734,624],[-771,635],[-807,644],[-842,649],[-876,650],[-907,647],[-934,640],[-954,631],[-969,618],[-979,603],[-985,584],[-986,562],[-982,535],[-973,508],[-958,480],[-939,452],[-913,421],[-890,391],[-869,359],[-851,326],[-835,293],[-823,258],[-813,222],[-806,183],[-799,142],[-791,99],[-783,61],[-775,37],[-764,18],[-748,3],[-726,-9],[-691,-23],[-651,-38],[-632,-46],[-625,-51],[-621,-56],[-620,-62],[-621,-68],[-624,-74],[-634,-84],[-664,-105],[-692,-127],[-713,-148],[-729,-171],[-741,-197],[-749,-226],[-752,-256],[-751,-287],[-745,-319],[-735,-352],[-721,-386],[-704,-419],[-684,-450],[-662,-480],[-637,-508],[-610,-535],[-580,-560],[-549,-584],[-517,-605],[-486,-622],[-455,-635],[-423,-644],[-391,-649],[-362,-649],[-334,-644],[-307,-634],[-279,-619],[-250,-598],[-222,-575],[-197,-549],[-174,-520],[-152,-489],[-134,-458],[-123,-430],[-110,-389],[-97,-346],[-83,-304],[-70,-262],[-62,-229],[-58,-193],[-56,-155],[-57,-117],[-60,-79],[-66,-41],[-75,-3],[-86,34],[-98,67],[-113,94],[-131,118],[-158,146],[-189,177],[-221,208],[-252,239],[-283,270],[-314,300],[-345,329],[-376,357],[-409,383],[-441,409],[-475,433],[-509,456],[-543,477],[-578,495],[-613,512],[-648,525],[-684,535],[-717,542],[-749,544],[-779,541],[-803,535],[-820,526],[-833,515],[-841,500],[-845,482],[-844,459],[-838,433],[-826,407],[-808,380],[-784,349],[-762,319],[-743,287],[-727,255],[-715,221],[-705,186],[-698,148],[-691,106],[-684,64],[-677,35],[-667,16],[-655,1],[-636,-11],[-604,-24],[-571,-37],[-560,-43],[-554,-49],[-552,-54],[-552,-61],[-554,-67],[-560,-75],[-582,-92],[-608,-113],[-626,-134],[-640,-156],[-649,-183],[-654,-211],[-654,-240],[-650,-271],[-640,-303],[-627,-336],[-610,-368],[-590,-398],[-567,-426],[-542,-453],[-514,-478],[-483,-501],[-453,-520],[-424,-535],[-395,-546],[-366,-551],[-338,-551],[-312,-546],[-286,-536],[-261,-521],[-235,-500],[-211,-475],[-189,-448],[-171,-418],[-156,-387],[-143,-352],[-131,-314],[-121,-273],[-110,-232],[-102,-195],[-98,-160],[-97,-124],[-99,-86],[-104,-49],[-112,-12],[-123,23],[-135,53],[-149,77],[-171,102],[-201,131],[-232,162],[-263,193],[-294,223],[-325,251],[-356,278],[-388,304],[-420,328],[-453,349],[-487,368],[-520,384],[-554,397],[-587,406],[-617,409],[-644,408],[-665,403],[-679,395],[-689,385],[-695,372],[-697,355],[-694,334],[-685,311],[-669,286],[-646,256],[-627,227],[-611,196],[-599,164],[-590,131],[-584,92],[-576,51],[-570,25],[-561,9],[-549,-3],[-528,-14],[-499,-26],[-489,-32],[-484,-37],[-482,-43],[-482,-49],[-484,-56],[-491,-64],[-513,-82],[-531,-101],[-543,-121],[-551,-145],[-554,-170],[-551,-198],[-544,-227],[-531,-257],[-515,-287],[-495,-314],[-471,-340],[-445,-364],[-416,-385],[-388,-401],[-361,-412],[-334,-417],[-309,-418],[-286,-413],[-266,-404],[-247,-389],[-227,-366],[-208,-336],[-189,-302],[-173,-267],[-163,-240],[-156,-204],[-149,-160],[-143,-119],[-141,-84],[-142,-49],[-147,-17],[-155,13],[-168,40],[-183,62],[-209,89],[-240,119],[-271,150],[-301,178],[-331,203],[-362,227],[-394,248],[-425,265],[-456,278],[-486,287],[-512,289],[-533,287],[-547,282],[-556,275],[-562,265],[-565,253],[-563,236],[-555,216],[-538,192],[-518,163],[-503,136],[-493,106],[-486,71],[-479,34],[-473,14],[-465,2],[-451,-8],[-433,-17],[-425,-23],[-421,-29],[-420,-36],[-420,-42],[-425,-50],[-439,-64],[-452,-81],[-460,-100],[-463,-121],[-461,-145],[-453,-172],[-439,-199],[-422,-224],[-400,-248],[-375,-269],[-349,-285],[-326,-294],[-305,-297],[-285,-295],[-264,-287],[-240,-272],[-218,-253],[-202,-233],[-193,-214],[-188,-186],[-183,-142],[-177,-98],[-173,-62],[-174,-31],[-179,-3],[-189,20],[-202,40],[-228,67],[-258,96],[-287,123],[-316,145],[-345,164],[-373,177],[-398,184],[-418,186],[-431,183],[-439,178],[-444,172],[-447,164],[-446,153],[-441,138],[-425,115],[-410,90],[-401,64],[-394,30],[-389,11],[-381,-1],[-370,-11],[-364,-18],[-362,-25],[-362,-33],[-367,-43],[-377,-59],[-381,-75],[-381,-94],[-374,-115],[-362,-138],[-344,-159],[-323,-177],[-302,-189],[-284,-194],[-268,-194],[-254,-190],[-245,-183],[-237,-172],[-231,-150],[-222,-107],[-213,-65],[-209,-35],[-210,-13],[-216,6],[-228,23],[-252,47],[-277,69],[-301,84],[-318,90],[-330,92],[-337,90],[-341,88],[-344,84],[-346,79],[-345,73],[-340,61],[-329,39],[-321,12],[-314,-11],[-312,-28],[-314,-46],[-310,-61],[-302,-76],[-290,-88],[-282,-93],[-277,-95],[-274,-95],[-271,-93],[-268,-90],[-265,-84],[-259,-60],[-250,-22]],"dip":[[-536,227,227],[-160,81,198],[-664,-360,130],[-197,-123,284],[-717,91,145],[-508,-220,225],[-219,-244,247],[-546,-114,202],[-426,-340,237],[-903,564,142],[-302,-163,292],[-414,-112,290],[-498,310,198],[-294,-68,297],[-402,-585,129],[-548,-335,183],[-753,541,175],[-508,423,160],[-632,488,177],[-603,358,212],[-303,-380,228],[-650,-211,188],[-401,-218,236],[-86,-128,161],[-113,-21,191],[-365,-11,262],[-403,82,259],[-544,-479,182],[-649,257,193],[-110,-236,142],[-406,-467,190],[-714,382,195],[-475,-5,227],[-236,159,190],[-319,243,178],[-218,-13,299],[-764,259,123],[-398,325,175],[-596,23,195],[-827,430,164],[-288,56,324],[-266,-507,188],[-341,144,244],[-610,145,175],[-184,-376,195],[-500,113,236],[-429,204,280],[-316,-274,230]],"turns":1.7182216828542562};
const RINGS = [4, 8, 10, 12, 14], TURNS = [.6, .8, 1], wing = () => R * 1.017 + 3.5; // figure-8 wings sit side by side with a gap of about 5 mm
// handle at 45 degrees to the midline, pointing back and outward; straight back at the midline
const twistFor = d => Math.PI / 4 * Math.max(-1, Math.min(1, d[0] / .3));

// handle profile: [from, to, radius at start, radius at end, shade, steps] in mm along the handle. shade: 1 silver, 2 red, below .5 dark grip
const GRIP = [[0, 13, 2.7, 3.1, 1, 6], [13, 13, 3.1, 7.4, 1, 1], [13, 17, 7.4, 7.6, 1, 2], [17, 17, 7.6, 6.7, 1, 1], [17, 19.5, 6.7, 6.7, 2, 2], [19.5, 19.5, 6.7, 6.2, .2, 1], [19.5, 44, 6.2, 7.5, .2, 8], [44, 70, 7.5, 6.3, .2, 8], [70, 88, 6.3, 7.4, .2, 6], [88, 91, 7.4, 6.2, .2, 3], [91, 91, 6.2, 3.9, .2, 1],
  [91, 94, 3.9, 3.8, .3, 1], [94, 94, 3.8, 3, .3, 1], [94, 95.5, 3, 3, .3, 1], [95.5, 95.5, 3, 3.6, .3, 1], [95.5, 98.5, 3.6, 3.4, .3, 1], [98.5, 98.5, 3.4, 2.8, .3, 1], [98.5, 100, 2.8, 2.8, .3, 1], [100, 100, 2.8, 3.2, .3, 1], [100, 103, 3.2, 3, .3, 1], [103, 103, 3, 2.1, .3, 1], [103, 330, 2.1, 2.1, .34, 46]];
const grip = []; // points along the handle and the start of the cable, for grabbing
function uploadTube() {
  gl.bindVertexArray(va2);
  for (const [b, d, k] of [[bp, cp, 3], [bn, cn, 3], [bs, cs, 2]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, nvert * k)); }
  if (tris) { topo = kind; ntri = tris.length; gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tris), gl.STATIC_DRAW); }
  gl.bindVertexArray(null);
}
function keepApart(i, min) { // slide electrode i away from the other until there is a gap between them
  const u = els[i], w = els[1 - i], far = () => Math.hypot(...u.map((x, k) => (x - w[k]) * SC[k])) >= min;
  for (let n = 0; n < 200 && !far(); n++) { let d = V.add(u, w, -1); if (Math.hypot(...d) < 1e-3) d = [0, -1, 0]; const v = V.norm(V.add(u, V.norm(d), .03)); if (v[2] < -.12) v[2] = -.12; u.splice(0, 3, ...V.norm(v)); }
}
function placeElectrodes() {
  const re = R * .62; keepApart(els.moved || 0, 2 * re + 9); setDisc(re / 90); fresh = false; nvert = 0; tris = topo === kind ? null : []; grip.length = 0;
  const E = p => { const q = [p[0] / SC[0], p[1] / SC[1], p[2] / SC[2]], L = Math.hypot(...q), r = Math.min(L, .84), d = q.map(x => x / L), out = [0, 0, 0];
    els.forEach((e, j) => { const mu = V.dot(d, e); let a = 1, b = mu, da = 0, db = 1, rn = 1, er = 0, et = 0; for (let n = 1; n < NL; n++) { er += CN[n] * n * rn * b; et += CN[n] * rn * db; rn *= r; const c = ((2 * n + 1) * mu * b - n * a) / (n + 1), dc = da + (2 * n + 1) * b; a = b; b = c; da = db; db = dc; }
      for (let k = 0; k < 3; k++) out[k] += (j ? -1 : 1) * (er * d[k] + et * (e[k] - mu * d[k])); });
    return Math.hypot(...out); };
  const all = []; for (let i = 0; i < N; i += 5) all.push(E([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]])); all.sort((a, b) => a - b); peak = all[Math.floor(all.length * .99)] * 2.3;
  els.forEach((e, j) => {
    const sp = e.map((x, k) => x * SC[k]), n = V.norm(e.map((x, k) => x / SC[k])), o = V.add(sp, n, 6); els.c[j] = o;
    const a = V.norm(V.cross(Math.abs(n[2]) > .9 ? [1, 0, 0] : [0, 0, 1], n)), b = V.cross(n, a);
    const torus = (r0, rt, h, lift, shade) => { for (let i = 0; i <= 72; i++) { const t = i / 36 * Math.PI, nx = V.add(a.map(x => x * Math.cos(t)), b, Math.sin(t)); ring(V.add(V.add(o, nx, r0), n, lift), nx, n.map(x => x * h), n, rt, 0, shade, 1, i > 0); } };
    torus(re * .5, re * .5, 3.2 / (re * .5), 0, .88); // the plate
    torus(re, 1.5, 1, 0, 2); // red rim on both: the pulses alternate, so neither side is marked
    // stem and lead: straight out from the plate, then hanging away and fading
    const lr = Math.abs(n[0]) > .12 ? Math.sign(n[0]) : j ? -1 : 1, out = V.norm([n[0] + lr, n[1] * .35, 0]); // leads fall to the sides, clear of the face
    const p0 = V.add(o, n, 2), p1 = V.add(o, n, 45), p2 = V.add(V.add(V.add(o, n, 30), out, 60), [0, 0, -50], 1), p3 = V.add(V.add(o, out, 95), [0, -20, -230], 1);
    const bez = t => [0, 1, 2].map(k => (1 - t) ** 3 * p0[k] + 3 * (1 - t) ** 2 * t * p1[k] + 3 * (1 - t) * t * t * p2[k] + t ** 3 * p3[k]);
    const clear = (q, i) => { const gap = 6 + 20 * Math.min(1, i / 8), l = Math.hypot(...q.map((x, k) => x / (SC[k] + gap))); return l < 1 ? q.map(x => x / l) : q; };
    let lead = Array.from({length: 61}, (_, i) => clear(bez(i / 60), i));
    for (let r = 0; r < 6; r++) lead = lead.map((q, i) => i < 2 || i > 59 ? q : clear(q.map((x, k) => (lead[i - 1][k] + 2 * x + lead[i + 1][k]) / 4), i));
    const bz = t => { const x = t * 60, i = Math.min(59, Math.floor(x)), f = x - i; return lead[i].map((v, k) => v + (lead[i + 1][k] - v) * f); };
    let side = a; for (let i = 0; i <= 60; i++) { const t = i / 60, c = bz(t), d = V.norm(V.add(bz(Math.min(1, t + .01)), bz(Math.max(0, t - .01)), -1)), s2 = V.norm(V.cross(d, side)); side = V.cross(s2, d);
      ring(c, side, s2, d, i < 4 ? 5.5 : 2.2, 0, i < 4 ? .7 : .34, t < .6 ? 1 : 1 - (t - .6) / .4, i > 0); }
  });
  frame = {o: els.c[0], u: [1, 0, 0], v: [0, 1, 0]};
  uploadTube();
}
// deep brain stimulation: coordinates are MNI, shifted to the model's centre
const mni = p => V.add(p, ctr, -1), TARGET = [-1, 1].map(s => mni([6 * s, 24, -11])), ENTRY = [-1, 1].map(s => mni([22 * s, 60, 55]));
let contact = 1; const CON = [[], []];
function tube(pts, rad, shade, fade) { let side = [1, 0, 0]; pts.forEach((c, i) => { let lo = Math.max(0, i - 1), hi = Math.min(pts.length - 1, i + 1); while (lo > 0 && Math.hypot(...V.add(pts[hi], pts[lo], -1)) < 1e-6) lo--; while (hi < pts.length - 1 && Math.hypot(...V.add(pts[hi], pts[lo], -1)) < 1e-6) hi++; const d = V.norm(V.add(pts[hi], pts[lo], -1)), b = V.norm(V.cross(d, side)); side = V.cross(b, d); ring(c, side, b, d, rad(i), 0, shade, fade(i / (pts.length - 1)), i > 0); }); }
const bezier = (P, n) => Array.from({length: n + 1}, (_, i) => { const t = i / n, u = 1 - t; return [0, 1, 2].map(k => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]); });
function placeLead() {
  fresh = true; nvert = 0; tris = topo === kind ? null : []; grip.length = 0;
  [0, 1].forEach(j => {
    const s = j ? 1 : -1, dn = V.norm(V.add(ENTRY[j], TARGET[j], -1)), tip = V.add(TARGET[j], dn, -10), at = q => V.add(tip, dn, q), top = Math.hypot(...V.add(ENTRY[j], tip, -1));
    const line = (a, b, n) => Array.from({length: n + 1}, (_, i) => at(a + (b - a) * i / n));
    tube([at(0), ...line(0, top, 24)], i => i ? 1.05 : .2, .75, () => 1);
    for (let k = 0; k < 4; k++) { const a = 1.5 + k * 7; CON[j][k] = at(a + 2.5); tube([at(a), at(a), at(a + 2.5), at(a + 5), at(a + 5)], i => i === 0 || i === 4 ? 1.05 : k === contact ? 2.7 : 2, k === contact ? 2 : .9, () => 1); }
    tube(bezier([ENTRY[j], V.add(ENTRY[j], dn, 26), [27 * s, 22, 74], [34 * s, -30, 66]], 60), i => i < 1 ? 3.2 : 1.1, .34, t => t < .45 ? 1 : 1 - (t - .45) / .55);
  });
  frame = {o: TARGET[0], u: [1, 0, 0], v: [0, 1, 0]};
  uploadTube();
}
const CLOUD = prog(`layout(location=0)in vec3 P;layout(location=1)in float U;uniform mat4 vp;uniform vec3 at,ax,ux,vy;uniform float radius,dp,tm,st,len,depth;flat out float al;out vec3 col;flat out float bit;flat out vec3 idc;float hh(float v){return fract(sin(v*12.9898)*43758.5453);}
void main(){float id=float(gl_VertexID),on=st>0.?min(1.,st*3.)*(1.-smoothstep(5.4,6.,st)):0.;vec3 p=P;float g,size;
 if(U<-1.5){float k=-2.-U,f=fract(k+st*1.3),r=depth*(1.-f*.88);p=at+(ux*P.x+vy*P.y+ax*P.z)*r;col=mix(vec3(.75),vec3(1.,.42,.46),f*f);al=mix(.3,.8,on)*smoothstep(0.,.1,f)*(1.-smoothstep(.85,1.,f))*(.45+.55*f);size=6.;}
 else if(U<0.){float d=length(P);p=at+(P+ax*dot(P,ax)*(len-1.))*radius;float w=.5+.5*sin(d*9.-st*14.);g=(1.-d*.55)*mix(.8,.45+.75*w,on);col=mix(vec3(1.,.25,.29),vec3(1.,.85,.82),(1.-d)*.7);al=clamp(g,0.,1.);size=7.;}
 else{float a=st-.25-U*1.6,w=a>0.?exp(-pow(fract(a*1.5)-.15,2.)*60.):0.;col=mix(vec3(.62),vec3(1.,.36,.4),max(w*on,.15*on));al=mix(.6,.55+.45*w,on)*(1.-U*.35);size=7.5;}
 gl_Position=vp*vec4(p,1.);bit=step(.5,hh(id*.37+floor(tm*(on>0.?7.:1.2)+hh(id*.91)*9.)*.417));idc=vec3(0.);gl_PointSize=size*dp;}`,
`in vec3 col;flat in float al;flat in float bit;flat in vec3 idc;out vec4 c;
void main(){vec2 p=(gl_PointCoord-.5)*vec2(10.56,-10.56);float d0=abs(length(p/vec2(1.85,3.05))-1.)*1.85-.8;vec2 pa=p-vec2(0.,-3.05);float d1=length(pa-vec2(0.,clamp(pa.y,0.,6.1)))-.85;vec2 ba=vec2(-1.4,-1.35),fa=p-vec2(0.,3.05);d1=min(d1,length(fa-ba*clamp(dot(fa,ba)/dot(ba,ba),0.,1.))-.8);
 float ink=1.-smoothstep(-.5,.5,bit>.5?d1:d0);if(ink<.05)discard;c=vec4(col,ink*al);}`);
const deep = (() => { let z = 11; const rnd = () => (z = (z * 48271) % 2147483647) / 2147483647, P = [], U = [];
  while (P.length < 300 * 3) { const p = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]; if (Math.hypot(...p) < 1) { P.push(...p); U.push(-1); } }
  const cloud = U.length;
  // wavefronts: caps of spheres about the focus, as wide as the transducer
  const wave = U.length; for (let k = 0; k < 7; k++) for (let i = 0; i < 90; i++) { const th = Math.sqrt(rnd()) * .42, ph = rnd() * 2 * Math.PI; P.push(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)); U.push(-2 - (k + (rnd() - .5) * .12) / 7); }
  const tracts = U.length;
  // the main tracts this target is known for: cingulum, forceps minor, uncinate
  for (const [j, s] of [[0, -1], [1, 1]]) for (const way of [[[8 * s, 44, 8], [8 * s, 8, 42], [7 * s, -44, 26]], [[6 * s, 36, -16], [10 * s, 48, -8], [18 * s, 62, 2]], [[16 * s, 18, -20], [32 * s, 6, -16], [44 * s, 6, -30]]]) {
    const pts = bezier([TARGET[j], ...way.map(mni)], 34); pts.forEach((p, i) => { if (i > 1) { P.push(...p.map(x => x + (rnd() - .5) * 2.2)); U.push(i / 34); } }); }
  const va = gl.createVertexArray(); gl.bindVertexArray(va); buf(0, new Float32Array(P), 3); buf(1, new Float32Array(U), 1); gl.bindVertexArray(null); return {va, cloud, wave, tracts, n: U.length}; })();
const RC = 65, fus = {o: [0, 0, 0], n: [1, 0, 0], a: [0, 1, 0], b: [0, 0, 1], depth: 65};
function placeTransducer() {
  fresh = true; nvert = 0; tris = topo === kind ? null : []; grip.length = 0;
  const k = 1 / Math.hypot(dir[0] / SC[0], dir[1] / SC[1], dir[2] / SC[2]), sp = dir.map(x => x * k), n = V.norm([sp[0] / SC[0] ** 2, sp[1] / SC[1] ** 2, sp[2] / SC[2] ** 2]), o = V.add(sp, n, 13);
  const a = V.norm(V.cross(Math.abs(n[2]) > .9 ? [1, 0, 0] : [0, 0, 1], n)), b = V.cross(n, a);
  Object.assign(fus, {o, n, a, b, depth: 30 + size});
  const torus = (r0, rt, h, shade) => { const lift = RC - Math.sqrt(RC * RC - r0 * r0); for (let i = 0; i <= 72; i++) { const t = i / 36 * Math.PI, nx = V.add(a.map(x => x * Math.cos(t)), b, Math.sin(t)); ring(V.add(V.add(o, nx, r0), n, -lift), nx, n.map(x => x * h), n, rt, 0, shade, 1, i > 0); } };
  torus(3.6, 3.6, .55, .9); torus(11.6, 3.6, .55, .9); torus(19.6, 3.6, .55, .9); torus(26, 2, 1, 2); // elements of the array, then the red rim
  const down = V.norm(V.add(V.add(n, [0, -.6, 0]), [0, 0, -1], .2)), P = [V.add(o, n, 2), V.add(o, n, 34), V.add(V.add(o, n, 46), down, 8), V.add(V.add(o, n, 52), down, 30)]; // a short tail that only leads away from the head
  tube(bezier(P, 50), i => i < 5 ? 5.5 : 2.2, .34, t => t < .4 ? 1 : 1 - (t - .4) / .6);
  frame = {o, u: a, v: b};
  uploadTube();
}
function placeCoil() {
  if (kind === 'e') return placeElectrodes();
  if (kind === 'u') return placeTransducer();
  if (kind === 'd') return placeLead();
  const k = 1 / Math.hypot(dir[0] / SC[0], dir[1] / SC[1], dir[2] / SC[2]), sp = dir.map(x => x * k);
  axis = V.norm([sp[0] / SC[0] ** 2, sp[1] / SC[1] ** 2, sp[2] / SC[2] ** 2]);
  const o = V.add(sp, axis, 7), fwd = V.norm(V.add([0, 1, 0], axis, -axis[1])), side = V.cross(fwd, axis);
  const u = V.add(side.map(x => x * Math.cos(twist)), fwd, Math.sin(twist)), v = V.cross(axis, u), at = (x, y) => V.add(V.add(o, u, x), v, y); frame = {o, u, v};

  // field source: dipoles filling the area of each wing, weighted by the number of turns around them
  dips.fill(0); let n = 0; const put = (x, y, w) => { const p = at(x, y); dips.set([p[0], p[1], p[2], w], n++ * 4); }, S = R * 2 / 1000;
  if (kind === 'b') for (const s of [-1, 1]) for (const [x, y, w] of WING.dip) put(-s * (x * S - 2.2), y * S, -s * w);
  else for (const [sx, sg] of kind === '8' ? [[-1, 1], [1, -1]] : [[0, 1]]) RINGS.forEach((m, i) => { const r = (i + .5) / 5 * R, turns = i < 3 ? 3 : 5 - i; for (let j = 0; j < m; j++) { const a = 2 * Math.PI * (j + .5 * (i % 2)) / m; put(sx * wing() + r * Math.cos(a), r * Math.sin(a), sg * turns * R * R * (2 * i + 1) / m / 25); } });
  fresh = false; peak = 0; const near = V.add(o, axis, -20);
  for (let i = 0; i < N; i += 2) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], dd = (x - near[0]) ** 2 + (y - near[1]) ** 2 + (z - near[2]) ** 2; if (dd > (kind === 'c' ? 1400 + R * R * 1.3 : 1600)) continue; const e = E(x, y, z, n); if (e > peak) peak = e; }

  // windings
  nvert = 0; tris = topo === kind ? null : [];
  const path = (pts, r, closed) => { const L = pts.length; for (let i = 0; i < (closed ? L + 1 : L); i++) { const p = pts[i % L], a = pts[closed ? (i - 1 + L) % L : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % L : Math.min(L - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = V.add(u.map(q => q * ty / l), v, -tx / l); ring(at(p[0], p[1]), nx, axis, axis, r, 0, 1, 1, i > 0); } };
  if (kind === 'b') for (const s of [-1, 1]) path(WING.path.map(([x, y]) => [-s * (x * S - 2.2), y * S]), R * .0235);
  else for (const x0 of kind === '8' ? [-wing(), wing()] : [0]) for (const t of TURNS) path(Array.from({length: 96}, (_, i) => { const a = i / 48 * Math.PI; return [x0 + R * t * Math.cos(a), R * t * Math.sin(a)]; }), 1 + R * .017, true);

  // handle and cable: leaves the coil, levels off, then the cable hangs and fades out
  let s = 0, c = V.add(at(0, kind === 'c' ? -R : kind === 'b' ? -R * .5 : 0), axis, 1), a = u; const back = v.map(x => -x), hang = V.norm(V.add(V.add([0, 0, -1], back, .35), axis, .25)), K = .82 + R * .005;
  const dirAt = s => { if (s < 91) { const f = .16 + .62 * Math.exp(-s / 11); return V.add(back.map(x => x * Math.cos(f)), axis, Math.sin(f)); } const w = Math.min(1, (s - 91) / 120), e = w * w * (3 - 2 * w); return V.norm(V.add(V.add(back.map(x => x * .987), axis, .16).map(x => x * (1 - e)), hang, e)); };
  grip.length = 0;
  for (const [s0, s1, r0, r1, sh, st] of GRIP) for (let i = 0; i <= st; i++) {
    const q = s0 + (s1 - s0) * i / st; while (s < q - 1e-6) { const h = Math.min(2.5, q - s); c = V.add(c, dirAt(s + h / 2), h * K); s += h; }
    const t = dirAt(s), b = V.norm(V.cross(t, a)); a = V.cross(b, t); const e = i / st, r = r0 + (r1 - r0) * (s1 > s0 && st > 2 ? e * e * (3 - 2 * e) : e), tilt = s1 === s0 ? (r1 > r0 ? -40 : 40) : -(r1 - r0) / (s1 - s0) * (st > 2 ? 6 * e * (1 - e) : 1);
    if (s <= 175) grip.push([c, r * K]);
    ring(c, a, b, t, r * K, tilt, sh, Math.max(0, Math.min(1, (235 - s) / 120)), i > 0);
  }
  uploadTube();
}
function E(x, y, z, n) { // same formula as the shader, used to find the peak
  let ex = 0, ey = 0, ez = 0; const [mx, my, mz] = axis, cx = y * mz - z * my, cy = z * mx - x * mz, cz = x * my - y * mx, pm = x * mx + y * my + z * mz;
  for (let i = 0; i < n * 4; i += 4) { const X = dips[i], Y = dips[i + 1], Z = dips[i + 2], w = dips[i + 3], ax = X - x, ay = Y - y, az = Z - z, A = Math.sqrt(ax * ax + ay * ay + az * az), L = Math.sqrt(X * X + Y * Y + Z * Z), ar = ax * X + ay * Y + az * Z, F = A * (L * A + L * L - x * X - y * Y - z * Z), g = (A * A / L + ar / A + 2 * A + 2 * L) * (X * mx + Y * my + Z * mz) - (A + 2 * L + ar / A) * pm, k = w / (F * F); ex -= k * (F * cx - g * (y * Z - z * Y)); ey -= k * (F * cy - g * (z * X - x * Z)); ez -= k * (F * cz - g * (x * Y - y * X)); }
  return Math.sqrt(ex * ex + ey * ey + ez * ez);
}

/* camera: simple perspective orbit, with the view shifted beside the text */
let cam, room = null;
const tune = $('.tune'), words = $('.intro .inner');
function measure() { // the space the text leaves free: beside it in wide windows, above it in tall ones
  const c = cv.getBoundingClientRect(), t = words.getBoundingClientRect(), w = c.width, h = c.height, left = t.left - c.left, top = t.top - c.top, bar = $('.bar').offsetHeight, th = () => tune.offsetHeight, put = (x, y, wd) => { tune.style.setProperty('--x', x + 'px'); tune.style.setProperty('--w', wd + 'px'); if (y !== null) tune.style.setProperty('--y', y + 'px'); };
  if (matchMedia('(max-aspect-ratio:115/100)').matches) { put(left, null, Math.min(w - left * 2, 620)); const below = innerHeight > 480, y = below ? h - th() - Math.max(18, h * .034) : top - th() - Math.max(18, h * .034); put(left, y, Math.min(w - left * 2, 620)); room = [left, below ? t.bottom - c.top + 8 : bar + 4, w - left, y - 12]; }
  else { const x = left + t.width + Math.max(28, w * .025), x1 = w - left, wd = Math.min(x1 - x, 620), mid = (x + x1) / 2; put(mid - wd / 2, null, wd); const y = h - th() - Math.max(12, h * .045); put(mid - wd / 2, y, wd); const spare = Math.max(0, x1 - x - (y - bar - 18) * 200 / 176); room = [x, bar + 4, x1 - spare * .5, y - 14]; const c = (room[0] + room[2]) / 2; put(Math.max(x, c - wd / 2), y, wd); }
  if (!document.fonts || document.fonts.status === 'loaded') tune.classList.add('set'); // show the controls only once they are where they will stay
}
function camera() {
  const w = cv.clientWidth, h = cv.clientHeight, f = [Math.cos(pitch) * Math.sin(yaw) * -1, -Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch)];
  const D = 620, right = V.norm(V.cross([0, 0, 1], f)), up = V.cross(f, right), eye = f.map(x => x * D);
  if (!room) measure(); const [x0, y0, x1, y1] = room, px = Math.max(.6, Math.min((x1 - x0) / 200, (y1 - y0) / 176)), sx = 2 * ((x0 + x1) / 2 + 10 * px) / w - 1, sy = 1 - 2 * ((y0 + y1) / 2 - 15 * px) / h; // brain and coil together are about 200 by 176 mm
  const zoom = px * D, n = 200, fa = 1100, a = 2 * zoom / w, b = 2 * zoom / h, c = -(fa + n) / (fa - n), d = -2 * fa * n / (fa - n);
  const row = (r, k) => [r[0] * k, r[1] * k, r[2] * k, 0], X = row(right, a), Y = row(up, b), m = new Float32Array(16);
  for (let i = 0; i < 3; i++) { m[i * 4] = X[i] - f[i] * sx; m[i * 4 + 1] = Y[i] - f[i] * sy; m[i * 4 + 2] = f[i] * c; m[i * 4 + 3] = -f[i]; }
  m[12] = D * sx; m[13] = D * sy; m[14] = -D * c + d; m[15] = D;
  cam = {m, f, right, up, eye, w, h, a, b, sx, sy};
}
const rayAt = e => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / cam.w * 2 - 1 - cam.sx) / cam.a, y = (1 - (e.clientY - r.top) / cam.h * 2 - cam.sy) / cam.b; return V.norm(V.add(V.add(cam.f.map(k => -k), cam.right, x), cam.up, y)); };
function hitHead(e) { // where the pointer meets the scalp; off the edge, the nearest rim point
  const d = rayAt(e), S = SC.map(s => s + 7), o = cam.eye.map((x, i) => x / S[i]), k = d.map((x, i) => x / S[i]), A = V.dot(k, k), B = V.dot(o, k), D = B * B - A * (V.dot(o, o) - 1), t = (-B - Math.sqrt(Math.max(D, 0))) / A;
  return {on: D > 0, p: V.add(cam.eye, d, t)};
}
const clampDir = d => { d = V.norm(d); if (d[2] < -.12) d = V.norm([d[0], d[1], -.12 * Math.hypot(d[0], d[1])]); return d; };
const screen = p => { const m = cam.m, W = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / W + 1) / 2 * cam.w, (1 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / W) / 2 * cam.h]; };
const overGrip = e => { // within the drawn handle, plus a margin (wider for fingers)
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, pad = e.pointerType === 'mouse' ? 9 : 20, mm = screen(V.add(frame.o, cam.right, 10)), o = screen(frame.o), px = Math.hypot(mm[0] - o[0], mm[1] - o[1]) / 10;
  let a = null; for (const [c, w] of grip) { const b = screen(c); if (a) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < w * px + pad) return true; } a = b; }
  return false;
};
const overCoil = e => { if (kind === 'u') { const r = cv.getBoundingClientRect(), p = screen(frame.o); return Math.hypot(e.clientX - r.left - p[0], e.clientY - r.top - p[1]) < (e.pointerType === 'mouse' ? 40 : 52); } if (overGrip(e)) return true; const r = cv.getBoundingClientRect(), s = screen(frame.o), t = screen(V.add(frame.o, frame.u, kind === 'c' ? R : R * 2)), s2 = screen(V.add(frame.o, cam.right, R)); const reach = Math.max(44, Math.hypot(t[0] - s[0], t[1] - s[1]) * .9, Math.hypot(s2[0] - s[0], s2[1] - s[1])); return Math.hypot(e.clientX - r.left - s[0], e.clientY - r.top - s[1]) < reach; };

const spots = $$('.spot');
function placeSpots() { // small dots on the cortex; hidden when behind the brain or under the coil
  for (const b of spots) { const p = V.add(targets[b.dataset.t], ctr, -1), d = V.norm(p), s = screen(V.add(p, d, 5)), show = V.dot(d, cam.f) > .12 && Math.hypot(...V.add(d, dir, -1)) > .38; b.style.transform = `translate(${s[0]}px, ${s[1]}px)`; b.classList.toggle('off', !show); b.tabIndex = show ? 0 : -1; }
}
let crisp = true, slow = 0; // drawn at double resolution for clean edges, or lower where that makes the motion stutter
function draw() {
  const own = Math.min(devicePixelRatio || 1, 2), dpr = crisp ? Math.max(own, Math.min(2, Math.sqrt(9e6 / (cv.clientWidth * cv.clientHeight)))) : Math.min(own, 1.25), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  camera(); placeSpots(); gl.viewport(0, 0, W, H); gl.clearColor(.1098, .1098, .1098, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
  const lamp = V.norm(V.add(V.add(cam.f.map(x => x * .75), cam.up, .8), cam.right, -.45));
  const use = P => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.vp, false, cam.m); gl.uniform3fv(P.u.eye, cam.f); if (P.u.lamp) gl.uniform3fv(P.u.lamp, lamp); if (P.u.peak) gl.uniform1f(P.u.peak, peak); };
  const brain = far => { use(P1); gl.uniform1f(P1.u.dp, dpr); gl.uniform1f(P1.u.heat, heat); gl.uniform1f(P1.u.tm, calm ? 0 : performance.now() / 1000 % 3600); gl.uniform1i(P1.u.far, far); gl.uniform3fv(P1.u.right, cam.right); gl.uniform3fv(P1.u.up, cam.up); gl.bindVertexArray(va1); gl.drawElements(gl.TRIANGLES, fine.length, gl.UNSIGNED_INT, 0); };
  if (idPass) { // which digits show against the brain: digits don't hide each other here
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.colorMask(false, false, false, false); brain(false); gl.colorMask(true, true, true, true);
    use(DIG); gl.uniform1f(DIG.u.dp, dpr); gl.uniform1i(DIG.u.idp, true); gl.uniform1i(DIG.u.flying, false); gl.uniform1i(DIG.u.fx, 0); gl.bindVertexArray(va3); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.drawElements(gl.POINTS, spotsOn.length, gl.UNSIGNED_INT, 0); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.bindVertexArray(null); return;
  }
  if (flight) { // digits in the air: no brain, no coil
    use(DIG); const u = DIG.u; gl.uniform1f(u.dp, dpr); gl.uniform1f(u.heat, 0); gl.uniform1f(u.tm, performance.now() / 1000 % 3600); gl.uniform1i(u.idp, false); gl.uniform1i(u.flying, true); gl.uniform1i(u.fx, 0); gl.uniform1f(u.st, 0); gl.uniform1f(u.dim, 1);
    for (const k of ['ft', 'spread', 'ripple', 'floorY']) gl.uniform1f(u[k], flight[k]); for (const k of ['res', 'p0', 'p1', 'p2', 'mid', 'span']) gl.uniform2fv(u[k], flight[k]);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(va3); const own = gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, flight.ib); gl.drawElements(gl.POINTS, flight.n, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, own); gl.bindVertexArray(null); gl.disable(gl.BLEND); return;
  }
  if (kind === 'd' || kind === 'u') { // see-through brain: ghost digits, then the leads, then what glows around and beyond them
    const st = stim ? stim.st : 0, tm = calm ? 0 : performance.now() / 1000 % 3600;
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    use(DIG); const u = DIG.u; gl.uniform1f(u.dp, dpr); gl.uniform1f(u.heat, 0); gl.uniform1f(u.tm, tm); gl.uniform1i(u.idp, false); gl.uniform1i(u.flying, false); gl.uniform1i(u.fx, stim && kind === 'd' ? 3 : 0); gl.uniform1f(u.st, st); gl.uniform1f(u.dim, .8); gl.uniform1f(u.ghost, .45);
    gl.uniform3fv(u.hot, mni([8, 58, 2])); gl.uniform3fv(u.far1, mni([44, 6, -30])); gl.uniform3fv(u.far2, mni([7, -44, 26])); gl.bindVertexArray(va3); gl.drawElements(gl.POINTS, spotsOn.length, gl.UNSIGNED_INT, 0); gl.uniform1f(u.ghost, 0);
    gl.enable(gl.BLEND); gl.depthMask(false); use(CLOUD); const c = CLOUD.u; gl.uniform1f(c.dp, dpr); gl.uniform1f(c.tm, tm); gl.uniform1f(c.st, st); gl.bindVertexArray(deep.va);
    if (kind === 'd') { gl.uniform1f(c.radius, 9 + (size - 15) * .25); gl.uniform1f(c.len, 1); gl.drawArrays(gl.POINTS, deep.tracts, deep.n - deep.tracts); for (const j of [0, 1]) { gl.uniform3fv(c.at, CON[j][contact]); gl.drawArrays(gl.POINTS, 0, deep.cloud); } }
    else { const focus = V.add(fus.o, fus.n, -fus.depth); gl.uniform3fv(c.at, focus); gl.uniform3fv(c.ax, fus.n); gl.uniform3fv(c.ux, fus.a); gl.uniform3fv(c.vy, fus.b); gl.uniform1f(c.depth, fus.depth); gl.uniform1f(c.radius, 6); gl.uniform1f(c.len, 2.8);
      gl.drawArrays(gl.POINTS, deep.wave, deep.tracts - deep.wave); gl.drawArrays(gl.POINTS, 0, deep.cloud); }
    gl.depthMask(true); gl.disable(gl.BLEND);
    if (kind === 'u') { gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false); brain(false); gl.colorMask(true, true, true, true); } // the transducer and its cable go behind the head, not over it
    use(P2); gl.uniform2f(P2.u.slide, 0, 0); gl.bindVertexArray(va2); gl.drawElements(gl.TRIANGLES, ntri, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null); return;
  }
  // two passes each: the first finds which surface is outermost at every pixel, the second colors only that one
  const layer = (far, cmp) => { gl.depthFunc(cmp); gl.colorMask(false, false, false, false); brain(far); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL); if (!far) gl.enable(gl.BLEND); brain(far); gl.depthFunc(gl.LESS); };
  solve(); gl.disable(gl.BLEND); gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearDepth(0); gl.clear(gl.DEPTH_BUFFER_BIT); layer(true, gl.GREATER); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
  if (!noCoil) { use(P2); gl.uniform2f(P2.u.slide, 1.6 * away, -1.25 * away); gl.bindVertexArray(va2); gl.drawElements(gl.TRIANGLES, ntri, gl.UNSIGNED_SHORT, 0); }
  layer(false, gl.LESS);
  use(DIG); gl.uniform1f(DIG.u.dp, dpr); gl.uniform1f(DIG.u.heat, heat); gl.uniform1f(DIG.u.tm, calm ? 0 : performance.now() / 1000 % 3600); gl.uniform1i(DIG.u.idp, false); gl.uniform1i(DIG.u.flying, false);
  gl.uniform1i(DIG.u.fx, stim ? stim.mode : 0); gl.uniform1f(DIG.u.st, stim ? stim.st : 0); const lull = stim && stim.mode === 2 && stim.st >= 7, calmed = lull ? Math.min(1, Math.max(0, (stim.st - 9.3) / 2.7)) : 1;
  gl.uniform1f(DIG.u.dim, .3 + .7 * calmed); gl.uniform1f(DIG.u.heat, stim ? heat * (lull ? .2 + .8 * calmed : .22) : heat); // the resting field fades back so the activity stands out
  if (lull && stim.st < 9.3) gl.uniform1f(DIG.u.tm, stim.hold);
  if (stim && stim.mode === 1) { gl.uniform3fv(DIG.u.hot, stim.hot); gl.uniform3fv(DIG.u.far1, [-stim.hot[0], stim.hot[1], stim.hot[2]]); gl.uniform3fv(DIG.u.far2, [stim.hot[0] * .85, stim.hot[1] - 95, stim.hot[2] + 5]); } gl.bindVertexArray(va3);
  gl.enable(gl.BLEND); gl.depthFunc(gl.LEQUAL); gl.drawElements(gl.POINTS, spotsOn.length, gl.UNSIGNED_INT, 0); gl.depthFunc(gl.LESS);
  gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use(SHELL); gl.uniform1f(SHELL.u.dpr, dpr); gl.uniform1f(SHELL.u.gap, 2.6); gl.bindVertexArray(shell.va); 
  gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
setInterval(() => { if (!calm && !swarming && seen && !running && !document.hidden) draw(); }, 80); // the digits keep ticking

/* opening: grey digits flock in and shape the brain; then the coil slides in and its field turns them red */
const played = (() => { try { return !!sessionStorage.getItem('zd-intro'); } catch { return false; } })(); // the full opening plays once per visit
let stim = null, idPass = false, swarming = !calm && !played, noCoil = false, flight = null, heat = swarming ? 0 : 1, away = swarming ? 1 : 0, intro = null;
if (swarming) cv.style.opacity = 0;
function swarm() {
  if (!swarming) return;
  try { sessionStorage.setItem('zd-intro', '1'); } catch {}
  intro && intro.abort(); const me = intro = new AbortController(); heat = 0; away = 1;
  dir = goal.slice(); twist = twGoal = twistFor(goal); placeCoil(); // the coil starts in place, it doesn't turn in
  draw(); // sizes the canvas
  // which digits can be seen in the finished picture: drawn as numbered dots off screen, without smoothing, so no number gets blended into another
  const W = cv.width, H = cv.height, ids = new Uint8Array(W * H * 4), fb = gl.createFramebuffer(), rbs = [gl.RGBA8, gl.DEPTH_COMPONENT24].map((f, i) => { const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, f, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, i ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb); return rb; });
  idPass = true; draw(); idPass = false; gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, ids); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); rbs.forEach(rb => gl.deleteRenderbuffer(rb));
  const hit = new Uint8Array(NV + 1); for (let q = 0; q < ids.length; q += 4) { const n = ids[q] + ids[q + 1] * 256 + ids[q + 2] * 65536; if (n <= NV) hit[n] = 1; }
  const r = cv.getBoundingClientRect(), seenIds = []; let mx = 0, my = 0, lo = 1e9, hi = -1e9;
  for (const i of spotsOn) {
    if (!hit[i + 1]) continue; const [sx, sy] = screen([smoothPos[i * 3] + cam.f[0] * 2, smoothPos[i * 3 + 1] + cam.f[1] * 2, smoothPos[i * 3 + 2] + cam.f[2] * 2]);
    seenIds.push(i); mx += sx; my += sy; lo = Math.min(lo, sx); hi = Math.max(hi, sx);
  }
  if (!seenIds.length) { swarming = false; heat = 1; away = 0; cv.style.opacity = 1; draw(); return; }
  mx /= seenIds.length; my /= seenIds.length;
  const VW = innerWidth, VH = innerHeight, tall = matchMedia('(max-aspect-ratio:115/100)').matches;
  const floor = tall ? tune.getBoundingClientRect().top - 6 - r.top : 0; // tall screens: nothing flies over the buttons or the name
  const at = (x, y) => [x - r.left, y - r.top], fl = floor + r.top;
  const list = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, list); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(seenIds), gl.STATIC_DRAW);
  const air = {ib: list, n: seenIds.length, ft: 0, res: [r.width, r.height], mid: [mx, my], span: [lo, hi], floorY: floor, spread: tall ? .35 : 1, ripple: window.RIPPLE * (tall ? .4 : 1),
    p0: tall ? at(VW * 1.25, fl * .78) : at(VW * 1.12, VH * .92), p1: tall ? at(VW * .50, fl * .96) : at(VW * .30, VH * 1.02), p2: tall ? at(-VW * .05, fl * .52) : at(VW * .36, -VH * .10)};
  flight = air; draw(); cv.style.opacity = 1;
  const END = 3780; let t0 = 0, over = false;
  const land = () => { if (over) return; over = true; flight = null; swarming = false; gl.deleteBuffer(air.ib); cv.style.opacity = 1; draw(); };
  const enter = () => { // the coil slides in along its handle; the red spreads out from under it as it arrives
    let c0 = 0; const move = now => {
      if (me.signal.aborted) return; c0 = c0 || now; const t = (now - c0) / 1000, A = .55, T = 1.9, k = Math.min(1, t / T), s = Math.min(1, t / A), g = Math.min(1, Math.max(0, (t - A) / (T - A)));
      away = t < A ? (2 * s * s * s - 3 * s * s + 1) - (s * s * s - 2 * s * s + s) * A * 2 + (3 * s * s - 2 * s * s * s) * .15 - (s * s * s - s * s) * A * .33 : .15 * Math.pow(1 - g, 3); // swoops in, then glides the last stretch and settles
      const h = Math.min(1, Math.max(0, (t - .45) / 1.2)); heat = h * h * (3 - 2 * h); draw(); // fast at first, then slower and slower until it settles
      if (k < 1) requestAnimationFrame(move);
    };
    requestAnimationFrame(move);
  };
  const done = () => { land(); enter(); };
  const skip = () => { if (me.signal.aborted) return; me.abort(); heat = 1; away = 0; if (over) draw(); else land(); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, skip, {passive: true, signal: me.signal}));
  addEventListener('resize', () => { if (innerWidth !== VW) skip(); }, {signal: me.signal}); // a changed width moves the brain
  const fly = now => {
    if (over) return; t0 = t0 || now; air.ft = now - t0; draw();
    if (air.ft < END) requestAnimationFrame(fly); else done();
  };
  requestAnimationFrame(fly);
}
window.RIPPLE = 90;
const go = document.getElementById('stim'), trace = document.getElementById('trace'), DUR_FX = {1: 5.8, 2: 12, 3: 6, 4: 6};
const nearest = o => { let best = 0, bd = 1e12; for (let i = 0; i < N; i++) { const d = (pos[i * 3] - o[0]) ** 2 + (pos[i * 3 + 1] - o[1]) ** 2 + (pos[i * 3 + 2] - o[2]) ** 2; if (d < bd) { bd = d; best = i; } } return [smoothPos[best * 3], smoothPos[best * 3 + 1], smoothPos[best * 3 + 2]]; };
function drawTrace() { // pulses first, then the response, drawn as time passes
  const g = trace.getContext('2d'), w = trace.width, h = trace.height, m = h / 2; g.clearRect(0, 0, w, h); if (!stim) return;
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, m - 1, w, 2);
  const D = DUR_FX[stim.mode], X = t => t / D * w, line = (from, to, f, c) => { if (stim.st <= from) return; g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); for (let t = from; t <= Math.min(to, stim.st); t += D / w / 3) g.lineTo(X(t), m - f(t) * m * .9); g.stroke(); };
  if (stim.mode === 4) { // pulsed ultrasound: bursts of a fast carrier
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); for (let px = 0; px <= X(Math.min(stim.st, D)); px++) { const t = px / w * D, on = t % .6 < .3 ? 1 : 0; g.lineTo(px, m - on * (px % 4 < 2 ? .6 : -.6) * m); } g.stroke();
  } else if (stim.mode === 3) { // steady high-frequency pulses
    g.fillStyle = '#fff'; for (let t = .1; t < Math.min(stim.st, D); t += .13) { g.fillRect(X(t), m * .3, 2.5, m * .7); g.fillRect(X(t) + 3, m, 2.5, m * .3); }
  } else if (stim.mode === 1) {
    line(0, D, t => { let y = 0; for (let k = 0; k < 7; k++) { const a = t - .2 - .7 * k - .2; if (a > 0 && a < .4) y += .45 * Math.sin(a * 32) * Math.exp(-a / .1); } return y; }, '#f1f1f1');
    g.fillStyle = '#fff'; for (let k = 0; k < 7; k++) for (let j = 0; j < 3; j++) { const t = .2 + .7 * k + .07 * j; if (stim.st > t) g.fillRect(X(t), m * .15, 2.5, m * .85); }
  } else {
    line(0, 1.2, t => Math.floor(t * 22) % 2 ? .75 : -.75, '#fff');
    let phase = 0, prev = 1.2; line(1.2, 7, t => { const u = (t - 1.2) / 5.8; phase += (t - prev) * 2 * Math.PI * (13 - 10 * u); prev = t; const a = .15 + .8 * Math.min(1, u * 2.2); return a * (Math.sin(phase) * .7 + Math.pow(Math.max(0, Math.sin(phase + .9)), 8) * .5); }, '#f1f1f1');
    line(7, D, t => (.015 + .13 * Math.min(1, Math.max(0, (t - 9.3) / 2.7))) * (Math.sin(t * 23) + Math.sin(t * 57)) * .7, '#f1f1f1');
  }
}
function stopStim() { if (!stim) return; stim = null; go.removeAttribute('aria-label'); go.classList.remove('on'); drawTrace(); draw(); }
if (go) { go.hidden = calm; go.onclick = () => {
  if (stim) return stopStim();
  const me = stim = {mode: kind === 'e' ? 2 : kind === 'd' ? 3 : kind === 'u' ? 4 : 1, st: 0, t0: 0, hold: performance.now() / 1000 % 3600, hot: kind === 'e' ? [0, 0, 0] : nearest(frame.o)};
  go.setAttribute('aria-label', 'Stop stimulation'); go.classList.add('on'); trace.width = trace.clientWidth * 2; trace.height = trace.clientHeight * 2;
  const step = now => { if (stim !== me) return; me.t0 = me.t0 || now; me.st = (now - me.t0) / 1000; if (me.mode === 1) me.hot = nearest(frame.o); if (me.st >= DUR_FX[me.mode]) return stopStim(); draw(); drawTrace(); requestAnimationFrame(step); };
  requestAnimationFrame(step);
}; $$('[data-k],[data-coil]').forEach(b => b.addEventListener('click', stopStim)); }
setTimeout(swarm, 120);
let last = 0, running = false;
function tick(now) {
  const dt = Math.min(50, now - last || 16), wait = last ? Math.min(200, now - last) : 0; last = now; if (crisp) { slow = wait > 45 ? slow + wait : Math.max(0, slow - 60); if (slow > 700) { // some browsers hold motion at 30 frames a second (33 ms), which is fine;
      crisp = false; dirty = true; } } const k = calm ? 1 : 1 - Math.exp(-dt / (drag === 'coil' ? 45 : 260)), ky = calm ? 1 : 1 - Math.exp(-dt / (drag ? 40 : 320));
  twGoal = twistFor(goal); const dd = V.add(goal, dir, -1), move = Math.hypot(...dd) + Math.abs(twGoal - twist) + Math.abs(size - R) / 20, turn = Math.abs(yawG - yaw) + Math.abs(pitchG - pitch);
  if (move > 5e-4 || dirty) { dir = V.norm(V.add(dir, dd, k)); twist += (twGoal - twist) * k; R += (size - R) * (calm ? 1 : 1 - Math.exp(-dt / 70)); if (Math.abs(size - R) < .02) R = size; placeCoil(); }
  if (move > 5e-4 || turn > 5e-4 || dirty) { yaw += (yawG - yaw) * ky; pitch += (pitchG - pitch) * ky; draw(); dirty = false; }
  if (seen && (move > 5e-4 || turn > 5e-4 || drag)) requestAnimationFrame(tick); else running = false;
}
const wake = () => { dirty = true; if (!running && seen) { running = true; last = 0; requestAnimationFrame(tick); } };
onCoil = wake;
onTms = () => { yawG = 2.05; while (yawG - yaw > Math.PI) yawG -= 2 * Math.PI; while (yawG - yaw < -Math.PI) yawG += 2 * Math.PI; pitchG = .42; wake(); };
let coilGoal = null;
onFus = () => { coilGoal = goal.slice(); goal = V.norm([-1, .1, -.1]); dir = goal.slice(); yawG = 2.7; while (yawG - yaw > Math.PI) yawG -= 2 * Math.PI; while (yawG - yaw < -Math.PI) yawG += 2 * Math.PI; pitchG = .3; wake(); };
offFus = () => { if (coilGoal) { goal = coilGoal; dir = goal.slice(); } };
onDbs = () => { yawG = 2.15; while (yawG - yaw > Math.PI) yawG -= 2 * Math.PI; while (yawG - yaw < -Math.PI) yawG += 2 * Math.PI; pitchG = .2; wake(); };
const pickContact = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = e.pointerType === 'mouse' ? 16 : 26; CON.forEach(L => L.forEach((c, k) => { const p = screen(c), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = k; } })); return best; };
onMontage = m => { setMontage(m); $$('[data-m]').forEach(x => x.setAttribute('aria-pressed', x.dataset.m === m));
  yawG = {rul: -1.95, bt: -2.9, bf: 2.75}[m]; while (yawG - yaw > Math.PI) yawG -= 2 * Math.PI; while (yawG - yaw < -Math.PI) yawG += 2 * Math.PI; pitchG = {rul: .55, bt: .4, bf: .38}[m]; wake(); };

/* pointer: grab the coil to move it, grab the brain to turn it */
// the coil keeps its on-screen offset from the pointer, so it can be held anywhere, handle included
let padI = 0; const pickPad = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = e.pointerType === 'mouse' ? 34 : 46;
  els.c.forEach((c, j) => { const p = screen(c), d = Math.hypot(p[0] - x, p[1] - y), facing = V.dot(els[j], cam.f) > -.25; if (facing && d < bd) { bd = d; best = j; } }); return best; };
let drag = null, lastP = null, grab = [0, 0, 0], hold = [0, 0]; const held = e => hitHead({clientX: e.clientX + hold[0], clientY: e.clientY + hold[1]}).p;
cv.addEventListener('touchstart', e => { if (kind === 'e' ? pickPad(e.touches[0]) >= 0 : kind === 'd' ? pickContact(e.touches[0]) >= 0 : overCoil(e.touches[0])) e.preventDefault(); }, {passive: false});
cv.addEventListener('pointerdown', e => { if (e.button) return; if (kind === 'd') { const k = pickContact(e); if (k >= 0) { contact = k; wake(); return; } } if (kind === 'e' && (padI = pickPad(e)) >= 0) { const r = cv.getBoundingClientRect(), o = screen(els.c[padI]); hold = [o[0] + r.left - e.clientX, o[1] + r.top - e.clientY]; drag = 'pad'; cv.setPointerCapture(e.pointerId); cv.classList.add('on'); wake(); return; } drag = kind !== 'e' && overCoil(e) ? 'coil' : 'turn'; lastP = [e.clientX, e.clientY]; if (drag === 'coil') { const r = cv.getBoundingClientRect(), o = screen(frame.o); hold = [o[0] + r.left - e.clientX, o[1] + r.top - e.clientY]; grab = V.add(frame.o, held(e), -1); } cv.setPointerCapture(e.pointerId); cv.classList.add('on'); wake(); });
cv.addEventListener('pointermove', e => {
  if (!drag) { if (cam && e.pointerType === 'mouse') cv.style.cursor = kind === 'd' ? (pickContact(e) >= 0 ? 'pointer' : 'grab') : (kind === 'e' ? pickPad(e) >= 0 : overCoil(e)) ? 'move' : 'grab'; return; }
  if (drag === 'pad') { els.moved = padI; const u = clampDir(held(e)); els[padI].splice(0, 3, ...V.norm(u.map((x, k) => x / SC[k]))); $$('[data-m]').forEach(x => x.setAttribute('aria-pressed', 'false')); }
  else if (drag === 'coil') goal = clampDir(V.add(held(e), grab, 1)); else { yawG += (e.clientX - lastP[0]) * .008; pitchG = Math.max(-.2, Math.min(1.45, pitchG + (e.clientY - lastP[1]) * .006)); lastP = [e.clientX, e.clientY]; }
  wake();
});
const drop = () => { drag = null; cv.classList.remove('on'); }; cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
spots.forEach(b => b.onclick = () => { const t = b.dataset.t; goal = dirOf(targets[t]); yawG = {dlpfc: 2.05, motor: 1.75, sma: 2.3}[t]; while (yawG - yaw > Math.PI) yawG -= 2 * Math.PI; while (yawG - yaw < -Math.PI) yawG += 2 * Math.PI; pitchG = {dlpfc: .42, motor: .6, sma: .85}[t]; cv.focus({preventScroll: true}); wake(); });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(cv);
const refit = () => { room = null; wake(); }; new ResizeObserver(refit).observe(cv); new ResizeObserver(refit).observe(words); document.fonts && document.fonts.ready.then(refit);
cv.addEventListener('webglcontextlost', () => { $('.fallback').hidden = false; });
window.__coil = {get pads() { return els.c.map(screen); }, get gap() { return Math.hypot(...V.add(els.c[0], els.c[1], -1)); }, get g() { const r = cv.getBoundingClientRect(); return grip.map(([c]) => { const p = screen(c); return [p[0] + r.left, p[1] + r.top]; }); }, get s() { return {dir, goal, peak, R, yaw, pitch, o: screen(frame.o)}; }};
wake();
})();
