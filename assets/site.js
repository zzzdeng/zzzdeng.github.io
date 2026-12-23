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
$$('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; slider.max = kind === 'c' ? 90 : 70; size = +slider.value; $$('[data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); onCoil(); });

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

const M = 96, FIELD = `
vec3 field(vec3 p){vec3 e=vec3(0.);for(int i=0;i<${M};i++){vec3 r=dip[i].xyz;float w=dip[i].w;if(w==0.)continue;
 vec3 a=r-p;float A=length(a),L=length(r),ar=dot(a,r),F=A*(L*A+L*L-dot(p,r));
 float g=(A*A/L+ar/A+2.*A+2.*L)*dot(r,axis)-(A+2.*L+ar/A)*dot(p,axis);
 e-=w*(F*cross(p,axis)-g*cross(p,r))/(F*F);}return e;}`;
const prog = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return {p, u}; };
// the glass brain: "far" draws the inside of the far wall, otherwise the near surface
const P1 = prog(`layout(location=0)in vec3 P;layout(location=2)in float O;layout(location=3)in vec4 F;layout(location=4)in vec3 S;uniform mat4 vp;uniform float peak;invariant gl_Position;out vec3 n;out float o;out float t;
void main(){gl_Position=vp*vec4(P,1.);n=S;o=O;t=length(F.xyz)/peak;}`,
`in vec3 n;in float o;in float t;uniform vec3 eye,lamp,right,up;uniform bool far;out vec4 c;const vec3 INK=vec3(.1098);
void main(){vec3 N=normalize(n);float x=clamp(t,0.,1.),cav=smoothstep(.10,.85,o);
 if(far){
  float g=abs(dot(N,eye)),e=pow(1.-g,1.8)*smoothstep(.0,.35,g),d=max(dot(-N,lamp),0.);vec3 k=vec3(.105)+vec3(.60,.62,.66)*e*.85*mix(.5,1.,cav)+vec3(.10)*d*cav;
  c=vec4(mix(INK,mix(k,vec3(.20,.03,.04)+vec3(.8,.12,.15)*e*.6,smoothstep(.22,.62,x)),smoothstep(0.,.2,g)),1.);return;}
 float f=max(dot(N,eye),0.),rim=1.-f,l=max(dot(N,lamp),0.);
  float in_=smoothstep(.02,.36,f),e=pow(rim,2.3)*in_*1.75,e2=0.,q=smoothstep(.22,.62,x),s=pow(max(dot(N,normalize(lamp+eye)),0.),70.),s2=pow(max(dot(N,normalize(up*.9-right*.8+eye*.55)),0.),24.);
  vec3 k=(vec3(.128)+vec3(.105,.108,.115)*l)*mix(.60,1.,cav)+vec3(.90,.92,.96)*(e*1.10+e2*.60)*mix(.60,1.,cav)+vec3(1.)*(s*.60+s2*.22)*cav;
  k=mix(k,vec3(.15,.025,.032)+vec3(.05,.006,.008)*l+vec3(.95,.16,.19)*(e*.42+e2*.4)*mix(.5,1.,cav)+vec3(1.,.8,.8)*(s*.22+s2*.05)*cav,q);k=mix(INK*1.25,k,smoothstep(-.02,.20,f));c=vec4(k,mix(mix(.50,.90,smoothstep(.15,.75,rim)),.82,q*.7));}`);
const P2 = prog(`layout(location=0)in vec3 P;layout(location=1)in vec3 Q;layout(location=2)in vec2 S;uniform mat4 vp;out vec3 n;out vec2 s;void main(){n=Q;s=S;gl_Position=vp*vec4(P,1.);}`,
`in vec3 n;in vec2 s;uniform vec3 eye,lamp;out vec4 c;void main(){vec3 N=normalize(n);float l=dot(N,lamp)*.5+.5,h=max(dot(N,normalize(lamp+eye)),0.),r=pow(1.-max(dot(N,eye),0.),3.);
 vec3 k=s.x>1.5?mix(vec3(.35,.02,.03),vec3(1.,.20,.22),l*1.05)+pow(h,40.)*.3:mix(vec3(.30),vec3(.90),l*1.05)*s.x+pow(h,s.x<.5?24.:50.)*mix(.16,.4,s.x)+r*.10*(1.-s.x);c=vec4(mix(vec3(.1098),k,s.y),1.);}`);

