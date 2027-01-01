'use strict';
/* محرك المحاكاة: لا يعرف شيئاً عن الواجهة. الوقت بالسوايع: كل فعل ساعة ولا ساعتين، والنهار فيه ماكلة ونعاس، والحسابات الكبار كل 30 نهار. */
const G = (() => {
  let S = null;
  const R = () => Math.random();
  const rnd = (a, b) => a + (b - a) * R();
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = a => a[Math.floor(R() * a.length)];
  const chance = p => R() < p;
  const cl = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const sum = (a, f) => a.reduce((x, y) => x + f(y), 0);
  const m = x => Math.round(x * S.w.cpi);
  const nice = x => { x = Math.round(x); const p = x < 1000 ? 10 : x < 1e5 ? 100 : 1000; return Math.round(x / p) * p; };
  const fmt = x => Math.round(x).toLocaleString('en-US');
  const short = x => { const a = Math.abs(x); return a >= 1e9 ? (x / 1e9).toFixed(2) + ' مليار' : a >= 1e6 ? (x / 1e6).toFixed(2) + ' مليون' : fmt(x); };
  const cur = x => short(x) + ' ' + S.w.cur;
  /* الجمع: شهر، شهرين، 5 شهور، 14 شهر */
  const many = (n, one, two, pl) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? n + ' ' + pl : n + ' ' + one;
  const mon = n => many(n, 'شهر', 'شهرين', 'شهور'), dy = n => many(n, 'نهار', 'يوماين', 'أيام').replace('نهار', n > 10 ? 'يوم' : 'نهار');
  /* المدة: 20 دقيقة، نص ساعة، ساعة ونص، جوج سوايع، 3 سوايع */
  const hr = n => { n = Math.round(n); const h = Math.floor(n / 60), k = n % 60; if (!h) return k === 30 ? 'نص ساعة' : k === 15 ? 'ربع ساعة' : k + (k > 2 && k < 11 ? ' دقايق' : ' دقيقة'); return (h === 1 ? 'ساعة' : h === 2 ? 'جوج سوايع' : h < 11 ? h + ' سوايع' : h + ' ساعة') + (k === 30 ? ' ونص' : k === 15 ? ' وربع' : k ? ' و' + k + ' دقيقة' : ''); };
  const hm = n => String(Math.floor(n / 60) % 24).padStart(2, '0') + ':' + String(Math.round(n) % 60).padStart(2, '0');
  const isPres = () => !!(S.p.pol && S.p.pol.office === 'pres');
  const jailed = () => S.p.jail > 0;
  const stat = k => k in S.p.sk ? S.p.sk[k] : (S.p[k] || 0);
  const age = () => Math.floor(S.p.age / 12);
  const nation = id => S.w.nations.find(n => n.id === id);
  const person = id => S.p.people.find(x => x.id === id);
  const spouse = () => S.p.people.find(x => x.kind === 'spouse' && x.alive);

  /* ---------- آثار ---------- */
  function fx(o) {
    const p = S.p;
    for (const k in o) {
      const v = o[k];
      if (k === 'cash') p.cash += Math.round(v);
      else if (k === 'hb') p.hb = cl(p.hb + (v > 0 ? v * cl(1.1 - p.hb / 90, .14, 1) : v));
      else if (k in p.sk) p.sk[k] = cl(p.sk[k] + v);
      else p[k] = cl(p[k] + v);
    }
  }
  function gov(o) {
    const w = S.w;
    for (const k in o) {
      const v = o[k];
      if (k === 'ap') w.approval = cl(w.approval + (v > 0 && w.approval > 58 ? v * (100 - w.approval) / 46 : v));
      else if (k === 'tr') w.treasury += v;
      else if (k === 'growth') w.shock += v;
      else if (k === 'infl') w.inflShock += v;
      else if (k === 'inflNow') w.infl += v;
      else if (k === 'relAll') w.nations.forEach(n => n.rel = cl(n.rel + v));
      else if (k === 'rel') { const n = nation(v[0]); if (n) n.rel = cl(n.rel + v[1]); }
      else if (k in w.idx) w.idx[k] = cl(w.idx[k] + v);
    }
  }
  function log(x, tone = '') { S.log.unshift({ t: S.t, x, tone }); if (S.log.length > 90) S.log.length = 90; }
  function news(x) { S.news.unshift({ t: S.t, x }); if (S.news.length > 40) S.news.length = 40; }
  function meet(kind, rel, o = {}) {
    const sex = o.sex || pick(['m', 'f']);
    /* اللقب يأتي من الأب: الأبناء والإخوة والوالد يحملون لقب العائلة */
    const dad = kind === 'kid' && S.p.sex === 'f' && S.p.people.find(x => (x.kind === 'spouse' || x.kind === 'partner') && x.alive); const fam = dad ? dad.name.split(' ').slice(1).join(' ') || dad.name : kind === 'kid' || kind === 'sibling' || (kind === 'parent' && sex === 'm') ? S.p.fam : pick(D.names.l);
    const n = { id: ++S.uid, kind, sex, name: o.name || pick(D.names[sex]) + (o.fam ? '' : ' ' + fam), fam, rel, age: o.age || S.p.age + ri(-60, 60), alive: true };
    S.p.people.push(n); return n;
  }

  /* ---------- بداية جديدة ---------- */
  function world(o) {
    const nations = D.nations.map(n => ({ ...n, trade: false, ally: false, sanc: false }));
    const px = {}; for (const k in D.assets) px[k] = { p: D.assets[k].p, h: [] };
    const w = {
      home: o.country || 'جمهورية النخيل', cur: o.cur || 'درهم', y: 2027, mo: 0,
      growth: rnd(1.8, 3.4), infl: rnd(2.2, 4), rate: 5, unemp: rnd(7, 10), cpi: 1, house: 1, shock: 0, inflShock: 0,
      gdp: 120, treasury: 14, debt: 45, approval: ri(42, 56), oil: 80,
      tax: { income: 15, corp: 20, vat: 10 }, budget: { health: .35, edu: .35, sec: .3, mil: .35, infra: .3, welfare: .35 },
      idx: { health: 55, edu: 52, sec: 54, mil: 50, infra: 50, corr: 45, free: 55, loyal: 65 },
      laws: {}, nations, px, pres: pick(D.names.m) + ' ' + pick(D.names.l), nextEl: ri(14, 40), war: null, h: { growth: [], infl: [], ap: [] }, last: { rev: 0, exp: 0 }
    };
    for (let i = 0; i < 24; i++) { stepAssets(w); w.h.growth.push(+(w.growth + rnd(-.8, .8)).toFixed(2)); w.h.infl.push(+(w.infl + rnd(-.6, .6)).toFixed(2)); w.h.ap.push(Math.round(cl(w.approval + rnd(-6, 6)))); }
    return w;
  }
  function start(o) {
    const role = D.roles[o.role]; const sex = o.sex || 'm';
    S = { v: 1, t: 0, uid: 0, gen: 1, role: o.role, start: o.role, d: 0, day: 1, due: 0, use: {}, cd: {}, sys: [], dl: {}, pay: 0, eat: 0, gs: 0, gig: 0, off: 0, log: [], news: [], queue: [], op: null, last: null, ledger: [], hist: [], over: null, ach: {}, seen: {}, min: 480 + ri(0, 50), pl: 'home' };
    S.w = world(o);
    const nm = (o.name || '').trim().replace(/\s+/g, ' '), ln = nm.split(' ').slice(1).join(' ') || pick(D.names.l);
    S.p = {
      name: nm || pick(D.names[sex]) + ' ' + ln, fam: ln, sex, age: Math.round(cl(+o.age || role.age, 18, 80)) * 12 + ri(0, 11), alive: true, en: 92, wk: 0, gd: {}, sold: 0, hb: 0, kit: [],
      health: ri(74, 92), happy: ri(52, 68), stress: ri(15, 30), food: 80, smart: ri(38, 60), charm: ri(35, 60), fit: ri(40, 62), rep: 45, heat: 0, fame: 0, karma: 60,
      sk: { biz: ri(5, 18), tech: ri(8, 22), stealth: ri(5, 15), combat: ri(8, 20), pol: ri(3, 12), lang: ri(8, 20) },
      cash: 2500, save: 0, debt: 0, edu: { lv: 0, mj: null, now: null }, job: null, home: { t: 0, own: null }, props: [], cars: [], life: 1,
      hold: {}, cos: [], crew: 0, turf: 0, ag: null, pol: null, fol: 0, jail: 0, record: [], people: [], flags: {}, cnt: {}, done: {}, look: Math.floor(R() * 1000)
    };
    const p = S.p;
    /* العمر المختار كيأثر: الوالدين اللي فاتو التسعين ما كيبقاوش، والصحة واللياقة كينقصو مع الكبر */
    const ma = p.age + ri(22, 32) * 12, pa = p.age + ri(25, 38) * 12; if (ma < 1080) meet('parent', ri(60, 85), { sex: 'f', age: ma }); if (pa < 1080) meet('parent', ri(50, 80), { sex: 'm', age: pa, fam: 0 });
    const old = Math.max(0, p.age / 12 - 45); p.health = cl(p.health - old * .7, 40); p.fit = cl(p.fit - old * .7, 18);
    if (chance(.75)) meet('sibling', ri(45, 80), { age: Math.max(60, p.age + ri(-90, 90)) });
    meet('friend', ri(50, 72));
    const setup = {
      citizen() { p.edu.lv = 1; p.cash = 2600; p.job = { c: 'office', lv: 0, perf: 52, mo: 0 }; },
      business() { p.edu.lv = 2; p.edu.mj = 'biz'; p.cash = 95000; p.debt = 60000; p.sk.biz = 48; p.charm = Math.max(p.charm, 55); p.home.t = 2; p.cars = [2]; p.rep = 52; p.life = 1; p.cos.push(newCo('ecom', 'النخلة للتجارة')); p.cos[0].n = 4; p.cos[0].q = 64; p.cos[0].b = 52; company(p.cos[0]); },
      thief() { p.cash = 850; p.sk.stealth = 46; p.sk.combat = 32; p.fit = 66; p.heat = 12; p.rep = 25; p.karma = 32; p.crew = 1; const f = meet('friend', 62); f.name += ' (شريك)'; },
      spy() { p.edu.lv = 2; p.edu.mj = 'pol'; p.cash = 14000; p.sk.stealth = 48; p.sk.lang = 52; p.sk.combat = 45; p.sk.tech = 38; p.smart = Math.max(p.smart, 64); p.charm = Math.max(p.charm, 56); p.home.t = 1; p.ag = { rank: 1, cover: 82, trust: 20, done: 0, dbl: null, leak: 0 }; p.job = { c: 'media', lv: 0, perf: 55, mo: 4, cover: true }; },
      president() { p.edu.lv = 3; p.edu.mj = 'pol'; p.cash = 320000; p.sk.pol = 66; p.charm = Math.max(p.charm, 66); p.smart = Math.max(p.smart, 62); p.rep = 62; p.fame = 88; p.home.t = 4; p.cars = [2]; p.life = 2; p.pol = { party: ri(0, 3), sup: 55, funds: 200000, office: 'pres', left: 48, terms: 1, run: null }; S.w.approval = 54; S.w.nextEl = 48; if (p.age > 25 * 12) { const s = meet('spouse', 72, { sex: sex === 'm' ? 'f' : 'm', age: p.age - 30 }); s.mo = Math.min(200, p.age - 290); } if (p.age > 36 * 12) meet('kid', 70, { age: 14 * 12 }); },
      police() { p.edu.lv = 1; p.cash = 6000; p.sk.combat = 44; p.sk.stealth = 30; p.fit = 68; p.smart = Math.max(p.smart, 56); p.rep = 58; p.home.t = 1; p.job = { c: 'police', lv: 1, perf: 55, mo: 0 }; },
      creator() { p.cash = 1800; p.charm = Math.max(p.charm, 64); p.sk.tech = 34; p.fol = 640; p.job = { c: 'creator', lv: 0, perf: 50, mo: 0 }; },
      dealer() { p.cash = 700; p.sk.stealth = 30; p.sk.combat = 26; p.sk.biz = 20; p.heat = 6; p.rep = 30; p.karma = 38; p.hb = 8; p.gd = { hash: 6 }; const f = meet('friend', 60); f.name += ' (ولد الحومة)'; },
      random() {
        const luck = R(); p.cash = nice(luck < .55 ? rnd(100, 1500) : luck < .9 ? rnd(3000, 15000) : rnd(80000, 600000)); p.smart = ri(20, 90); p.charm = ri(20, 90); p.fit = ri(25, 85); p.karma = ri(30, 85);
        log(luck < .55 ? 'عائلة على قد الحال، والطريق طويلة.' : luck < .9 ? 'عائلة مستورة، وبداية مزيانة.' : 'تزاديتي ف الخير، والناس كيتسناو منك بزاف.');
      }
    };
    setup[o.role]();
    S.hist.push(worth());
    log(role.d);
    news('سونداج: ' + Math.round(S.w.approval) + '% راضيين على ' + (isPres() ? 'الرئاسة الجديدة' : 'الرئيس ' + S.w.pres));
    newMonth();
    return S;
  }
  function newCo(t, name) { return { id: ++S.uid, t, name, n: 1, q: 50, b: 28, price: 1, wage: 1, mgr: false, own: 1, pr: 0, h: [], mo: 0, evade: false }; }

  /* ---------- الثروة ---------- */
  const propVal = x => Math.round(D.homes[x.t].price * S.w.house);
  const coVal = c => { const b = D.biz[c.t]; const avg = c.h.length ? sum(c.h.slice(-6), x => x) / Math.min(6, c.h.length) : 0; return Math.max(b.setup * c.n * .45 * S.w.cpi, avg * 28 + b.setup * c.n * .2 * S.w.cpi); };
  const holdVal = () => sum(Object.keys(S.p.hold), k => S.p.hold[k].q * S.w.px[k].p);
  function worth() { const p = S.p; return Math.round(p.cash + p.save - p.debt + holdVal() + sum(p.props, propVal) + sum(p.cars, i => D.cars[i].price * .6) + sum(p.cos, c => coVal(c) * c.own)); }

  /* ---------- الوقت ---------- */
  function commits() {
    const p = S.p, a = [];
    if (p.jail > 0) return [['روتين الحبس', 18]];
    if (p.job) a.push([jobTitle(), p.job.c === 'creator' ? 9 : p.job.cover ? 9 : p.job.lv > 2 ? 16 : 15]);
    if (p.ag) a.push(['خدمة المخابرات', p.ag.rank > 3 ? 8 : 5]);
    if (p.edu.now) a.push(['القراية', 8]);
    if (p.pol && p.pol.office) a.push([offTitle(p.pol.office), D.offices[p.pol.office].days]);
    const own = p.cos.filter(c => !c.mgr).length; if (own) a.push(['تسيير ' + (own > 1 ? own + ' شركات' : 'الشركة'), Math.min(16, own * 5)]);
    const babies = p.people.filter(x => x.kind === 'kid' && x.alive && x.age < 72).length; if (babies) a.push(['تربية الولاد', Math.min(6, babies * 2)]);
    return a;
  }
  function newMonth() {
    S.load = sum(commits(), x => x[1]);
  }
  const jobTitle = () => { const j = S.p.job; return j ? D.careers[j.c].lv[j.lv][0] : 'بلا خدمة'; };
  const offTitle = o => D.offices[o][S.p.sex === 'f' ? 'f' : 'n'];
  function title() {
    const p = S.p; if (!p.alive) return 'الرحلة سالات';
    if (p.jail > 0) return 'ف الحبس';
    if (p.pol && p.pol.office) return offTitle(p.pol.office);
    if (p.ag) return S.role === 'spy' || !p.job ? D.ranks[p.ag.rank][0] + (p.job ? ' · ' + jobTitle() : '') : jobTitle();
    const inc = sum(p.cos, c => c.pr || 0);
    if (p.cos.length && (!p.job || inc > salary())) return worth() > 1e9 ? 'وحش البزنس' : (p.sex === 'f' ? 'مولات ' : 'مول ') + (p.cos.length > 1 ? 'الشركات' : 'المشروع');
    if (p.job) return jobTitle();
    if (p.turf >= 3) return D.gangOf(p).n;
    if ((p.cnt.crime || 0) > 2 || p.sold > 10 || ['thief', 'dealer'].includes(S.role)) return D.gangOf(p).n;
    if (p.edu.now) return 'طالب';
    return p.age >= 65 * 12 ? 'متقاعد' : 'بلا خدمة';
  }
  function salary() {
    const j = S.p.job; if (!j) return 0;
    if (j.c === 'creator') return Math.round((S.p.fol * .011 + Math.pow(S.p.fol, .62) * .8) * S.w.cpi);
    return Math.round(D.careers[j.c].lv[j.lv][1] * S.w.cpi * (1 + Math.min(.6, j.raise || 0)));
  }
  const limit = () => { const p = S.p; const inc = salary() + (p.pol && p.pol.office ? D.offices[p.pol.office].pay : 0) + (p.ag ? D.ranks[p.ag.rank][1] : 0) + sum(p.cos, c => Math.max(0, c.pr)) * .7; return Math.max(0, Math.round((inc * 16 + (sum(p.props, propVal) + sum(p.cos, coVal)) * .45) * (p.flags.bank ? .3 : 1) * (p.record.length ? .7 : 1) - p.debt)); };

  /* ---------- الأسواق ---------- */
  function stepAssets(w) {
    for (const k in D.assets) {
      const a = D.assets[k], x = w.px[k]; const mk = ((w.growth || 2.5) - 2.5) / 100 * a.b * .8;
      let r = .004 + mk + (R() + R() + R() - 1.5) * a.v * 1.15 + (Math.log(a.p) - Math.log(x.p)) * .006;
      if (k === 'NAFT') r += ((w.oil || 80) - 80) / 1500; if (k === 'GOLD') r += ((w.infl || 3) - 3) / 300;
      x.p = Math.max(.4, +(x.p * (1 + r)).toFixed(2)); x.h.push(x.p); if (x.h.length > 48) x.h.shift();
    }
  }
  function trade(k, amt) {
    const p = S.p, x = S.w.px[k]; const h = p.hold[k] || { q: 0, c: 0 };
    if (amt > 0) { amt = Math.min(amt, p.cash); if (amt < 1) return; h.q += amt / x.p; h.c += amt; p.cash -= Math.round(amt); p.hold[k] = h; }
    else { const v = h.q * x.p; const f = Math.min(1, -amt / v); if (!v) return; p.cash += Math.round(v * f * .995); h.c *= 1 - f; h.q *= 1 - f; if (h.q * x.p < 1) delete p.hold[k]; else p.hold[k] = h; }
  }

  /* ---------- الأحداث والعمليات ---------- */
  function push(e) { S.queue.push(e); }
  function ask(id, ctx) { push({ id, ctx: ctx || null }); }
  function ev(q) { return D.ev[q.id]; }
  /* يُسقط الأحداث التي اختفى صاحبها: شركة بيعت أو شخص رحل */
  function purge() {
    S.queue = S.queue.filter(q => {
      const e = D.ev[q.id]; if (!e) return q.id === '_note';
      if ((e.pres && !isPres()) || (e.jail && !jailed()) || (e.ag && !S.p.ag) || (e.if && !e.if(S.p, S.w))) return false;
      return !(q.ctx && q.ctx.id) || S.p.cos.some(c => c.id === q.ctx.id) || S.p.people.some(x => x.id === q.ctx.id);
    });
  }
  function view() { purge(); const q = S.queue[0]; if (!q) return null; if (q.id === '_note') return { t: q.t, x: q.x, tone: q.tone, c: [['كمل']] }; const e = ev(q); const c = typeof e.c === 'function' ? e.c(q.ctx) : e.c; return { t: typeof e.t === 'function' ? e.t(q.ctx) : e.t, x: typeof e.x === 'function' ? e.x(q.ctx) : e.x, c: c.map((z, i) => [z[0], i, z[2] ? z[2]() : true]) }; }
  function note(t, x, tone) { push({ id: '_note', t, x, tone }); }
  function choose(i) {
    const q = S.queue.shift(); if (!q) return null; if (q.id === '_note') { after(); settle(); return null; }
    const e = ev(q); const c = (typeof e.c === 'function' ? e.c(q.ctx) : e.c)[i]; const b = snap();
    const txt = c[1](q.ctx) || ''; const d = diff(b); S.last = { t: typeof e.t === 'function' ? e.t(q.ctx) : e.t, x: txt, d }; if (txt) log(txt); after(); const l = S.last; settle(); return l;
  }
  function opOdds(c) {
    const o = D.ops[S.op.id]; let v = .56 + (stat(c[1]) - c[2]) / 85;
    if (o.k === 'heist') v += Math.min(.14, S.p.crew * .025) - (S.w.idx.sec - 54) / 300 + (S.p.flags.gear ? .07 : 0);
    if (o.k === 'spy') v += (S.p.ag.cover - 70) / 400; if (o.k === 'coup') v += (50 - S.w.idx.loyal) / 150;
    v -= S.op.expo / 500 + Math.max(0, S.p.stress - 60) / 300; return cl(v, .06, .95);
  }
  function opStart(id) { const o = D.ops[id]; S.op = { id, st: 0, expo: 0, win: 0, loot: 1, msg: null, end: null }; }
  function opChoose(i, bonus = 0) {
    const op = S.op, o = D.ops[op.id], c = o.st[op.st].c[i], ex = c[3] || {}; const pr = cl(opOdds(c) + bonus, .03, .98); const ok = chance(pr);
    if (ex.pay) S.p.cash -= m(ex.pay);
    if (ok) { op.win++; op.loot += ex.loot || .05; op.expo += ri(0, 6); if (c[1] in S.p.sk) fx({ [c[1]]: 1.4 }); } else { op.expo += ri(26, 44); op.loot -= .18; fx({ stress: 5 }); }
    op.msg = { ok, x: ok ? o.st[op.st].ok : o.st[op.st].no }; op.st++; tick(ri(4, 9) * 5, 'crime');
    if (op.st >= o.st.length || op.expo >= 100) opEnd(ok);
    return op.msg;
  }
  function opEnd(lastOk) {
    const op = S.op, o = D.ops[op.id], p = S.p, n = o.st.length; const caught = op.expo >= 78 || (!lastOk && op.expo >= 45 && chance(.5)); const good = !caught && lastOk && op.win >= n / 2; const b = snap();
    const pay = Math.round(rnd(o.pay[0], o.pay[1]) * S.w.cpi * Math.max(.3, op.loot)); let x;
    if (o.k === 'heist') {
      if (good) { const cut = Math.min(.6, p.crew * .09); const net = nice(pay * (1 - cut)); fx({ cash: net, heat: o.heat * .7, happy: 10, stress: 6, karma: -8, stealth: 3 }); p.done[op.id] = 1; cnt('crime'); x = 'العملية نجحات. من بعد حق الجماعة بقا ليك ' + cur(net) + '.'; news('سرقة هزات المدينة: ' + o.n + '، وحتى أثر ما كاين'); }
      else if (caught) { fx({ heat: o.heat, stress: 15 }); x = 'العملية سالات بالضو الزرق ديال البوليس.'; arrest(o.jail, 'سرقة ' + o.n, .9); }
      else { fx({ heat: o.heat * .6, stress: 10, happy: -6 }); x = 'خرجتي بيدين خاويين، المهم خرجتي.'; }
    } else if (o.k === 'spy') {
      const a = p.ag;
      if (good) { a.done++; a.trust += o.trust * (op.win === n ? 1.2 : .9); fx({ cash: pay, stress: 6, happy: 6 }); a.cover = cl(a.cover - op.expo * .2); x = 'المهمة دازت. المكافأة ' + cur(pay) + ' ف حساب بلا سمية.'; if (o.nat) gov({ rel: [o.nat, o.rel || -2] }); p.done[op.id] = 1; }
      else if (caught) { a.cover = cl(a.cover - 45); a.trust -= 6; x = 'تفضحتي ف بلاد الناس.'; ask('spy_caught', { nat: o.nat || 'sahl' }); }
      else { a.cover = cl(a.cover - op.expo * .3); a.trust -= 3; fx({ stress: 8 }); x = 'تراجعتي قبل ما تتفضح. المهمة ما كملاتش.'; }
      while (a.rank < 5 && a.trust >= 30 + a.rank * 22) { a.trust -= 30 + a.rank * 22; a.rank++; note('ترقية ف المخابرات', 'الرتبة الجديدة: ' + D.ranks[a.rank][0] + '. لا حفلة، لا تصاور، غير سلام باليد.', 'good'); }
    } else if (o.k === 'case') {
      if (good) { cnt('cases'); fx({ rep: 7, fame: 3, happy: 7, cash: pay }); if (p.job) p.job.perf = cl(p.job.perf + 22); S.w.idx.sec = cl(S.w.idx.sec + .6); x = 'القضية تسدات. المكافأة ' + cur(pay) + ' وتصويرتك ف الجورنال.'; news('البوليس حل قضية ' + o.n); }
      else { fx({ rep: -3, stress: 9, happy: -4 }); if (p.job) p.job.perf = cl(p.job.perf - 8); x = 'القضية رجعات للرف. ما غاديش تتنسى بالساهل.'; if (caught) { fx({ health: -14 }); x += ' وتجرحتي ف الهجمة.'; } }
    } else if (o.k === 'escape') {
      if (good) { p.jail = 0; p.done.esc = 1; p.flags.fug = 24; fx({ heat: 55, happy: 18, stress: 14 }); x = 'الحرية بريحة الشتا. سميتك ولات ف كل لائحة ديال المطلوبين.'; news('محبوس هرب من الحبس المركزي'); newMonth(); }
      else { p.jail += ri(6, 14); fx({ health: -10, happy: -14 }); x = 'شدوك ف الهربة. شهور زايدة وزنزانة بوحدك.'; }
    } else {
      if (good) { takePower(true); x = 'القصر طاح. الكرسي ديالك، ومعاه كلشي اللي جاي.'; }
      else { x = 'الانقلاب فشل. محكمة عسكرية ف سوايع.'; p.job = null; arrest(o.jail, 'الخيانة الكبيرة', .2, true); }
    }
    op.end = { good, caught, x, d: diff(b) }; log(x, good ? 'good' : 'bad'); S.last = { t: o.n, x, d: op.end.d };
  }
  function opClose() { S.op = null; after(); settle(); }
  const cnt = k => { S.p.cnt[k] = (S.p.cnt[k] || 0) + 1; };

  /* ---------- القانون ---------- */
  function arrest(months, why, fair = 1, hard) { if (isPres()) { ask('scandal', { why }); return; } ask('trial', { months: Math.max(1, Math.round(months * rnd(.7, 1.25))), why, hard: !!hard }); }
  function sentence(mo, why) {
    const p = S.p; p.jail += mo; p.record.push({ t: S.t, x: why, mo }); if (p.job) p.job = null; if (p.ag) p.ag = null; if (p.pol) { if (p.pol.office) leaveOffice(); p.pol = null; } p.edu.now = null; fx({ rep: -18, happy: -20, heat: -60, hb: 3 }); p.kit = []; p.flags.fug = 0; p.gd = {}; news('حكمو عليك بالحبس ' + mon(mo) + ' ف قضية ' + why);
  }

  /* ---------- السياسة ---------- */
  function takePower(force) {
    const p = S.p; if (!p.pol) p.pol = { party: 2, sup: 40, funds: 0, office: null, left: 0, terms: 0, run: null };
    p.pol.office = 'pres'; p.pol.left = 48; p.pol.terms = (p.pol.terms || 0) + 1; p.pol.run = null; p.job = null; p.ag = null; S.w.nextEl = 48; p.fame = 95;
    if (force) { S.w.approval = 38; gov({ free: -20, relAll: -10, loyal: 14 }); news('العسكر كيعلن قيادة جديدة للبلاد'); } else { S.w.approval = cl(p.pol.sup, 48, 70); news(p.name + ' كيحلف اليمين'); }
    S.w.pres = p.name; p.home.old = p.home.t; p.home.t = 4; newMonth();
  }
  function leaveOffice() { const p = S.p; if (p.pol.office === 'pres') { S.w.pres = pick(D.names.m) + ' ' + pick(D.names.l); S.w.approval = ri(46, 58); S.w.nextEl = 48; if (!p.props.some(x => x.t === 4 && x.live)) { p.home = { t: p.home.old != null ? p.home.old : 3, own: null }; const o = p.props.find(x => x.live); if (o) p.home = { t: o.t, own: o.id }; } p.flags.exPres = true; } p.pol.office = null; p.pol.left = 0; }
  const runOdds = o => { const p = S.p, q = D.offices[o]; const v = (p.pol.sup - q.need) / 42 + .5 + (p.charm - 50) / 300 + (p.fame - 40) / 400 + Math.min(.12, p.pol.funds / (o === 'pres' ? 3e6 : 3e5) * .12) - p.record.length * .08; return cl(v, .03, .95); };

  /* ---------- مرور الشهر ---------- */
  function month() {
    if (!S.p.alive || S.queue.length || S.op) return; const p = S.p, w = S.w, L = []; const add = (k, v) => { v = Math.round(v); if (v) { L.push([k, v]); p.cash += v; } }, seen = (k, v) => { v = Math.round(v); if (v) L.push([k, v]); };
    const b = snap(); const it = 1 - w.tax.income / 100; const fam = family();
    S.t++; w.mo++; if (w.mo > 11) { w.mo = 0; w.y++; } p.age++;
    /* هادو تخلصو نهار بنهار، كنبينوهم غير ف الحساب */
    seen('الخلصة' + (p.job ? ': ' + jobTitle() : ''), S.pay); seen('البريكول', S.gig); seen('السلعة', S.gs); seen('الماكلة', -S.eat); S.pay = S.gig = S.gs = S.eat = 0;
    /* دخل */
    if (!jailed()) {
      if (p.ag) add('خلصة المخابرات', D.ranks[p.ag.rank][1] * w.cpi);
      if (p.ag && p.ag.dbl) add('حساب برا', D.ranks[p.ag.rank][1] * 1.6 * w.cpi);
      if (p.pol && p.pol.office) add('خلصة المنصب', D.offices[p.pol.office].pay * w.cpi * it);
      if (spouse() && spouse().earn) add('دخل الشريك ديالك', spouse().earn * w.cpi * it);
      if (p.turf) add('الحفرة', p.turf * (380 + p.crew * 95) * w.cpi * rnd(.7, 1.2));
    }
    if (p.age >= 62 * 12 && !p.job && !(p.pol && p.pol.office)) add('التقاعد', (1300 + (p.cnt.worked || 0) * 7) * w.cpi);
    const rentals = p.props.filter(x => !x.live); if (rentals.length) add('كرا العقار', sum(rentals, x => D.homes[x.t].rent * .72 * w.cpi));
    if (p.save) { const i = p.save * (w.rate - .5) / 1200; p.save += Math.round(i); }
    const dv = sum(Object.keys(p.hold), k => p.hold[k].q * w.px[k].p * D.assets[k].d / 12); add('أرباح الأسهم', dv);
    p.cos.forEach(c => { const got = c.got || 0; c.got = 0; company(c); const v = Math.round(c.pr * c.own); if (v || got) { L.push([c.name, v]); p.cash += v - got; } });
    /* مصروف */
    if (!jailed()) {
      if (!p.home.own && !isPres()) add('الكرا', -D.homes[p.home.t].rent * w.cpi);
      add('مصروف الدار', -(880 * D.life[p.life][1] * (fam - .55) + (p.life > 1 ? 400 * p.life : 0)) * w.cpi * (1 + (w.tax.vat - 10) / 100));
      if (p.edu.now) add('فلوس القراية', -D.eduCost[p.edu.now.lv] * w.cpi);
    } else if (fam > 1) add('مصروف العائلة', -500 * (fam - 1) * w.cpi);
    if (p.cars.length) add('الطونوبيلات', -sum(p.cars, i => D.cars[i].up) * w.cpi);
    if (p.props.length) add('صيانة العقار', -sum(p.props, x => D.homes[x.t].price * .0006) * w.cpi);
    if (p.debt > 0) { const i = p.debt * (w.rate + 4) / 1200; p.debt += Math.round(i); const pay = Math.min(p.debt, Math.max(150, p.debt * .022)); add('قسط الكريدي', -pay); p.debt = Math.max(0, Math.round(p.debt - pay)); }
    if (p.cash < 0) { const d = -p.cash; if (p.save > 0) { const t = Math.min(p.save, d); p.save -= t; p.cash += t; } }
    if (p.cash < 0) { p.debt += Math.round(-p.cash * 1.03); p.cash = 0; fx({ stress: 6, happy: -3 }); if (p.debt > 8000 && p.debt > limit() + p.debt * .6 + Math.max(0, worth()) * .6) { if (!S.queue.some(q => q.id === 'bankrupt')) ask('bankrupt'); } }
    S.ledger = L;
    /* الجسد والنفس */
    const a = age();
    const hpT = cl(74 + (p.fit - 45) * .32 + (w.idx.health - 50) * .15 - Math.max(0, p.stress - 50) * .7 - Math.max(0, a - 40) * .75 - (p.life === 0 ? 8 : 0) - (jailed() ? 8 : 0), 4, 98);
    fx({ fit: (24 - Math.max(0, a - 45) * .3 - p.fit) * .009 - .1, health: (hpT - p.health) * .045 });
    fx({ fame: isPres() ? 0 : -.35 }); if (p.flags.fug) p.flags.fug--; if (p.flags.gear) p.flags.gear--;
    career(); study(); people(); spyMonth(); polMonth(); economy(); if (isPres()) rule(); jailMonth();
    S.hist.push(worth()); if (S.hist.length > 240) S.hist = S.hist.filter((x, i) => i % 2 === 0 || i > S.hist.length - 60);
    death();
    S.last = null; S.lastDiff = diff(b); if (p.alive) newMonth(); after();
  }

  function company(c) {
    const w = S.w, p = S.p, t = D.biz[c.t]; c.mo++;
    const q = c.q / 100, b = c.b / 100; const eco = 1 + t.beta * (w.growth - 2.3) / 14; const pf = [1.22, 1, .62 + q * .3][c.price], mg = [.84, 1, 1.32][c.price];
    let u = t.rev * Math.pow(c.n, .93) * (.42 + .36 * q + .36 * b) * eco * pf * (1 + p.sk.biz / 650) * rnd(.88, 1.1) * (jailed() && !c.mgr ? .6 : 1) * (c.hit || 1);
    c.hit = c.hit && c.hit < .97 ? c.hit + (1 - c.hit) * .35 : 1;
    const rev = u * mg * w.cpi, cost = (t.rev * .46 * c.n * (.8 + .2 * c.wage) + u * .3) * w.cpi + (c.mgr ? Math.max(1800, t.rev * .035 * c.n) * w.cpi : 0);
    let pr = rev - cost; if (pr > 0) pr *= 1 - (c.evade ? .3 : 1) * w.tax.corp / 100; if (w.sanc) pr *= .92;
    c.pr = Math.round(pr); c.rev = Math.round(rev); c.h.push(c.pr); if (c.h.length > 24) c.h.shift();
    c.q = cl(c.q + (c.mgr ? (62 - c.q) * .05 : -.7) + (c.wage - 1) * 1.4); c.b = cl(c.b + (c.mgr ? (48 - c.b) * .04 : -1.1) + (q > .7 ? .8 : 0));
    if (c.evade && chance(.028 * (1 - w.idx.corr / 140))) ask('taxraid', { id: c.id });
  }

  function career() {
    const p = S.p, j = p.job; if (!j || jailed()) return; j.mo++; p.flags.worked = 1; p.cnt.worked = (p.cnt.worked || 0) + 1; const c = D.careers[j.c];
    if (j.c === 'creator') {
      const g = p.fol * (.012 + p.charm / 6000 + p.fame / 3000) * rnd(-.4, 1.6) + rnd(0, 40); p.fol = Math.max(50, Math.round(p.fol + g - p.fol * .008)); const lv = p.fol >= 1e6 ? 4 : p.fol >= 2e5 ? 3 : p.fol >= 3e4 ? 2 : p.fol >= 5e3 ? 1 : 0;
      if (lv > j.lv) { j.lv = lv; note('مستوى جديد', 'الحساب ولا معروف ب: ' + c.lv[lv][0] + '. ' + fmt(p.fol) + ' متابع.', 'good'); } p.fame = Math.max(p.fame, cl(Math.log10(p.fol + 1) * 14 - 28)); return;
    }
    const off = S.off || 0; S.off = 0; if (off > 9) { j.perf = cl(j.perf - (off - 9) * 1.5); if (off > 21 && chance(.5)) { p.job = null; fx({ happy: -8, stress: 7 }); note('طردوك من الخدمة', 'غبتي ' + dy(off) + ' ف الشهر. كرسيك ولا ديال واحد آخر.', 'bad'); return; } log('غبتي ' + dy(off) + ' على الخدمة، والشاف ما عجبوش الحال.', 'bad'); }
    j.perf = cl(j.perf + (stat(c.sk) - 48 - j.lv * 5) / 22 - Math.max(0, p.stress - 60) / 12 + rnd(-2, 2.4)); j.since = (j.since || 0) + 1;
    if (j.c === 'sport' && age() > 35 && chance(.05)) { p.job = null; note('الاعتزال', 'الجسم قال كلمتو. ماتش الوداع وتصفيقة طويلة.'); fx({ fame: -5, happy: -6 }); return; }
    if (j.lv < 4 && j.perf >= 72 && j.since >= 11 + j.lv * 9 && chance(.17) && (j.lv < 2 || p.edu.lv >= 2 || c.edu === 0 || j.c === 'police')) { j.lv++; j.since = 0; j.perf = 52; j.raise = 0; fx({ happy: 9, rep: 4 }); note('ترقية', 'المنصب الجديد: ' + jobTitle() + '. الخلصة ' + cur(salary()) + ' ف الشهر.', 'good'); }
    else if (j.perf < 14 && chance(.4)) { p.job = null; fx({ happy: -12, stress: 9 }); note('طردوك من الخدمة', 'الخدمة ديالك ما بقاتش كتعجب. كارطونة وسلام بارد.', 'bad'); }
    else if (!j.cover && S.w.growth < 0 && !['police', 'army', 'teach', 'med'].includes(j.c) && chance(.025)) { p.job = null; fx({ happy: -10, stress: 10, cash: salary() * 2 }); note('طرد جماعي', 'الركود وصل للمكتب. عطاوك خلصة شهرين.', 'bad'); }
  }
  function study() {
    const e = S.p.edu; if (!e.now || jailed()) return; e.now.mo--; e.now.g = cl(e.now.g + (S.p.smart - 45) / 30 - Math.max(0, S.p.stress - 65) / 15 + rnd(-1, 1.3)); fx({ smart: .35 });
    if (e.now.mo <= 0) { if (e.now.g >= 45) { e.lv = e.now.lv; e.mj = e.now.mj; fx({ smart: 5, happy: 12, rep: 5, stress: -8 }); note('التخرج', D.edu[e.lv] + ' ف ' + D.majors[e.mj] + ' بمعدل ' + Math.round(e.now.g) + '. الطربوش طار ف السما.', 'good'); } else { fx({ happy: -14 }); note('سقطتي', 'المعدل ' + Math.round(e.now.g) + ' ما كافيش. الدبلوم ضاع هاد المرة.', 'bad'); } e.now = null; }
  }
  function people() {
    const p = S.p;
    for (const x of p.people) {
      if (!x.alive) continue; x.age++; x.rel = cl(x.rel - ({ parent: .5, sibling: .6, friend: 1.1, partner: 1.8, spouse: 1.1, kid: .6, ex: 1 }[x.kind] || 1) * (jailed() ? 1.6 : 1)); const y = x.age / 12;
      if (y > 62 && chance(Math.pow((y - 55) / 100, 3) * .11)) { x.alive = false; fx({ happy: -14 * x.rel / 80 }); const inh = x.kind === 'parent' ? nice(rnd(3000, 42000) * S.w.cpi) : 0; p.cash += inh; note('الله يرحمو', 'مات ' + x.name + ' ف عمرو ' + Math.floor(y) + ' عام.' + (inh ? ' خلا وصية قصيرة وورث ' + cur(inh) + '.' : ''), 'bad'); }
      if (x.kind === 'kid' && x.age === 216) { fx({ happy: 5 }); log(x.name + ' كمل ثمنطاش.'); }
    }
    const s = spouse(); if (s) { s.mo = (s.mo || 0) + 1; if (s.rel < 18 && chance(.18)) ask('divorce', { id: s.id }); }
    const pr = p.people.find(x => x.kind === 'partner'); if (pr && pr.rel < 15) { pr.kind = 'ex'; fx({ happy: -8 }); log('تقطعات العلاقة مع ' + pr.name + ' بميساج قصير.', 'bad'); }
    if (p.flags.preg) { p.flags.preg--; if (!p.flags.preg) { const sx = pick(['m', 'f']); const k = meet('kid', 80, { sex: sx, age: 1, fam: 1 }); k.name = pick(D.names[sx]); k.age = 0; fx({ happy: 16, stress: 8, cash: -m(1500) }); note('مولود جديد', 'جا ' + k.name + ' للدنيا. ثلاثة كيلو، والنعاس ودعناه.', 'good'); } }
    p.people = p.people.filter(x => x.alive || x.kind === 'parent' || x.kind === 'kid' || x.kind === 'spouse').filter(x => !(x.rel < 3 && (x.kind === 'friend' || x.kind === 'ex')));
  }
  function spyMonth() {
    const a = S.p.ag; if (!a) return; a.cover = cl(a.cover + 1.6); if (a.dbl) { a.leak += rnd(1, 5); if (chance(a.leak / 900)) ask('mole', {}); }
    if (a.cover < 22 && chance(.3)) ask('blown', {});
  }
  function polMonth() {
    const p = S.p, w = S.w, q = p.pol;
    if (q) {
      q.sup = cl(q.sup + (p.charm - 50) / 90 + (p.rep - 50) / 80 - .45 + (q.office && q.office !== 'pres' ? .3 : 0));
      if (q.run) { q.run.mo--; if (q.run.mo <= 0) { const o = q.run.o, win = chance(runOdds(o)); const pct = win ? rnd(50.5, 62) : rnd(28, 49.5); q.run = null;
        if (win) { if (o === 'pres') takePower(); else { q.office = o; q.left = D.offices[o].term; if (p.job && !p.job.cover) p.job = null; } fx({ happy: 16, fame: 14, rep: 6 }); note('ربحتي الانتخابات', pct.toFixed(1) + '% ديال الأصوات. المنصب: ' + offTitle(o) + '.', 'good'); news(p.name + ' كيربح ب' + pct.toFixed(1) + '%'); }
        else { q.sup = cl(q.sup - 6); fx({ happy: -14, stress: 8 }); note('خسرتي الانتخابات', pct.toFixed(1) + '% فقط. خطاب قصير ووعد بالرجوع.', 'bad'); } } }
      if (q.office && q.office !== 'pres') { q.left--; if (q.left <= 0) { note('الولاية سالات', 'سالات المدة ديال: ' + offTitle(q.office) + '. الباب محلول باش تترشح من جديد.'); q.office = null; } }
    }
    w.nextEl--;
    if (!isPres() && w.nextEl <= 0) { if (chance(cl(w.approval / 100, .2, .8))) news('الرئيس ' + w.pres + ' كيربح ولاية جديدة'); else { w.pres = pick(D.names.m) + ' ' + pick(D.names.l); w.approval = ri(50, 62); news('انتخابات تاريخية: ' + w.pres + ' رئيس البلاد'); } w.nextEl = 48; }
  }
  function economy() {
    const w = S.w, i = w.idx, pr = isPres(); const tr = w.nations.filter(n => n.trade).length, sc = w.nations.filter(n => n.sanc).length;
    w.shock *= .93; w.inflShock *= .9; w.oil = Math.max(25, w.oil + (80 - w.oil) * .04 + rnd(-6, 6)); let law = 0, li = 0;
    for (const k in w.laws) if (w.laws[k]) { law += (D.laws[k].m.growth || 0); li += (D.laws[k].m.infl || 0); }
    const g = 2.2 + (i.infra - 50) * .03 + (i.edu - 50) * .02 + (i.sec - 50) * .015 - (i.corr - 40) * .025 - (w.tax.income - 15) * .05 - (w.tax.corp - 20) * .05 - (w.tax.vat - 10) * .06 + tr * .22 - sc * .6 - (w.war ? 2.6 : 0) + w.shock + law - Math.max(0, w.debt / w.gdp - .7) * 3 + (w.oil - 80) / 60;
    w.growth = cl(w.growth + (g - w.growth) * .14 + rnd(-.32, .32), -14, 14);
    const def = Math.max(0, w.last.exp - w.last.rev); const inf = 2.1 + def * 600 / w.gdp + (w.oil - 80) / 35 + (w.war ? 3.5 : 0) + w.inflShock + li + (w.growth - 3) * .2 - (w.rate - 5) * .3;
    w.infl = cl(w.infl + (inf - w.infl) * .15 + rnd(-.2, .2), -2, 60); w.unemp = cl(w.unemp + (8.6 - (w.growth - 2.4) * 1.1 - w.unemp) * .1, 2, 40);
    if (!pr) w.rate = cl(w.rate + (2 + w.infl * .9 - w.rate) * .06, .5, 30);
    w.cpi *= 1 + w.infl / 1200; w.gdp *= 1 + (w.growth + w.infl * .5) / 1200; w.house = Math.max(.4, w.house * (1 + (w.growth * .9 + w.infl * .7 - (w.rate - 4) * .5) / 1200 + rnd(-.006, .006))); w.sanc = sc;
    /* ميزانية */
    const base = w.gdp / 12; let law$ = 0; for (const k in w.laws) if (w.laws[k]) law$ += (D.laws[k].m.cost || 0) * w.gdp / 120;
    const rev = base * (w.tax.income * .35 + w.tax.corp * .2 + w.tax.vat * .4) / 100 * (1 - i.corr * .003) + .75 * w.oil / 80 * w.gdp / 120; const spend = sum(Object.keys(w.budget), k => w.budget[k]) + law$ + (w.war ? .55 : 0) + w.debt * .04 / 12;
    w.last = { rev, exp: spend }; w.treasury += rev - spend; if (w.treasury < 0) { w.debt -= w.treasury; w.treasury = 0; }
    if (!pr) { const f = w.gdp / 120; for (const k in w.budget) w.budget[k] += ((D0[k] * f) - w.budget[k]) * .1; if (w.treasury > 25) w.treasury -= .3; w.debt = Math.min(w.debt, w.gdp * .8); }
    const need = base * .035; const tgt = k => 58 * Math.pow(w.budget[k] / need, .75) - i.corr * .06;
    ['health', 'edu', 'sec', 'mil', 'infra'].forEach(k => i[k] = cl(i[k] + (tgt(k) - i[k]) * .035 + rnd(-.3, .3)));
    i.corr = cl(i.corr + (pr ? .12 : (46 - i.corr) * .03) + rnd(-.35, .35)); i.loyal = cl(i.loyal + (w.budget.mil / need - 1) * .7 + (62 - i.loyal) * .02);
    for (const k in w.laws) if (w.laws[k]) { const M = D.laws[k].m; if (M.corr) i.corr = cl(i.corr + M.corr); if (M.health) i.health = cl(i.health + M.health); if (M.relAll) gov({ relAll: M.relAll }); }
    const wl = w.budget.welfare / need; let la = 0; for (const k in w.laws) if (w.laws[k]) la += (D.laws[k].m.ap || 0) * 5;
    const at = 47 + (w.growth - 2.3) * 3.6 - (w.infl - 3) * 1.9 - (w.unemp - 8.5) * 1.4 + (i.health + i.edu + i.sec + i.infra - 210) * .09 - (i.corr - 42) * .22 + (wl - 1) * 9 - (w.tax.income - 15) * .35 - (w.tax.vat - 10) * .6 + (i.free - 50) * .05 + la + (pr ? (S.p.charm - 50) * .1 + (S.p.rep - 50) * .06 : 0) + (w.war ? w.war.front * .08 - w.war.mo * .4 : 0);
    w.approval = cl(w.approval + (at - w.approval) * .13 + rnd(-1.4, 1.4)); stepAssets(w);
    const H = w.h; H.growth.push(+w.growth.toFixed(2)); H.infl.push(+w.infl.toFixed(2)); H.ap.push(Math.round(w.approval)); for (const k in H) if (H[k].length > 60) H[k].shift();
    w.nations.forEach(n => { n.rel = cl(n.rel + rnd(-1, 1) + (n.trade ? .25 : 0) + (n.ally ? .25 : 0) - (n.sanc ? .5 : 0)); });
    if (w.war) war(); else if (!pr && chance(.0025)) { const n = nation(pick(['sahl', 'jabal'])); w.war = { id: n.id, front: 0, mo: 0, us: 0, them: 0, st: 1 }; n.rel = 5; n.trade = n.ally = false; news('الحرب شعلات مع ' + n.n); note('حرب', 'المدينة فاقت على السيرينات. الحرب مع ' + n.n + ' بدات.', 'bad'); }
    if (S.t % 2 === 0) headline();
  }
  const D0 = { health: .35, edu: .35, sec: .3, mil: .35, infra: .3, welfare: .35 };
  function headline() {
    const w = S.w, o = []; if (w.growth < -.5) o.push('الاقتصاد كينقص: النمو ' + w.growth.toFixed(1) + '%', 'حوانت كيسدو ف زنقة التجار'); if (w.growth > 4.5) o.push('الاقتصاد طالع: النمو ' + w.growth.toFixed(1) + '%', 'الگروات عامرين ف سما العاصمة');
    if (w.infl > 7) o.push('الأثمنة كتاكل الخلصات: التضخم ' + w.infl.toFixed(1) + '%'); if (w.oil > 105) o.push('البترول فات ' + Math.round(w.oil)); if (w.oil < 55) o.push('البترول طاح بالجهد');
    const k = pick(Object.keys(D.assets)), h = w.px[k].h; const ch = (h[h.length - 1] / h[Math.max(0, h.length - 3)] - 1) * 100; if (Math.abs(ch) > 9) o.push(D.assets[k].n + (ch > 0 ? ' كينقز ' : ' كيطيح ') + Math.abs(ch).toFixed(0) + '% ف شهرين');
    if (w.idx.sec < 40) o.push('السرقات كثرو وسكان العاصمة خايفين'); if (w.house > 1.5) o.push('الشباب ما قادرينش يشريو دار'); o.push('سونداج: ' + Math.round(w.approval) + '% مع الرئاسة', pick(['معرض الكتاب حل البيبان', 'المنتخب تأهل بالزز', 'الشتا قوية وسدات الطرقان', 'مهرجان المدينة القديمة رجع', 'دراسة: سكان العاصمة ما كينعسوش مزيان', 'الناس مختالفين على وقت سدان القهاوي'])); news(pick(o));
  }
  function war() {
    const w = S.w, W = w.war, n = nation(W.id); W.mo++; const al = w.nations.filter(x => x.ally && x.id !== W.id).length; const adv = (w.idx.mil - n.mil) * .13 + al * 1.6 + (W.st - 1) * 2.2 + rnd(-8, 8) + (w.idx.loyal - 60) * .04; W.front = cl(W.front + adv, -100, 100);
    W.us += ri(80, 420) * (1 + W.st * .6); W.them += ri(80, 420) * (1 + Math.max(0, adv) / 6); if (W.front >= 100) endWar('win'); else if (W.front <= -100) endWar('lose'); else if (!isPres() && W.mo > 8 && chance(.12)) endWar('peace');
  }
  function endWar(r) {
    const w = S.w, n = nation(w.war.id), W = w.war; w.war = null; if (r === 'win') { gov({ ap: 18, tr: 4, loyal: 10, growth: .8 }); n.rel = 25; n.mil = cl(n.mil - 18); if (isPres()) S.p.flags.warWon = 1; note('النصر', 'استسلمات ' + n.n + ' من بعد ' + mon(W.mo) + '. الساحات عامرين بالرايات.', 'good'); news('النصر على ' + n.n); }
    else if (r === 'lose') { gov({ ap: -28, tr: -6, loyal: -20, growth: -2, mil: -15 }); n.rel = 20; note('الهزيمة', 'تسنات ورقة الاستسلام قدام ' + n.n + '. السكات ف الزناقي ثقل من القصف.', 'bad'); news('الهزيمة قدام ' + n.n); if (isPres() && chance(.5)) ask('ousted', { why: 'الهزيمة ف الحرب' }); }
    else { gov({ ap: 5, growth: .4 }); n.rel = 36; if (isPres()) S.p.flags.peace = 1; news('توقيع السلام مع ' + n.n); }
  }
  function rule() {
    const p = S.p, w = S.w, q = p.pol; q.left = w.nextEl; q.sup = w.approval; p.rep = cl(p.rep + (w.approval - p.rep) * .05);
    if (w.approval < 17) { q.low = (q.low || 0) + 1; if (q.low >= 3) { q.low = 0; ask('impeach'); } } else q.low = 0;
    if (w.idx.loyal < 26 && chance(.12)) ask('coup_vs'); if (p.flags.graft && chance(.012 * p.flags.graft * (w.idx.free / 55))) ask('scandal', { why: 'فلوس الشعب ف حسابات خاصة' });
    if (w.nextEl <= 0) ask('reelect'); else if (w.nextEl === 3) news('ثلاثة شهور للانتخابات الرئاسية');
  }
  function jailMonth() { const p = S.p; if (p.jail <= 0) return; p.jail--; fx({ health: -.6, happy: -1 }); if (p.jail === 0) { p.flags.out = 1; note('خرجتي من الحبس', 'باب الحديد تسد موراك هاد المرة. الشمس قوية كثر ما كنتي عاقل.', 'good'); fx({ happy: 14 }); } }
  function random(auto) {
    if (S.queue.length || S.op) return; const p = S.p; if (!chance((jailed() ? .013 : isPres() ? .026 : .017) * (auto ? 1 : 3.6))) return;
    const pool = []; let tot = 0; for (const k in D.ev) { const e = D.ev[k]; if (!e.w || (e.once && S.seen[k]) || (S.seen[k] && S.t - S.seen[k] < (e.cd || 14))) continue; if (e.jail ? !jailed() : jailed()) continue; if (e.pres ? !isPres() : isPres() && !e.any) continue; if (e.if && !e.if(p, S.w)) continue; pool.push([k, e.w]); tot += e.w; }
    let r = R() * tot; for (const [k, w] of pool) { r -= w; if (r <= 0) { S.seen[k] = S.t; const e = D.ev[k]; ask(k, e.ctx ? e.ctx(p, S.w) : null); return; } }
  }
  function death(force) {
    const p = S.p, a = age(); const base = a < 40 ? .00004 : Math.pow((a - 32) / 70, 5) * .026; let why = null;
    if (force) why = force; else if (p.health <= 1) why = 'الصحة طاحت'; else if (chance(base * (1.7 - p.health / 100))) why = a > 70 ? 'الكبر' : pick(['السكتة القلبية', 'مرض على غفلة', 'كسيدة']);
    if (why) { p.alive = false; S.queue = []; S.op = null; S.over = { why, age: a, worth: worth(), title: S.peak || title() }; news('مات ' + p.name + ' ف عمرو ' + a + ' عام'); log('النهاية: ' + why + ' ف عمر ' + a + '.', 'bad'); }
  }
  function heirs() { return S.p.people.filter(x => x.kind === 'kid' && x.alive); }
  function inherit(id) {
    const o = S.p, k = person(id), est = Math.max(0, Math.round((o.cash + o.save - o.debt) * .9)); const wait = Math.max(0, 216 - k.age); const n = S.p.people.filter(x => x.kind === 'kid' && x.alive).length || 1;
    const p = JSON.parse(JSON.stringify(o)); Object.assign(p, { name: k.name.split(' ')[0] + ' ' + (k.fam || o.fam), fam: k.fam || o.fam, sex: k.sex, age: k.age + wait, alive: true, health: 88, happy: 48, stress: 22, food: 80, en: 92, wk: 0, gd: {}, sold: 0, hb: 0, kit: [], smart: cl(o.smart * .5 + ri(12, 45)), charm: cl(o.charm * .5 + ri(12, 45)), fit: ri(45, 72), rep: cl(40 + (o.rep - 50) * .4), heat: 0, fame: o.fame * .4, karma: 60, cash: Math.round(est / n) + 1200, save: 0, debt: 0, edu: { lv: 0, mj: null, now: null }, job: null, crew: 0, turf: 0, ag: null, pol: null, fol: 0, jail: 0, record: [], flags: {}, cnt: {}, done: {}, look: ri(0, 999), life: 1 });
    for (const s in p.sk) p.sk[s] = cl(ri(5, 18) + o.sk[s] * .15); const live = p.props.find(x => x.live); p.home = live ? { t: live.t, own: live.id } : { t: Math.min(2, o.home.t), own: null };
    p.people = []; o.people.forEach(x => { if (!x.alive || x.id === id) return; if (x.kind === 'kid') p.people.push({ ...x, kind: 'sibling' }); else if (x.kind === 'spouse') p.people.push({ ...x, kind: 'parent' }); });
    if (isPres()) { S.w.pres = pick(D.names.m) + ' ' + pick(D.names.l); S.w.nextEl = 48; }
    S.p = p; S.gen++; S.over = null; S.cd = {}; S.use = {}; S.due = 0; S.dl = {}; S.pay = S.eat = S.gs = S.gig = S.off = 0; S.role = 'random'; S.peak = null; S.w.y += Math.floor(wait / 12); S.hist = [worth()]; S.last = null; log('الجيل ' + S.gen + ': ' + p.name + ' ورث السمية وداكشي اللي بقا.'); newMonth();
  }

  /* ---------- لقطات للفرق ---------- */
  function snap() { const p = S.p, o = { cash: p.cash, fol: p.fol, sup: p.pol ? p.pol.sup : 0, ap: S.w.approval, tr: S.w.treasury }; for (const k in D.stats) o[k] = p[k]; for (const k in D.skills) o[k] = p.sk[k]; if (p.job) o.perf = p.job.perf; return o; }
  function diff(b) {
    const a = snap(), r = []; const nm = { ...D.stats, ...D.skills, cash: 'الفلوس', fol: 'المتابعين', perf: 'الخدمة', sup: 'التأييد', ap: 'الشعبية', tr: 'الخزينة' };
    for (const k in nm) { if (a[k] == null || b[k] == null) continue; const d = a[k] - b[k]; if ((k === 'ap' || k === 'tr') && !isPres()) continue; if (k === 'sup' && isPres()) continue; if (Math.abs(d) < (k === 'tr' ? .05 : .5)) continue; r.push([nm[k], k === 'tr' ? +d.toFixed(1) : Math.round(d), D.badUp.includes(k) ? d < 0 : d > 0, k]); } return r;
  }
  function after() {
    const p = S.p; purge(); if (!p.alive) return; for (const [k, n, f] of D.ach) if (!S.ach[k]) { let ok = false; try { ok = f(S); } catch (e) { } if (ok) { S.ach[k] = S.t || 1; if (S.t > 0) log('إنجاز: ' + n, 'good'); } }
    if (p.pol && p.pol.office) S.peak = offTitle(p.pol.office); else if (!S.peak || !p.jail) S.peak = S.peak && /رئيس/.test(S.peak) ? S.peak : title();
  }

  const val = (v, arg) => typeof v === 'function' ? v(arg, S.p, S.w) : v;

  /* ---------- الوقت بالسوايع ---------- */
  /* نقص الطاقة والشبع ف الساعة حسب الفعل */
  const RATE = { '': [-4, -4.2], easy: [-2.6, -3.8], work: [-5.6, -4.6], sport: [-10, -7], crime: [-7, -5], sleep: [12.5, -1.7] };
  /* المدة بالدقايق. اللي ما كاينش هنا كتحسب من days القديمة: 1 ← ساعة، 2 ← ساعة ونص، 3 وفوق ← ساعتين */
  const DUR = { eat: 30, resto: 75, coffee: 20, rest: 60, family: 90, read: 60, gift: 180, baby: 60, apply: 60, raise: 30, net: 90, post: 90, quit: 10, case: 60, enroll: 60, study: 90, party: 120, drop: 10, c_q: 60, c_b: 60, c_m: 30, c_sell: 60, loan: 45, repay: 10, deposit: 10, withdraw: 10, tradeB: 5, tradeS: 5, rent: 60, suit: 45, sellcar: 45, p_talk: 30, p_gift: 45, p_money: 30, p_cut: 5, train: 60, meditate: 60, therapy: 60, pray: 20, donate: 10, lawyer: 60, turn: 30, report: 30, lock: 60, recruit: 60, gear: 45, lay: 120, cover: 60, sellsec: 60, leaveag: 30, join: 60, ads: 60, smear: 60, run: 60, leavep: 20, speech: 60, bond: 30, paydebt: 30, graft: 30, resign: 20, law: 60, warst: 15, heist: 60, mission: 60 };
  /* شحال من نهار خاص يدوز قبل ما يتعاود نفس الفعل */
  const CD = { raise: 45, recruit: 2, turf: 4, gift: 5, found: 1, c_n: 1, donor: 4, ads: 2, smear: 3, bill: 7, bond: 5, paydebt: 3, graft: 4, sellsec: 7, trip: 7, btrip: 12, lawyer: 3, expunge: 30, speech: 14, visit: 7, purge: 30, parade: 10, cabinet: 45, law: 60, dip: 3, peace: 4, check: 3, treat: 4, suit: 3, baby: 3, p_money: 40, joinag: 7, apply: 1, report: 1, donate: 1, cover: 1, mission: 24, heist: 90, case: 6, j_good: 6, j_crew: 6, j_esc: 60, datef: 1, meetp: 1, marry: 10, sellhome: 0 };
  const CRIME_CD = { pick: 0, shop: 1, scam: 5, burg: 4, car: 5, smug: 8 };
  /* الأفعال اللي أثرها كيبقى كامل: يا إما نادرة، يا إما قرار واحد */
  const FULL = { apply: 1, marry: 1, donate: 1, treat: 1, expunge: 1, speech: 1, visit: 1, purge: 1, parade: .7, cabinet: 1, law: 1, dip: 1, peace: 1, trip: 1, btrip: 1, flee: 1, graft: 1, rent: 1, buyhome: 1, buycar: 1, livein: 1, p_cut: 1, quit: 1, drop: 1, join: 1, run: 1, bill: .8, suit: .7, c_q: .7, c_b: .7, c_n: 1, c_e: 1, turn: 1, resign: 1, leavep: 1, leaveag: 1, smear: .6, sellsec: 1, recruit: 1, turf: 1, joinag: 1, p_talk: .5, p_gift: .6, check: .8, study: .15, post: .13 };
  const OPEN = { bank: [8, 17], court: [8, 17], uni: [8, 21], souq: [9, 22], gym: [6, 23], cafe: [6, 26] }, ANY = ['deposit', 'withdraw', 'repay', 'party'];
  const night = () => S.min >= 1200 || S.min < 300;
  const shut = (at, id) => { const o = OPEN[at]; if (!o || ANY.includes(id)) return 0; const h = S.min / 60; if ((h >= o[0] && h < o[1]) || h + 24 < o[1]) return 0; return o[0] * 60; };
  const dur = (id, arg) => { const a = D.act[id]; if (a.min != null) return val(a.min, arg) || 0; const d = val(a.days, arg) || 0, n = id in DUR ? DUR[id] : !d ? 0 : d < 2 ? 60 : d < 3 ? 90 : 120; return n >= 45 && S.p.cars.length && !['home', 'jail', 'people'].includes(a.at) ? Math.round(n * road() / 5) * 5 : n; };
  /* الطونوبيل كتنقص وقت الطريق */
  const road = () => 1 - [0, .1, .17, .2, .25][Math.max(0, ...S.p.cars.map(i => D.cars[i].days))];
  const key = (id, arg) => arg == null || arg === '' || ['work', 'sleep', 'wait', 'course', 'deposit', 'withdraw', 'tradeB', 'tradeS'].includes(id) ? id : id + ':' + arg;
  const say = (x, tone = '') => { (S.sys = S.sys || []).push({ x, tone }); };
  const gain = (k, v) => { v = Math.round(v); if (!v) return 0; S.p.cash += v; const d = S.dl = S.dl || {}; d[k] = (d[k] || 0) + v; return v; };
  const family = () => 1 + (spouse() ? .55 : 0) + S.p.people.filter(x => x.kind === 'kid' && x.alive && x.age < 216).length * .35;
  const mealCost = () => Math.max(3, Math.round(8 * D.life[S.p.life][1] * S.w.cpi));
  const hourPay = () => { const j = S.p.job; return j && j.c !== 'creator' ? salary() / 200 * (1 - S.w.tax.income / 100) : 0; };
  /* نعسة الليل حتى للصباح، وبالنهار قيلولة على قد العيا */
  const sleepMin = h => { if (+h) return cl(Math.round(+h), 1, 12) * 60; const need = (100 - S.p.en) / 12.5 * 60; if (!night()) return cl(Math.round(need / 30) * 30, 60, 540); const late = S.min >= 1200; return Math.max(Math.round(cl(need, 300, 600) / 5) * 5, (late ? 1440 : 0) + 420 + (S.d * 7) % 25 - S.min); };

  function tick(min, kind = '') {
    const p = S.p, [e, f] = RATE[kind] || RATE['']; let left = Math.round(min);
    while (left > 0 && p.alive) {
      const k = Math.min(left, 1440 - S.min, 60), h = k / 60; left -= k; S.min += k; p.en = cl(p.en + e * h); p.food = cl(p.food + f * h);
      if (jailed()) p.food = Math.max(45, p.food); else if (p.food < 12) { fx({ health: -(p.food <= 0 ? 1.7 : .8) * h, happy: -.6 * h }); if (kind !== 'sleep') p.en = cl(p.en - 1.5 * h); }
      if (kind === 'sleep') fx({ stress: p.stress > 14 ? -.85 * h : 0, health: p.food > 15 ? .06 * h : 0 }); else if (kind === 'work') fx({ stress: .75 * h });
      if (S.min >= 1440) { S.min -= 1440; dayEnd(); }
    }
    if (p.alive && p.health <= 1) death(p.food < 12 ? 'الجوع' : null);
  }
  /* آخر النهار: المداخيل اليومية، الغياب، المزاج، عين البوليس، وحدث كل مرة */
  function dayEnd(auto) {
    const p = S.p, w = S.w; S.d++; S.day++; if (S.day > 30) { S.day = 1; S.due = (S.due || 0) + 1; } S.use = {};
    if (!jailed() && p.job) { if (p.job.c === 'creator') S.pay += gain('الفيديوهات', salary() / 30 * (1 - w.tax.income / 100)); else if ((p.wk || 0) < 4) S.off = (S.off || 0) + 1; } p.wk = 0;
    for (const c of p.cos) if (c.mo && c.pr > 0) c.got = (c.got || 0) + gain('الشركات', c.pr * c.own / 30);
    const over = Math.max(0, S.load - 24), hap0 = 50 + D.homes[p.home.t].hap + D.life[p.life][2] + (spouse() ? (spouse().rel - 50) / 8 : -2) + (p.karma - 50) / 20 + Math.min(6, Math.log10(Math.max(1, worth())) - 2) - (p.stress - 30) / 6 - (jailed() ? 22 : 0) - (w.war ? 4 : 0);
    fx({ stress: (27 + over * 5 + (p.debt > 20 * (salary() + 800) ? 10 : 0) + (isPres() ? 13 : 0) - p.stress) * .07, happy: (hap0 - p.happy) * .07 + rnd(-.5, .5), heat: p.flags.fug ? -.1 : -.4 + Math.min(.3, p.turf * .03), fit: -.05 });
    (D.daily || []).forEach(f => f(p, w, auto));
    if (!jailed() && !S.op && !S.queue.length && p.heat > 58 && chance((p.heat - 52) / 160 * (w.idx.sec / 60) * (1 - w.idx.corr / 260) / (auto ? 24 : 12))) arrest(p.flags.fug ? 40 : 8 + p.heat / 6, p.flags.fug ? 'الهروب من العدالة' : p.sold > 40 ? 'بيع الممنوعات' : 'سرقات بزاف');
    random(auto); if (p.health <= 1) death(p.food < 12 ? 'الجوع' : null);
  }
  /* نهار كامل بلا لعب: خدمة وماكلة ونعاس. كيخدم ف "كمل النهار" و"دوز سيمانة" والسفر */
  function autoDay(away) {
    const p = S.p, w = S.w;
    if (!jailed() && !away) {
      if (p.job && p.job.c !== 'creator') { const h = Math.max(0, 8 - (p.wk || 0)); S.pay += gain('الخلصة', salary() / 30 * (1 - w.tax.income / 100) * h / 8); p.wk = 8; }
      const n = S.min < 720 ? 2 : S.min < 1200 ? 1 : 0, c = Math.min(Math.max(0, p.cash), n * mealCost()); if (c) S.eat -= gain('الماكلة', -c);
    }
    p.en = 95; p.food = Math.max(p.food, 80); S.min = 420 + ri(0, 50); dayEnd(true);
  }
  /* n أيام، ولا 'month' حتى يسالي الشهر. كتوقف إلا وقع شي حدث */
  function skip(n) {
    const d0 = S.d, t0 = S.t, p = S.p; settle(); if (S.t !== t0 && n === 'month') return { days: 0, months: S.t - t0 };
    for (let i = 0; i < (n === 'month' ? 31 : n); i++) { if (S.p !== p || !p.alive || S.queue.length || S.op) break; autoDay(); after(); settle(); if (n === 'month' && S.t !== t0) break; }
    S.pl = isPres() ? 'palace' : 'home'; return { days: S.d - d0, months: S.t - t0, stop: !!(S.queue.length || S.op || !S.p.alive) };
  }
  function settle() { while (S.due && S.p.alive && !S.queue.length && !S.op) { S.due--; month(); } }
  const wait = m => tick(m, 'easy');

  /* ---------- تنفيذ الأفعال ---------- */
  function can(id, arg) {
    const a = D.act[id]; if (!a || (a.show && !a.show(S.p, S.w))) return 'ما كاينش دابا'; if (S.queue.length || S.op) return 'كاين حدث كيتسنى الجواب ديالك'; if (jailed() && a.at !== 'jail' && id !== 'wait') return 'راك ف الحبس';
    const r = a.can ? a.can(arg, S.p, S.w) : true; if (r !== true) return r; const cd = (S.cd[key(id, arg)] || 0) - S.d; if (cd > 0) return 'عاود من بعد ' + dy(cd);
    const o = !jailed() && shut(a.at, id); if (o) return 'سادد حتى ' + hm(o);
    if (S.p.en < 8 && !a.ok && dur(id, arg) > 20) return 'عييتي بزاف، خاصك تنعس'; const c = val(a.cost, arg) || 0; if (c > 0 && c > S.p.cash) return 'الفلوس ما كافيينش'; return true;
  }
  /* القيم اللي كتطلع بشوية: كل فعل دابا ساعة، داكشي علاش كتزيد غير بجزء من الأثر القديم ديال الأيام */
  function refs() {
    const p = S.p, w = S.w, r = [], add = (o, ...k) => o && k.forEach(x => typeof o[x] === 'number' && r.push([o, x, o[x]]));
    add(p, 'smart', 'charm', 'fit', 'rep', 'karma', 'fame', 'fol'); add(p.sk, ...Object.keys(p.sk)); add(p.job, 'perf'); add(p.ag, 'trust', 'cover', 'leak'); add(p.pol, 'sup'); add(p.edu.now, 'g');
    p.people.forEach(x => add(x, 'rel')); p.cos.forEach(c => add(c, 'q', 'b')); add(w, 'approval', 'shock'); add(w.idx, ...Object.keys(w.idx)); w.nations.forEach(n => add(n, 'rel')); return r;
  }
  const CURVE = ['smart', 'charm', 'fit', 'rep', 'fame'];
  const KIND = { gym: 'sport', alley: 'crime', home: 'easy', cafe: 'easy', mosque: 'easy', people: 'easy', hosp: 'easy', bank: 'easy', market: 'easy' };
  function act(id, arg) {
    const ok = can(id, arg); if (ok !== true) return { err: ok }; const a = D.act[id], p = S.p, b = snap(), t = val(a.n, arg), c = val(a.cost, arg) || 0, mi = dur(id, arg), lg = val(a.long, arg) || 0, d0 = S.d, m0 = S.min, k = key(id, arg), n = S.use[k] || 0;
    p.cash -= c; const rf = a.raw ? null : refs(), nd = [p.health, p.happy, p.stress]; let r = a.run(arg, p, S.w, c);
    if (rf && !S.op) {
      const od = val(a.days, arg) || 1, rp = [1, .5, .2, .08][Math.min(3, n)], f = Math.min(1, FULL[id] || .9 / od) * rp; rf.forEach(([o, x, v]) => o[x] = v + (o[x] - v) * f * (o[x] > v && (x in p.sk || CURVE.includes(x)) ? cl(1.3 - v / 85, .14, 1) : 1));
      if (!['alley', 'hosp', 'port'].includes(a.at) && FULL[id] !== 1) { const nf = (od < 2 ? .8 : .55) * rp; if (p.health > nd[0]) p.health = nd[0] + (p.health - nd[0]) * f; p.happy = nd[1] + (p.happy - nd[1]) * nf; p.stress = nd[2] + (p.stress - nd[2]) * nf; }
    }
    /* الفرحة والصحة: كل ما كانو طالعين، كل ما ولات الزيادة صغيرة */
    if (p.happy > nd[1]) p.happy = nd[1] + (p.happy - nd[1]) * cl((106 - nd[1]) / 60, .12, 1); if (p.health > nd[0] && a.at !== 'hosp') p.health = nd[0] + (p.health - nd[0]) * cl((112 - nd[0]) / 60, .2, 1);
    S.use[k] = n + 1; const cd = id === 'crime' ? CRIME_CD[arg] : a.cd != null ? val(a.cd, arg) : CD[id]; if (cd) S.cd[k] = S.d + cd;
    if (D.places[a.at]) S.pl = id === 'crime' ? 'street' : a.at;
    if (lg) { for (let i = 0; i < lg && p.alive; i++) autoDay(true); S.min = ri(10, 19) * 60 + ri(0, 59); S.pl = 'home'; } else tick(mi, a.k || KIND[a.at] || '');
    if (S.op) return { op: true }; if (typeof r === 'function') r = r();
    const x = typeof r === 'string' ? { x: r } : r || {}; const l = S.last = { t, x: x.x || '', tone: x.tone, d: diff(b), at: a.at, min: mi, days: lg, from: m0, nd: S.d - d0 }; if (x.x && !x.q && !a.quiet) log(x.x, x.tone);
    faint(); after(); settle(); return l;
  }
  /* الطاقة سالات: كتطيح ناعس فين ما كنتي */
  function faint() { const p = S.p; if (!p.alive || S.op || S.queue.length || p.en > .5) return; fx({ health: -3, happy: -3 }); tick(420, 'sleep'); say('الطاقة سالات وطحتي ناعس ف بلاصتك. فقتي ف ' + hm(S.min) + '.', 'bad'); }
  /* نتيجة الفعل الحر من راوي الذكاء الاصطناعي، مع حدود تمنع كسر الاقتصاد */
  function free(r, asked) {
    const b = snap(), p = S.p, e = r && r.effects || {}; const num = (v, k) => { v = +v; return isFinite(v) ? cl(v, -k, k) : 0; }; const o = {};
    for (const k of ['health', 'happy', 'stress', 'rep', 'karma']) if (e[k]) o[k] = num(e[k], 12); if (e.food) o.food = num(e.food, 60); if (e.energy) o.en = num(e.energy, 30); for (const k of ['smart', 'charm', 'fit', 'fame']) if (e[k]) o[k] = num(e[k], 3); if (e.heat) o.heat = num(e.heat, 30); for (const k in D.skills) if (e[k]) o[k] = num(e[k], 3);
    const cap = Math.max(1500 * S.w.cpi, worth() * .04); if (e.cash) o.cash = cl(Math.round(num(e.cash, 1e12)), -Math.max(0, p.cash), cap); fx(o); const h = cl(Math.round((+r.hours || (+r.days ? 4 : 1)) * 2) / 2, .5, 10), m0 = S.min, d0 = S.d; if (D.places[r.place]) S.pl = r.place; tick(h * 60);
    const j = Math.round(num(r.jail, 60)); const l = S.last = { t: asked, x: String(r.story || '').slice(0, 900), d: diff(b), at: 'free', min: h * 60, from: m0, nd: S.d - d0 }; log(String(r.title || asked).slice(0, 90)); if (j > 0 && !jailed()) arrest(j, String(r.title || 'مخالفة').slice(0, 50)); faint(); after(); settle(); return l;
  }
  /* حياة محفوظة من النسخة القديمة (شهر = دور): كنحسبو النهار والطاقة ونكملو عادي */
  function migrate(v) {
    const p = v.p; if (p.food == null) p.food = 80; if (v.min == null) v.min = 540; if (!v.pl) v.pl = 'home';
    if (v.d == null) { v.day = v.max ? cl(Math.floor((v.max - v.days) / v.max * 30) + 1, 1, 30) : 1; v.d = v.t * 30 + v.day - 1; p.en = cl(105 - p.stress, 45, 100); p.food = Math.max(p.food, 45); } delete v.days; delete v.max;
    for (const [k, x] of [['due', 0], ['pay', 0], ['eat', 0], ['gs', 0], ['gig', 0], ['off', 0], ['load', 0]]) if (v[k] == null) v[k] = x; for (const k of ['use', 'cd', 'dl']) v[k] = v[k] || {}; v.sys = v.sys || [];
    for (const [k, x] of [['en', 90], ['wk', 0], ['sold', 0], ['hb', cl(((p.cnt || {}).crime || 0) * 1.4 + (p.crew || 0) * 4, 0, 72)]]) if (p[k] == null) p[k] = x; p.gd = p.gd || {}; p.kit = p.kit || [];
  }

  return { get S() { return S; }, set S(v) { S = v; if (v) migrate(v); }, start, month, settle, skip, tick, dur, hr, hm, dy, family, mealCost, sleepMin, night, shut, wait, hourPay, gain, act, can, val, choose, view, opStart, opChoose, opOdds, opClose, trade, worth, title, salary, limit, commits, coVal, propVal, holdVal, isPres, jailed, stat, age, nation, person, spouse, heirs, inherit, free, runOdds, jobTitle, offTitle, cur, short, fmt, newMonth, death,
    h: { fx, gov, log, news, note, ask, say, gain, meet, m, hr, dy, tick, abs: () => S.d, nice, ri, rnd, pick, chance, cl, cnt, arrest, sentence, takePower, leaveOffice, endWar, newCo, stat, cur, fmt, mon, person, nation, spouse } };
})();
