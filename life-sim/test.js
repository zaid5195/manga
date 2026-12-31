/* اختبار بلا واجهة: يلعب آلاف الأشهر بقرارات عشوائية ويتأكد أن الأرقام سليمة. التشغيل: node test.js [الأدوار] [عدد الأعمار لكل دور] */
const fs = require('fs'), vm = require('vm'), path = require('path');
vm.runInThisContext(['data', 'engine', 'events', 'actions'].map(f => fs.readFileSync(path.join(__dirname, 'js', f + '.js'), 'utf8')).join('\n;') + ';globalThis.D=D;globalThis.G=G;');
const pick = a => a[Math.floor(Math.random() * a.length)];
const hid = {
  apply: () => pick(Object.keys(D.careers)), case: () => pick(Object.keys(D.ops).filter(k => D.ops[k].k === 'case')), enroll: () => pick(Object.keys(D.majors)), course: () => pick(Object.keys(D.skills)),
  found: () => pick(Object.keys(D.biz)), loan: () => Math.round(G.limit() * .5), repay: () => .5, deposit: () => .5, withdraw: () => .5, tradeB: () => pick(Object.keys(D.assets)) + ':0.25', tradeS: () => pick(Object.keys(D.assets)) + ':1',
  rent: () => pick([0, 1, 2]), buyhome: () => pick([1, 2, 3]) + ':' + pick(['m', 'c']), buycar: () => pick([0, 1, 2, 3]), crime: () => pick(Object.keys(D.crimes)), heist: () => pick(Object.keys(D.ops).filter(k => D.ops[k].k === 'heist')), mission: () => pick(Object.keys(D.ops).filter(k => D.ops[k].k === 'spy')),
  join: () => pick([0, 1, 2, 3]), run: () => pick(Object.keys(D.offices)), law: () => pick(Object.keys(D.laws)), dip: () => pick(['summit', 'trade', 'ally', 'aid', 'sanc', 'war']) + ':' + pick(D.nations).id
};
const bad = (o, p = 'S') => { for (const k in o) { const v = o[k]; if (typeof v === 'number' && !isFinite(v)) throw Error('رقم غير سليم في ' + p + '.' + k); if (v && typeof v === 'object') bad(v, p + '.' + k); } };
function drain() { let n = 0; while (G.S.queue.length || G.S.op) { if (++n > 200) throw Error('حلقة أحداث'); if (G.S.op) { if (G.S.op.end) G.opClose(); else G.opChoose(pick([0, 1, 2]), 0); continue; } const v = G.view(); if (!v.t || !v.x) throw Error('حدث ناقص'); if (/undefined|NaN|\[object/.test(v.t + v.x)) throw Error('نص معطوب: ' + v.x); const ok = v.c.filter(c => c[2] === undefined || c[2] === true); const c = pick(ok); const r = G.choose(c[1] || 0); if (r && /undefined|NaN|\[object/.test(r.x)) throw Error('نص معطوب: ' + r.x); } }
module.exports = { drain, bad, pick, hid };
if (require.main === module) {
  const go = (k, a) => { if (k && !G.S.queue.length && !G.S.op && G.can(k, a) === true) { G.act(k, a); used[k] = (used[k] || 0) + 1; } };
  const used = {}, evs = {}, out = {}; const ask0 = D.ev; let months = 0;
  const N = +process.argv[3] || 12, roles = process.argv[2] ? process.argv[2].split(',') : Object.keys(D.roles);
  for (const role of roles) for (let i = 0; i < N; i++) {
    G.start({ role, sex: pick(['m', 'f']) }); let mo = 0;
    while (G.S.p.alive && mo < 900) {
      for (let a = 0; a < 7 && G.S.p.alive; a++) { drain(); const ids = Object.keys(D.act).filter(k => { const A = D.act[k]; if (G.jailed() ? A.at !== 'jail' : A.at === 'jail') return false; return A.hid ? !!hid[k] : !A.show || A.show(G.S.p, G.S.w); }); const id = pick(ids); if (D.act[id].danger && Math.random() < .93) continue; let arg = hid[id] ? hid[id]() : undefined; if (G.can(id, arg) !== true) { continue; } const r = G.act(id, arg); used[id] = (used[id] || 0) + 1; if (r && r.x && /undefined|NaN|\[object/.test(r.x)) throw Error(id + ': ' + r.x); }
      for (const c of G.S.p.cos) { const k = pick(['c_q', 'c_b', 'c_n', 'c_m', 'c_e', 'c_ipo', 'c_sell', '']); if (k && k !== 'c_sell' && !G.S.queue.length && G.can(k, c.id) === true) { G.act(k, c.id); used[k] = (used[k] || 0) + 1; } }
      const x = pick(G.S.p.people.filter(y => y.alive)); if (x && !G.jailed()) { const k = pick(['p_talk', 'p_gift', 'p_money', 'p_talk', 'p_gift', 'p_cut']); go(k, x.id); }
      { const p = G.S.p, h = pick(p.props), c = pick(p.cos); if (h && !G.jailed()) go(pick(['livein', 'sellhome', '']), h.id); if (p.cars.length > 2) go('sellcar', pick(p.cars)); if (c) { go('c_p', c.id + ':' + pick([0, 1, 2])); if (Math.random() < .02) go('c_sell', c.id); } if (G.isPres() && G.S.w.war) { go('warst', pick([0, 1, 2])); if (Math.random() < .2) go('peace'); } }
      drain(); G.S.queue.forEach(q => evs[q.id] = 1); G.month(); G.S.queue.forEach(q => evs[q.id] = (evs[q.id] || 0) + 1); drain(); mo++; months++; if (mo % 6 === 0) { G.title(); bad(G.S); }
      if (!G.S.p.alive && G.heirs().length && Math.random() < .5 && G.S.gen < 4) { G.inherit(G.heirs()[0].id); }
    }
    const o = out[role] = out[role] || { age: 0, worth: [], jail: 0 }; o.age += Math.floor(G.S.p.age / 12) / N; o.worth.push(G.S.over ? G.S.over.worth : G.worth()); o.jail += G.S.p.record.length;
  }
  for (const r in out) { out[r].worth.sort((a, b) => a - b); console.log(r.padEnd(10), 'متوسط العمر', out[r].age.toFixed(0), '| وسيط الثروة', out[r].worth[N >> 1].toLocaleString(), '| أعلى', out[r].worth[N - 1].toLocaleString(), '| أحكام', out[r].jail); }
  console.log('أشهر:', months, '| أفعال لم تُستخدم:', Object.keys(D.act).filter(k => !used[k]).join(' ') || '-', '| أحداث لم تظهر:', Object.keys(D.ev).filter(k => !evs[k]).join(' ') || '-');
}