const buf = (loc, d, n, t = gl.FLOAT, nz = false) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, t, nz, 0, 0); return b; };
const ib = d => { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW); };
// the field is solved once per coil move, on the graphics card, and kept as a value on every vertex; turning the brain costs nothing extra
let fresh = false;
const SOLVE = (() => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, `layout(location=0)in vec3 P;uniform vec4 dip[${M}];uniform vec3 axis;out vec4 E;${FIELD}
// stream function of the induced field: E = p x grad(psi), so the field lines on each sphere are its contours, and they crowd where the field is strong
float stream(vec3 p){float q=dot(p,p),s=0.;for(int i=0;i<${M};i++){vec3 r=dip[i].xyz;float w=dip[i].w;if(w==0.)continue;vec3 a=r-p;float A=length(a),L=length(r),B=A+L;s-=w*2.*dot(axis,a/A+r/L)/(B*B-q);}return s;}
void main(){E=vec4(field(P),stream(P));}`], [gl.FRAGMENT_SHADER, 'out vec4 c;void main(){c=vec4(0.);}']].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); gl.attachShader(p, o); }); gl.transformFeedbackVaryings(p, ['E'], gl.SEPARATE_ATTRIBS); gl.linkProgram(p); return {p, dip: gl.getUniformLocation(p, 'dip'), axis: gl.getUniformLocation(p, 'axis')}; })();
const store = (P, n) => { const e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, e); gl.bufferData(gl.ARRAY_BUFFER, n * 16, gl.DYNAMIC_COPY); const va = gl.createVertexArray(); gl.bindVertexArray(va); buf(0, P, 3); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return {e, va, n}; };
const onBrain = store(pos, NV), tf = gl.createTransformFeedback(); let onShell = null;
function solve() { if (fresh) return; fresh = true; gl.useProgram(SOLVE.p); gl.uniform4fv(SOLVE.dip, dips); gl.uniform3fv(SOLVE.axis, axis); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf);
  for (const {e, va, n} of [onBrain, onShell]) { gl.bindVertexArray(va); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, e); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback(); }
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(null); }
// the glass gets a gently smoothed copy of the surface: small bumps go, the folds and the overall size stay (Taubin smoothing)
const smoothPos = (() => { let a = Float32Array.from(pos); for (let r = 0; r < 16; r++) { const b = new Float32Array(NV * 3), w = new Float32Array(NV); for (let i = 0; i < fine.length; i += 3) { const p = fine[i], q = fine[i + 1], s = fine[i + 2]; for (let k = 0; k < 3; k++) { const x = a[p * 3 + k], y = a[q * 3 + k], z = a[s * 3 + k]; b[p * 3 + k] += y + z; b[q * 3 + k] += x + z; b[s * 3 + k] += x + y; } w[p] += 2; w[q] += 2; w[s] += 2; } const m = r % 2 ? -.53 : .5; for (let i = 0; i < NV; i++) for (let k = 0; k < 3; k++) b[i * 3 + k] = a[i * 3 + k] + m * (b[i * 3 + k] / w[i] - a[i * 3 + k]); a = b; } return a; })();
// softened normals, so the glass shows the big folds and not every wrinkle
const calmN = (() => { let a = nor; for (let r = 0; r < 7; r++) { const b = new Float32Array(NV * 3); for (let i = 0; i < fine.length; i += 3) { const p = fine[i] * 3, q = fine[i + 1] * 3, s = fine[i + 2] * 3; for (let k = 0; k < 3; k++) { const m = a[p + k] + a[q + k] + a[s + k]; b[p + k] += m; b[q + k] += m; b[s + k] += m; } } for (let i = 0; i < NV * 3; i += 3) { const l = Math.hypot(b[i], b[i + 1], b[i + 2]) || 1; b[i] /= l; b[i + 1] /= l; b[i + 2] /= l; } a = b; } return a; })();
const attach = (div, e = onBrain.e) => { gl.bindBuffer(gl.ARRAY_BUFFER, e); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(3, div); if (!div && e === onBrain.e) buf(4, calmN, 3); };
const va1 = gl.createVertexArray(); gl.bindVertexArray(va1); buf(0, smoothPos, 3); buf(2, ao, 1, gl.UNSIGNED_BYTE, true); attach(0); ib(fine);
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
const SC = C.scalp, targets = { dlpfc: C.targets.dlpfc, motor: C.targets.motor, sma: C.targets.sma };
const dirOf = p => V.norm(V.add(p, ctr, -1));
let dir = calm ? dirOf(targets.dlpfc) : V.norm([-.1, -.35, 1]), goal = dirOf(targets.dlpfc), twist = 0, twGoal = 0;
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
function placeCoil() {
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
  gl.bindVertexArray(va2);
  for (const [b, d, k] of [[bp, cp, 3], [bn, cn, 3], [bs, cs, 2]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, nvert * k)); }
  if (tris) { topo = kind; ntri = tris.length; gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tris), gl.STATIC_DRAW); }
  gl.bindVertexArray(null);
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
  if (matchMedia('(max-aspect-ratio:115/100)').matches) { put(left, null, Math.min(w - left * 2, 620)); const y = top - th() - Math.max(18, h * .034); put(left, y, Math.min(w - left * 2, 620)); room = [left, bar + 4, w - left, y - 12]; }
  else { const x = left + t.width + Math.max(28, w * .025), x1 = w - left, wd = Math.min(x1 - x, 620), mid = (x + x1) / 2; put(mid - wd / 2, null, wd); const y = h - th() - Math.max(12, h * .045); put(mid - wd / 2, y, wd); const spare = Math.max(0, x1 - x - (y - bar - 18) * 200 / 176); room = [x, bar + 4, x1 - spare * .5, y - 14]; const c = (room[0] + room[2]) / 2; put(Math.max(x, c - wd / 2), y, wd); }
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
const overCoil = e => { if (overGrip(e)) return true; const r = cv.getBoundingClientRect(), s = screen(frame.o), t = screen(V.add(frame.o, frame.u, kind === 'c' ? R : R * 2)), s2 = screen(V.add(frame.o, cam.right, R)); const reach = Math.max(44, Math.hypot(t[0] - s[0], t[1] - s[1]) * .9, Math.hypot(s2[0] - s[0], s2[1] - s[1])); return Math.hypot(e.clientX - r.left - s[0], e.clientY - r.top - s[1]) < reach; };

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
  const brain = far => { use(P1); gl.uniform1i(P1.u.far, far); gl.uniform3fv(P1.u.right, cam.right); gl.uniform3fv(P1.u.up, cam.up); gl.bindVertexArray(va1); gl.drawElements(gl.TRIANGLES, fine.length, gl.UNSIGNED_INT, 0); };
  // two passes each: the first finds which surface is outermost at every pixel, the second colors only that one
  const layer = (far, cmp) => { gl.depthFunc(cmp); gl.colorMask(false, false, false, false); brain(far); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL); if (!far) gl.enable(gl.BLEND); brain(far); gl.depthFunc(gl.LESS); };
  solve(); gl.disable(gl.BLEND); gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearDepth(0); gl.clear(gl.DEPTH_BUFFER_BIT); layer(true, gl.GREATER); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
  use(P2); gl.bindVertexArray(va2); gl.drawElements(gl.TRIANGLES, ntri, gl.UNSIGNED_SHORT, 0);
  layer(false, gl.LESS);
  gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use(SHELL); gl.uniform1f(SHELL.u.dpr, dpr); gl.uniform1f(SHELL.u.gap, 2.6); gl.bindVertexArray(shell.va); gl.drawElements(gl.TRIANGLES, shell.n, gl.UNSIGNED_INT, 0);
  gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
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

