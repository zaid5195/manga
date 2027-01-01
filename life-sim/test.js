/* اختبار بلا واجهة: كيلعب آلاف الأيام بقرارات عشوائية وكيتأكد بلي الأرقام سليمة. التشغيل: node test.js [الأدوار] [عدد الأعمار لكل دور] */
const fs = require('fs'), vm = require('vm'), path = require('path');
vm.runInThisContext(['data', 'engine', 'events', 'actions', 'street'].map(f => fs.readFileSync(path.join(__dirname, 'js', f + '.js'), 'utf8')).join('\n;') + ';globalThis.D=D;globalThis.G=G;');
const pick = a => a[Math.floor(Math.random() * a.length)];
const hid = {
  apply: () => pick(Object.keys(D.careers)), case: () => pick(Object.keys(D.ops).filter(k => D.ops[k].k === 'case')), enroll: () => pick(Object.keys(D.majors)), course: () => pick(Object.keys(D.skills)),
  found: () => pick(Object.keys(D.biz)), loan: () => Math.round(G.limit() * .5), repay: () => .5, deposit: () => .5, withdraw: () => .5, tradeB: () => pick(Object.keys(D.assets)) + ':0.25', tradeS: () => pick(Object.keys(D.assets)) + ':1',
  rent: () => pick([0, 1, 2]), buyhome: () => pick([1, 2, 3]) + ':' + pick(['m', 'c']), buycar: () => pick([0, 1, 2, 3]), crime: () => pick(Object.keys(D.crimes)), heist: () => pick(Object.keys(D.ops).filter(k => D.ops[k].k === 'heist')), mission: () => pick(Object.keys(D.ops).filter(k => D.ops[k].k === 'spy')),
  join: () => pick([0, 1, 2, 3]), run: () => pick(Object.keys(D.offices)), law: () => pick(Object.keys(D.laws)), dip: () => pick(['summit', 'trade', 'ally', 'aid', 'sanc', 'war']) + ':' + pick(D.nations).id,
  work: () => pick([1, 2, 4, 8]), wait: () => pick([1, 2]), buyg: () => pick(Object.keys(D.goods)) + ':' + pick([1, 5, 20]), sellg: () => pick([undefined, 'hash', 'hash:3']), kit: () => pick(Object.keys(D.kit))
};
const bad = (o, p = 'S') => { for (const k in o) { const v = o[k]; if (typeof v === 'number' && !isFinite(v)) throw Error('رقم غير سليم في ' + p + '.' + k); if (v && typeof v === 'object') bad(v, p + '.' + k); } };
const txt = (x, w) => { if (x && /undefined|NaN|\[object/.test(x)) throw Error(w + ': نص معطوب: ' + x); };
const evs = {};
function drain() { let n = 0; while (G.S.queue.length || G.S.op) { G.S.queue.forEach(q => evs[q.id] = 1); if (++n > 200) throw Error('حلقة أحداث'); if (G.S.op) { if (G.S.op.end) G.opClose(); else G.opChoose(pick([0, 1, 2]), 0); continue; } const v = G.view(); if (!v) continue; if (!v.t || !v.x) throw Error('حدث ناقص'); txt(v.t + v.x, 'حدث'); const ok = v.c.filter(c => c[2] === undefined || c[2] === true); const c = pick(ok); const r = G.choose(c[1] || 0); txt(r && r.x, 'جواب'); } }
module.exports = { drain, bad, pick, hid, txt };
if (require.main === module) {
  const used = {}, out = {}; let months = 0, days = 0;
  const go = (k, a) => { if (!k || G.S.queue.length || G.S.op || !G.S.p.alive || G.can(k, a) !== true) return; const d = G.S.d * 1440 + G.S.min, r = G.act(k, a); if (G.S.d * 1440 + G.S.min < d) throw Error('الوقت رجع اللور: ' + k); used[k] = (used[k] || 0) + 1; txt(r && r.x, k); txt(r && r.t, k); return r; };
  const N = +process.argv[3] || 12, roles = process.argv[2] ? process.argv[2].split(',') : Object.keys(D.roles);
  for (const role of roles) for (let i = 0; i < N; i++) {
    G.start({ role, sex: pick(['m', 'f']), age: Math.random() < .5 ? 18 + Math.floor(Math.random() * 52) : undefined }); let n = 0;
    while (G.S.p.alive && n++ < 2600) {
      /* نهار باللعب: كول ونعس وشي أفعال */
      const d0 = G.S.d;
      for (let a = 0; a < 16 && G.S.p.alive && G.S.d === d0; a++) {
        drain(); if (!G.S.p.alive) break; const p = G.S.p, j = G.jailed(); if (!j && p.food < 40) go('eat'); if (p.en < 15 || G.S.min > 1320) { go(j ? 'j_sleep' : 'sleep'); continue; }
        const ids = Object.keys(D.act).filter(k => { const A = D.act[k]; if (j ? A.at !== 'jail' : A.at === 'jail') return false; return A.hid ? !!hid[k] : !A.show || A.show(p, G.S.w); }); const id = pick(ids); if (D.act[id].danger && Math.random() < .97) continue; go(id, hid[id] ? hid[id]() : undefined);
        const c = pick(p.cos), x = pick(p.people.filter(y => y.alive)), h = pick(p.props); if (c && Math.random() < .4) go(pick(['c_q', 'c_b', 'c_n', 'c_m', 'c_e', 'c_ipo']), c.id); if (c && Math.random() < .004) go('c_sell', c.id); if (c && p.cos.includes(c) && Math.random() < .1) go('c_p', c.id + ':' + pick([0, 1, 2]));
        if (x && !G.jailed() && Math.random() < .4) go(pick(['p_talk', 'p_gift', 'p_money', 'p_talk', 'p_gift', Math.random() < .1 ? 'p_cut' : '']), x.id); if (h && !G.jailed() && Math.random() < .1) go(pick(['livein', 'sellhome']), h.id); if (p.cars.length > 2) go('sellcar', pick(p.cars)); if (G.isPres() && G.S.w.war && Math.random() < .2) { go('warst', pick([0, 1, 2])); go('peace'); }
      }
      /* ومن بعد: دوز شوية ديال الوقت */
      for (let k = pick([0, 1, 1, 3, 6]); k > 0 && G.S.p.alive; k--) { drain(); const t = G.S.t; G.skip(pick([1, 7, 'month', 'month', 'month'])); months += G.S.t - t; }
      drain(); G.S.sys.length = 0; if (n % 9 === 0) { G.title(); bad(G.S); if (G.S.day < 1 || G.S.day > 30 || G.S.min < 0 || G.S.min >= 1440) throw Error('ساعة خارج الحد'); }
      if (!G.S.p.alive && G.heirs().length && Math.random() < .5 && G.S.gen < 4) G.inherit(G.heirs()[0].id);
    }
    days += G.S.d; const o = out[role] = out[role] || { age: 0, worth: [], jail: 0, why: {} }; o.age += Math.floor(G.S.p.age / 12) / N; o.worth.push(G.S.over ? G.S.over.worth : G.worth()); o.jail += G.S.p.record.length; if (G.S.over) o.why[G.S.over.why] = (o.why[G.S.over.why] || 0) + 1;
  }
  for (const r in out) { out[r].worth.sort((a, b) => a - b); console.log(r.padEnd(10), 'متوسط العمر', out[r].age.toFixed(0), '| وسيط الثروة', out[r].worth[N >> 1].toLocaleString(), '| أعلى', out[r].worth[N - 1].toLocaleString(), '| أحكام', out[r].jail, JSON.stringify(out[r].why)); }
  console.log('أيام:', days, '| شهور:', months, '| أفعال لم تُستخدم:', Object.keys(D.act).filter(k => !used[k]).join(' ') || '-', '| أحداث لم تظهر:', Object.keys(D.ev).filter(k => !evs[k]).join(' ') || '-');
}
