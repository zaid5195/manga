'use strict';
/* الزنقة: بيع السلعة، الهيبة، الرتب، الماطيريال ديال الخدمة، والمشاكل اللي كتجي معاهم. حكاية ف لعبة: غير أثمنة وحظ وعواقب */
{
  const { fx, gain, ask, say, log, m, nice, ri, rnd, pick, chance, cl, cnt, arrest, stat, cur } = G.h;
  const P = () => G.S.p, A = D.act, E = D.ev;
  const test = (k, d, b = 0) => chance(cl(.5 + (stat(k) - d) / 80 + b, .05, .95));

  /* ف: الثمن ديال الشرا، ب: الثمن ديال البيع، خ: الخطر ف كل حبة، ر: الرتبة اللي كتحلها */
  D.goods = {
    cig: { n: 'الكارو المهرب', w: 'كارو سيكري مهرب', buy: 9, sell: 15, risk: .25, rank: 0, ic: '🚬' },
    hash: { n: 'الحشيش', w: 'حشيش بياع', buy: 18, sell: 31, risk: 1, rank: 0, ic: '🌿' },
    pill: { n: 'القرقوبي', w: 'قرقوبي حبوب', buy: 30, sell: 54, risk: 1.7, rank: 1, ic: '💊' },
    coke: { n: 'الغبرة', w: 'غبرة بيضة كوك', buy: 150, sell: 255, risk: 3, rank: 2, ic: '❄️' }
  };
  D.kit = { mask: { n: 'ماسك (كاغول)', w: 'ماسك كاغول', p: 80 }, glove: { n: 'ليگانطو', w: 'ليگانطو ليكو', p: 45 }, cut: { n: 'بنسة كبيرة', w: 'بنسة', p: 190 }, bag: { n: 'صاك كبير', w: 'صاك', p: 110 } };
  /* الرتبة: النقط (كل سلعة 1، كل سرقة 30، كل زنقة 60)، الهيبة، الجماعة */
  D.gang = [[0, 0, 0], [60, 12, 0], [250, 28, 1], [700, 50, 3], [1500, 70, 5]];
  const NAME = { deal: ['بياع صغير', 'بياع ديال الدرب', 'موزع', 'مول الحومة', 'رئيس المافيا'], theft: ['شفار صغير', 'شفار ديال الحومة', 'شفار محترف', 'كبير الحفرة', 'رئيس المافيا'] };
  const points = p => Math.round((p.sold || 0) + (p.cnt.crime || 0) * 30 + (p.turf || 0) * 60);
  D.gangOf = p => {
    const pt = points(p), deal = p.sold > (p.cnt.crime || 0) * 20 || (G.S.role === 'dealer' && !(p.cnt.crime > 3 && !p.sold)), N = deal ? NAME.deal : NAME.theft; let i = 0;
    while (i < 4 && pt >= D.gang[i + 1][0] && p.hb >= D.gang[i + 1][1] && p.crew >= D.gang[i + 1][2]) i++;
    const x = D.gang[i + 1]; return { i, n: N[i], pt, deal, next: x ? { n: N[i + 1], pt: x[0], hb: x[1], crew: x[2] } : null };
  };
  const stock = p => Object.values(p.gd).reduce((a, b) => a + b, 0), room = p => 40 + D.gangOf(p).i * 20 + p.crew * 25 + (p.kit.includes('bag') ? 30 : 0);
  const mk = k => { const x = G.S.mk = G.S.mk || {}; if (x[k] == null) x[k] = +rnd(.88, 1.12).toFixed(2); return x[k]; };
  const price = k => Math.max(1, m(D.goods[k].buy * mk(k))), worthOf = k => Math.max(1, Math.round(m(D.goods[k].sell * mk(k)) * (1 + P().hb / 300)));
  /* شحال كتبيع ف ساعة: الهيبة والجماعة كيكبروها، وكل ساعة زايدة ف نفس النهار كتنقص الكليان */
  const speed = () => { const p = P(), g = D.gangOf(p), n = G.S.use.sellg || 0; return Math.max(1, Math.round((3 + p.hb / 14 + g.i * 1.5 + p.crew * .8) * [1, .9, .8, .65, .5, .35, .25, .2][Math.min(7, n)] * (G.night() ? 1.15 : 1))); };
  D.street = { points, stock, room, mk, price, worthOf, speed, best: p => Object.keys(p.gd).filter(k => p.gd[k] > 0).sort((a, b) => p.gd[b] - p.gd[a])[0] };
  const S$ = D.street, short = k => D.goods[k].w.split(' ')[0];
  const split = a => { const [k, q] = String(a == null ? '' : a).split(':'); return [D.goods[k] ? k : S$.best(P()), Math.max(0, Math.floor(+q || 0))]; };
  const off = (k, q) => { const p = P(), n = Math.min(q, p.gd[k] || 0); p.gd[k] = (p.gd[k] || 0) - n; if (p.gd[k] <= 0) delete p.gd[k]; return n; };

  A.buyg = { hid: 1, at: 'alley', raw: 1, quiet: 1, k: 'std', min: 30, n: a => { const [k, q] = String(a).split(':'); return 'شري ' + q + ' ' + short(k); }, d: 'من عند الموزع', cost: a => { const [k, q] = String(a).split(':'); return price(k) * q; }, can: (a, p) => { const [k, q] = String(a).split(':'), g = D.goods[k]; if (!g || !(+q > 0)) return 'قول شحال وشنو'; if (D.gangOf(p).i < g.rank) return 'خاصك رتبة: ' + NAME.deal[g.rank]; return stock(p) + +q > room(p) ? 'ما عندكش فين تخبي كثر من ' + room(p) : true; },
    run: (a, p, w, c) => { const [k, q0] = String(a).split(':'), g = D.goods[k], q = +q0; G.S.gs -= c; const d = G.S.dl; d['السلعة'] = (d['السلعة'] || 0) - c; fx({ heat: Math.min(4, g.risk * q * .03) }); if (chance(.03) && q > 4) { const l = Math.ceil(q * .3); p.gd[k] = (p.gd[k] || 0) + q - l; return { tone: 'bad', x: 'الموزع لعبها عليك: ' + l + ' مغشوشين. بقاو ليك ' + (q - l) + '.' }; } p.gd[k] = (p.gd[k] || 0) + q; return pick(['تلاقيتو ف گاراج، وحتى واحد ما قال السمية.', 'الصاك تبدل من يد ليد ف دقيقة.', 'خمسة دقايق ف القهوة، وكاس ديال أتاي.']) + ' السلعة دابا: ' + stock(p) + '.'; } };
  A.sellg = { hid: 1, at: 'alley', raw: 1, quiet: 1, k: 'std', min: 60, n: a => { const [k, q] = split(a); return k ? 'بيع ' + (q ? q + ' ' + short(k) : D.goods[k].n) : 'بيع السلعة'; }, d: 'ساعة ف الزنقة', can: (a, p) => { const [k] = split(a); return !k || !p.gd[k] ? 'ما عندكش السلعة. شريها هي اللولة' : true; },
    run: (a, p) => {
      const [k, q] = split(a), g = D.goods[k], cap = Math.max(1, Math.round(speed() * (k === 'coke' ? .5 : k === 'cig' ? 1.5 : 1))), n = off(k, Math.min(q || 1e9, cap)), v = gain('السلعة', worthOf(k) * n); G.S.gs += v; G.S.pl = 'street'; const r0 = D.gangOf(p).i; p.sold += n; fx({ heat: g.risk * n * .11, hb: .25 + n * .035, karma: -g.risk * .25, stress: 1.2, biz: .05 }); G.S.use.sellg = (G.S.use.sellg || 0);
      const r1 = D.gangOf(p); if (r1.i > r0) say('رتبة جديدة: ' + r1.n + ' 🕶️', 'good'); const risk = .045 + p.heat / 520 + g.risk * .014; if (chance(risk)) trouble(k);
      return pick(['الكليان كيجيو بوحدهم.', 'واحد كيعس وواحد كيبيع.', 'تصفيرة من راس الدرب: الطريق خاوية.', G.night() ? 'الليل طويل، والزنقة ما كتنعسش.' : 'الزنقة عامرة وحتى واحد ما كيشوف.']) + ' بعتي ' + n + ' وربحتي ' + cur(v) + '. بقا ليك ' + (p.gd[k] || 0) + '.';
    } };
  A.kit = { hid: 1, at: 'alley', raw: 1, quiet: 1, k: 'easy', min: 20, n: k => 'شري ' + D.kit[k].n, d: 'كيطلع الفرصة ف السرقة', cost: k => m(D.kit[k].p), can: (k, p) => p.kit.includes(k) ? 'عندك ديجا' : true, run: (k, p) => { p.kit.push(k); return D.kit[k].n + ' ولا ف الصاك ديالك.'; } };

  /* المشاكل ديال البيع */
  const trouble = k => { const p = P(), o = []; o.push(['g_cops', 2 + p.heat / 14], ['g_rob', 2], ['g_credit', 2], ['g_mother', 1]); if ((p.gd[k] || 0) >= 6) o.push(['g_big', 2.4]); if (p.hb > 20) o.push(['g_rival', 1.6]); let r = Math.random() * o.reduce((a, x) => a + x[1], 0); for (const [id, w] of o) { r -= w; if (r <= 0) return ask(id, { k, n: Math.min(p.gd[k] || 0, ri(6, 14)) }); } };
  const lose = f => { const p = P(); let n = 0; for (const k of Object.keys(p.gd)) n += off(k, Math.ceil(p.gd[k] * f)); return n; };
  E.g_cops = { t: 'البوليس!', x: 'صطافيط دارت ف راس الدرب والضو الزرق كيقرب. السلعة ف جيبك.', c: [
    ['هرب', () => { if (test('fit', 46, P().sk.stealth / 400)) { fx({ heat: 3, hb: 1.5 }); return 'ثلاثة ديال السطوحة وحيط. ما شدوكش.'; } const n = lose(1); fx({ heat: 9, health: -6 }); arrest(4 + Math.min(20, n / 4), 'بيع الممنوعات'); return 'طحتي ف الزنقة المسدودة، والسلعة ف يد البوليس.'; }],
    ['لوح السلعة', () => { const n = lose(.8); fx({ heat: -1 }); return 'البلاعة كلات ' + n + '. فتشوك وما لقاو والو.'; }],
    ['كمل عادي وهضر معاهم', () => { if (test('charm', 54)) { fx({ charm: .4, hb: 1 }); return '"السلام عليكم الشاف." دازو بلا ما يفتشو.'; } const n = lose(1); arrest(3 + Math.min(18, n / 4), 'بيع الممنوعات'); return 'الضابط شم الريحة قبل ما تكمل الهضرة.'; }]] };
  E.g_rob = { t: 'جوج غراب ف الظلام', x: 'واحد فيهم هز السكين: "حط السلعة والفلوس وسير بحالك."', c: [
    ['دابز', () => { if (test('combat', 40, P().crew * .04)) { fx({ hb: 5, combat: 1, health: -4 }); return 'الخبار دارت ف الحومة: هاد الواحد ما كيتقربش.'; } const n = lose(.6); fx({ health: -16, hb: -3 }); return 'خداو ' + n + ' وخلاو ليك جرح.'; }],
    ['عطيهم النص', () => { const n = lose(.5); fx({ hb: -3 }); return 'خداو ' + n + '. السلامة حسن من السلعة.'; }],
    ['عيط للجماعة', () => { const p = P(); fx({ cash: -Math.min(p.cash, m(120)), hb: 2 }); return 'ثلاثة ديال الموطورات ف جوج دقايق. الغراب ما بقاش ليهم الأثر.'; }, () => P().crew > 0 ? true : 'خاصك جماعة']] };
  E.g_credit = { t: 'كليان بلا فلوس', x: 'كليان قديم باغي شوية بالكريدي: "غدا نخلصك، راك كتعرفني."', c: [
    ['عطيه', c => { const p = P(), n = off(c.k, 2); if (!n) return 'حتى أنت ما بقا عندك والو.'; if (chance(.5 + p.hb / 250)) { const v = gain('السلعة', worthOf(c.k) * n * 1.3); G.S.gs += v; p.sold += n; fx({ hb: 1 }); return 'رجع من بعد ساعة وخلص بالزايد: ' + cur(v) + '.'; } fx({ hb: -2 }); return 'غدا ما جاش. ولا بعد غدا.'; }],
    ['لا، الفلوس هي اللولة', () => { fx({ hb: .8 }); return 'مشى كيسب، ولكن الناس عرفو القانون ديالك.'; }]] };
  E.g_mother = { t: 'أم ف راس الدرب', x: 'أم ديال واحد من الكليان شداتك من يدك: "ولدي كيضيع. عفاك ما تبيعوش ليه."', c: [
    ['وعدها', () => { fx({ karma: 7, hb: -1, happy: 1 }); return 'دعات معاك. هاد الليلة ما جاكش النعاس بالساهل، ولكن القلب خف.'; }],
    ['ماشي شغلي', () => { fx({ karma: -7, happy: -3 }); return 'العينين ديالها بقاو فيك الليل كامل.'; }]] };
  E.g_big = { t: 'طلبية كبيرة', x: c => 'واحد بطونوبيل كحلة بغا ' + c.n + ' ف دقة وحدة، وبثمن طالع. ما كتعرفوش.', c: [
    ['بيع ليه', c => { const p = P(), n = off(c.k, c.n); if (!n) return 'السلعة ما كافياش. الطونوبيل مشات.'; if (chance(.72 - p.heat / 220)) { const v = gain('السلعة', worthOf(c.k) * n * 1.25); G.S.gs += v; p.sold += n; fx({ hb: 3, heat: 2 }); return 'خلص كاش وبلا هضرة: ' + cur(v) + '.'; } arrest(5 + n / 3, 'بيع الممنوعات'); fx({ heat: 8 }); return 'الطونوبيل الكحلة طلعات ديال البوليس.'; }],
    ['سول عليه قبل', () => { if (test('smart', 46)) { fx({ smart: .3, heat: -2 }); return 'السمية عطات الريحة: بوليسي مخبي. ضربتي ليها الطريق.'; } return 'ملي رجعتي كان مشى عند واحد آخر.'; }],
    ['رفض', () => 'خليه يقلب فبلاصة أخرى. راسك حسن.']] };
  E.g_rival = { t: 'بياع آخر ف الزنقة ديالك', x: 'واحد جديد كيبيع ف نفس الدرب، وبثمن رخص.', c: [
    ['جري عليه', () => { if (test('combat', 46, P().crew * .05 + P().hb / 400)) { fx({ hb: 6, heat: 3, karma: -3 }); return 'الدرب رجع ديالك بوحدك.'; } fx({ health: -12, hb: -5, heat: 3 }); return 'ما كانش بوحدو. رجعتي للدار كتعرج.'; }],
    ['قسم معاه الزنقة', () => { fx({ hb: -1.5, charm: .5 }); return 'هو الصباح وأنت الليل. السلام حسن من القرطاس.'; }],
    ['جندو معاك', () => { const p = P(); if (p.crew >= 8) return 'الجماعة كاملة، وما كاينش البلاصة.'; if (test('charm', 48, p.hb / 300)) { p.crew++; fx({ hb: 3, cash: -Math.min(p.cash, m(300)) }); return 'ولا خدام معاك. الجماعة: ' + p.crew + '.'; } fx({ hb: -2 }); return 'ضحك ومشى. باقي كيبيع.'; }]] };

  /* كل نهار: الأثمنة كتبدل، والجماعة كتبيع وكتاخد حقها */
  D.daily = [(p, w, auto) => {
    const s = G.S; for (const k in D.goods) { mk(k); s.mk[k] = +cl(s.mk[k] + (1 - s.mk[k]) * .25 + rnd(-.12, .12), .62, 1.6).toFixed(2); } p.hb = cl(p.hb - (p.hb > 40 ? .12 : .04));
    if (G.jailed() || s.op) return; const me = auto && !p.job && !p.cos.length && p.sold > 0; if (me && stock(p) < 8 && p.cash > price('hash') * 12 + m(260)) { const c = price('hash') * 12; gain('السلعة', -c); s.gs -= c; p.gd.hash = (p.gd.hash || 0) + 12; } const own = me && stock(p) ? Math.round(speed() * 2.5) : 0, q = Math.min(stock(p), own + (p.crew && p.sold > 20 ? p.crew * 3 : 0)); if (q < 1) return;
    let left = q, v = 0, h = 0; while (left > 0) { const k = S$.best(p); if (!k) break; const n = off(k, left); left -= n; v += worthOf(k) * n * (own ? .86 : .7); h += D.goods[k].risk * n * .05; p.sold += n; } s.gs += gain('السلعة', v); fx({ heat: Math.min(2.5, h), hb: .1 });
  }];
  D.ach.push(['boss', 'رئيس المافيا', S => D.gangOf(S.p).i >= 4], ['seller', 'ألف بيعة', S => S.p.sold >= 1000]);
}