/* pointer: grab the coil to move it, grab the brain to turn it */
// the coil keeps its on-screen offset from the pointer, so it can be held anywhere, handle included
let drag = null, lastP = null, grab = [0, 0, 0], hold = [0, 0]; const held = e => hitHead({clientX: e.clientX + hold[0], clientY: e.clientY + hold[1]}).p;
cv.addEventListener('touchstart', e => { if (overCoil(e.touches[0])) e.preventDefault(); }, {passive: false});
cv.addEventListener('pointerdown', e => { if (e.button) return; drag = overCoil(e) ? 'coil' : 'turn'; lastP = [e.clientX, e.clientY]; if (drag === 'coil') { const r = cv.getBoundingClientRect(), o = screen(frame.o); hold = [o[0] + r.left - e.clientX, o[1] + r.top - e.clientY]; grab = V.add(frame.o, held(e), -1); } cv.setPointerCapture(e.pointerId); cv.classList.add('on'); wake(); });
cv.addEventListener('pointermove', e => {
  if (!drag) { if (cam && e.pointerType === 'mouse') cv.style.cursor = overCoil(e) ? 'move' : 'grab'; return; }
  if (drag === 'coil') goal = clampDir(V.add(held(e), grab, 1)); else { yawG += (e.clientX - lastP[0]) * .008; pitchG = Math.max(-.2, Math.min(1.45, pitchG + (e.clientY - lastP[1]) * .006)); lastP = [e.clientX, e.clientY]; }
  wake();
});
const drop = () => { drag = null; cv.classList.remove('on'); }; cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
cv.addEventListener('keydown', e => { const s = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key]; if (!s) return; e.preventDefault(); goal = clampDir(V.add(V.add(goal, cam.right, s[0] * .09), cam.up, s[1] * .09)); wake(); });
spots.forEach(b => b.onclick = () => { const t = b.dataset.t; goal = dirOf(targets[t]); yawG = {dlpfc: 2.05, motor: 1.75, sma: 2.3}[t]; while (yawG - yaw > Math.PI) yawG -= 2 * Math.PI; while (yawG - yaw < -Math.PI) yawG += 2 * Math.PI; pitchG = {dlpfc: .42, motor: .6, sma: .85}[t]; cv.focus({preventScroll: true}); wake(); });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(cv);
const refit = () => { room = null; wake(); }; new ResizeObserver(refit).observe(cv); new ResizeObserver(refit).observe(words); document.fonts && document.fonts.ready.then(refit);
cv.addEventListener('webglcontextlost', () => { $('.fallback').hidden = false; });
window.__coil = {get g() { const r = cv.getBoundingClientRect(); return grip.map(([c]) => { const p = screen(c); return [p[0] + r.left, p[1] + r.top]; }); }, get s() { return {dir, goal, peak, R, yaw, pitch, o: screen(frame.o)}; }};
wake();
})();
