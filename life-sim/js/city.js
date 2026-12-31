'use strict';
/* رسم المدينة والشخصيات بـ SVG. الألوان متغيرات CSS تتبدل مع وقت اليوم */
const City = (() => {
  const W = 1800, H = 600, GY = 505;
  const r = (x, y, w, h, c, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}" ${o}/>`;
  const pa = (d, c, o = '') => `<path d="${d}" class="${c}" ${o}/>`;
  const ci = (x, y, q, c) => `<circle cx="${x}" cy="${y}" r="${q}" class="${c}"/>`;
  const wins = (x, y, cols, rows, dx, dy, w = 9, h = 13, c = 'win') => { let s = ''; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) s += r(x + i * dx, y + j * dy, w, h, (i * 7 + j * 5 + cols) % 4 === 0 ? 'win2' : c, 'rx="1.5"'); return s; };
  const box = (x, y, w, h, c = 'wall') => r(x, y, w, h, c) + r(x + w * .68, y, w * .32, h, 'shade');
  const arch = (x, y, w, h, c = 'door') => pa(`M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z`, c);
  const dome = (x, y, q, c = 'dome') => pa(`M${x - q} ${y}C${x - q * 1.12} ${y - q * .8} ${x - q * .35} ${y - q * 1.1} ${x} ${y - q * 1.5}C${x + q * .35} ${y - q * 1.1} ${x + q * 1.12} ${y - q * .8} ${x + q} ${y}z`, c) + pa(`M${x + q * .3} ${y}C${x + q * .55} ${y - q * .7} ${x + q * .2} ${y - q * 1.1} ${x} ${y - q * 1.5}C${x + q * .35} ${y - q * 1.1} ${x + q * 1.12} ${y - q * .8} ${x + q} ${y}z`, 'dim');
  const palm = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + pa('M-3 0C-1-30-6-52 1-78L7-78C2-52 6-28 5 0z', 'trunk') + pa('M4-78C-18-100-40-92-48-72-34-82-16-82 4-78zM4-78C-10-108 6-124 22-120 10-108 8-94 4-78zM4-78C24-102 48-94 54-72 40-82 22-82 4-78zM4-78C-14-78-32-66-34-48-22-62-10-70 4-78zM4-78C22-78 40-66 42-46 28-62 16-70 4-78z', 'leaf') + '</g>';
  const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + r(-3, -26, 6, 26, 'trunk') + ci(0, -42, 24, 'leaf') + pa('M8-64a24 24 0 0 1 0 44a30 30 0 0 0 0-44z', 'leaf2') + '</g>';
  /* الأسماء طبقة عليا وحدها حتى لا يغطيها رصيف أو شجرة */
  const SHORT = { work: 'التوظيف', biz: 'الأعمال', intel: 'المخابرات', palace: 'القصر الرئاسي' };
  let tags = [];
  const spot = (id, x, y, art) => { const n = SHORT[id] || D.places[id].n.split(' و')[0]; const w = n.length * 10.2 + 30; tags.push(`<g class="tag" data-place="${id}" transform="translate(${x} ${y})"><rect x="${-w / 2}" y="-18" width="${w}" height="36" rx="18"/><text y="7" text-anchor="middle">${n}</text></g>`); return `<g class="spot" data-place="${id}" tabindex="0" role="button" aria-label="${D.places[id].n}">${art}</g>`; };

  function art() {
    tags = [];
    const far = []; for (let i = 0; i < 46; i++) { const h = 40 + ((i * 53) % 90), w = 26 + ((i * 17) % 22); far.push(r(i * 40 - 10, 372 - h, w, h + 40, 'far')); }
    return `
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s1"/><stop offset="1" class="s2"/></linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="w1"/><stop offset="1" class="w2"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <g class="stars">${Array.from({ length: 60 }, (_, i) => ci((i * 311) % W, (i * 97) % 230, i % 5 ? 1.4 : 2.4, 'star')).join('')}</g>
    <g class="sun"><circle r="74" class="halo"/><circle r="42" class="orb"/><path d="M-8-41a42 42 0 1 0 0 82a50 50 0 0 1 0-82z" class="cres"/></g>
    <g class="clouds">${[[210, 96, 1], [820, 62, .8], [1330, 120, 1.15]].map(([x, y, s]) => pa('M0 0c-24 0-28-26-6-30 2-24 38-30 48-10 16-14 42-2 36 16 26 0 26 24 4 24z', 'cloud', `transform="translate(${x} ${y}) scale(${s})"`)).join('')}</g>
    ${pa('M0 330C130 250 230 300 340 262S560 210 690 268 930 236 1060 250 1290 190 1420 250 1650 220 1800 280V430H0z', 'mount')}
    ${pa('M0 372C200 320 380 360 560 336S900 316 1100 344 1500 306 1800 346V460H0z', 'mount2')}
    <g>${far.join('')}</g>
    ${pa('M980 400C1100 330 1240 318 1420 322S1700 350 1800 336V520H980z', 'hill')}${pa('M1400 324C1560 330 1690 350 1800 338V520H1500C1480 440 1430 370 1400 324z', 'hill2')}

    ${/* صف خلفي على التل */''}
    ${spot('palace', 1452, 168, box(1330, 252, 244, 92) + r(1322, 244, 260, 10, 'trim') + [0, 1, 2, 3, 4, 5, 6].map(i => arch(1342 + i * 33, 276, 20, 60, 'door')).join('') + r(1412, 214, 80, 36, 'wall') + r(1466, 214, 26, 36, 'shade') + dome(1452, 214, 38) + r(1450.5, 128, 3, 32, 'pole') + pa('M1453 128l30 8-30 10z', 'flag') + r(1318, 344, 268, 10, 'trim') + palm(1306, 356, .72) + palm(1600, 358, .72))}
    ${spot('parl', 1196, 226, box(1110, 282, 172, 74) + pa('M1100 284L1196 246L1292 284z', 'trim') + pa('M1196 246L1292 284H1228z', 'dim') + [0, 1, 2, 3, 4, 5].map(i => r(1120 + i * 28, 294, 11, 62, 'trim')).join('') + r(1100, 354, 192, 9, 'trim'))}
    ${spot('intel', 1706, 192, pa('M1664 366V242l24-16h56l20 16v124z', 'glass') + pa('M1722 366V226h22l20 16v124z', 'dim') + [0, 1, 2, 3, 4, 5].map(i => r(1664, 254 + i * 18, 100, 4, 'line')).join('') + pa('M1700 226l4-26 4 26', 'mast') + ci(1704, 214, 4, 'blip'))}
    ${spot('uni', 862, 206, box(770, 268, 184, 110) + r(838, 226, 48, 152, 'wall') + r(870, 226, 16, 152, 'shade') + dome(862, 226, 26, 'dome2') + ci(862, 252, 11, 'clock') + pa('M862 246v6h5', 'hand') + wins(784, 286, 3, 3, 18, 28, 10, 18) + wins(894, 286, 3, 3, 18, 28, 10, 18) + arch(849, 326, 26, 52))}

    ${r(0, 420, W, 90, 'ground')}
    ${pa('M0 452C70 446 180 452 250 470L262 510H0z', 'sand')}

    ${/* الصف الأمامي */''}
    ${spot('port', 120, 506, `<rect x="0" y="456" width="244" height="60" fill="url(#sea)"/>` + r(86, 300, 26, 160, 'wall') + r(102, 300, 10, 160, 'shade') + pa('M70 300l8-30h42l8 30z', 'glass') + r(66, 296, 66, 7, 'trim') + pa('M22 398l12-6 60 4 28-22 10 2-16 24 30 6v6l-116 2z', 'plane', 'transform="translate(96 -150) rotate(-14 80 390)"') + pa('M20 444h118l-16 28H36z', 'hull') + r(56, 424, 44, 20, 'wall') + r(86, 414, 9, 12, 'flag'))}
    ${spot('alley', 318, 506, [[262, 372, 52, 'mud'], [306, 336, 46, 'mud2'], [346, 384, 48, 'mud']].map(([x, y, w, c]) => r(x, y, w, 460 - y + 26, c) + r(x + w * .7, y, w * .3, 486 - y, 'dim') + r(x - 3, y - 6, w + 6, 8, 'mud2')).join('') + arch(276, 432, 24, 54, 'dark') + arch(358, 440, 22, 46, 'dark') + wins(316, 356, 2, 3, 18, 24, 8, 12, 'win3') + pa('M262 392Q310 412 346 396', 'rope') + r(280, 398, 12, 14, 'flag') + r(300, 402, 12, 14, 'cloth'))}
    ${spot('souq', 484, 506, r(408, 404, 156, 82, 'wall') + r(520, 404, 44, 82, 'shade') + [0, 1, 2, 3].map(i => pa(`M${404 + i * 41} 424l6-24h30l6 24q-10.500 12-21 0t-21 0z`, i % 2 ? 'flag' : 'cloth')).join('') + [0, 1, 2, 3].map(i => arch(412 + i * 39, 442, 28, 44, 'dark')).join('') + [416, 432, 456, 472, 496, 512, 536, 552].map((x, i) => ci(x, 482, 7, ['flag', 'fruit', 'leaf'][i % 3])).join(''))}
    ${spot('mosque', 646, 506, r(586, 408, 124, 78, 'wall') + r(676, 408, 34, 78, 'shade') + dome(648, 408, 42) + r(646.5, 326, 3, 20, 'pole') + r(716, 296, 22, 190, 'wall') + r(730, 296, 8, 190, 'shade') + r(710, 336, 34, 7, 'trim') + r(710, 392, 34, 7, 'trim') + dome(727, 296, 13) + [0, 1, 2].map(i => arch(598 + i * 38, 440, 26, 46, 'door')).join(''))}
    ${spot('home', 812, 506, r(764, 424, 100, 62, 'wall') + r(834, 424, 30, 62, 'shade') + pa('M752 428L814 384L876 428z', 'roof') + pa('M814 384L876 428H836z', 'dim') + r(842, 388, 12, 24, 'trim') + arch(802, 446, 24, 40, 'door') + r(774, 440, 18, 18, 'win') + r(838, 440, 18, 18, 'win') + tree(748, 488, .8))}
    ${spot('cafe', 936, 506, r(888, 414, 98, 72, 'cafe') + r(956, 414, 30, 72, 'dim') + pa('M880 440h114l-8-20H888z', 'cloth') + [0, 1, 2].map(i => pa(`M${896 + i * 34} 440l3-20h14l3 20z`, 'trim')).join('') + r(898, 448, 34, 26, 'win') + arch(946, 446, 24, 40, 'dark') + pa('M922 392h26v10a13 13 0 0 1-26 0zM948 394h6a5 5 0 0 1 0 10h-7', 'cup'))}
    ${spot('gym', 1048, 506, pa('M1002 486v-54q46-34 92 0v54z', 'dome2') + pa('M1064 418q16 4 30 14v54h-30z', 'dim') + r(1014, 444, 68, 22, 'win') + pa('M1024 428h48M1028 420v16M1068 420v16M1022 423v10M1074 423v10', 'bar') + arch(1036, 462, 24, 24, 'dark'))}
    ${spot('hosp', 1160, 506, box(1108, 374, 104, 112) + r(1138, 384, 32, 32, 'flag') + pa('M1150 390h8v6h6v8h-6v6h-8v-6h-6v-8h6z', 'plus') + wins(1118, 426, 5, 2, 18, 20, 10, 11) + r(1144, 466, 26, 20, 'glass'))}
    ${spot('work', 1284, 506, box(1236, 396, 92, 90) + r(1230, 390, 104, 8, 'trim') + wins(1246, 408, 4, 2, 21, 24, 12, 14) + r(1246, 456, 72, 9, 'cloth') + r(1270, 466, 26, 20, 'glass'))}
    ${spot('biz', 1402, 506, pa('M1360 486V292l46-26v220z', 'glass') + pa('M1406 486V266l36 22v198z', 'glass2') + Array.from({ length: 9 }, (_, i) => r(1360, 306 + i * 20, 82, 3, 'line')).join('') + wins(1366, 312, 3, 8, 14, 20, 8, 11) + r(1404, 236, 3, 32, 'pole'))}
    ${spot('bank', 1508, 506, r(1462, 420, 94, 66, 'wall') + pa('M1454 422L1509 390L1564 422z', 'trim') + pa('M1509 390L1564 422H1530z', 'dim') + [0, 1, 2, 3, 4].map(i => r(1469 + i * 18, 428, 9, 52, 'shade')).join('') + r(1456, 480, 106, 7, 'trim') + ci(1509, 411, 7, 'coin'))}
    ${spot('market', 1622, 506, box(1580, 372, 84, 114, 'cobalt') + r(1588, 384, 68, 34, 'screen') + pa('M1593 410l12-9 10 5 13-15 10 6 13-11', 'tick') + wins(1590, 428, 4, 2, 17, 18, 9, 10) + r(1610, 466, 24, 20, 'glass'))}
    ${spot('court', 1732, 506, box(1686, 398, 92, 88, 'stone') + pa('M1678 400h108l-12-16h-84z', 'trim') + r(1722, 408, 20, 22, 'cobalt') + pa('M1732 411l6 3v6q0 6-6 8-6-2-6-8v-6z', 'coin') + [0, 1, 2, 3].map(i => r(1694 + (i > 1 ? 14 : 0) + i * 17, 440, 9, 20, 'bars')).join('') + arch(1721, 452, 22, 34, 'dark'))}

    ${r(0, 486, W, 114, 'pave')}${r(0, 528, W, 56, 'road')}${Array.from({ length: 24 }, (_, i) => r(i * 78 + 8, 554, 38, 4, 'dash')).join('')}
    ${palm(238, 496, .9)}${palm(566, 496, .8)}${tree(1098, 494, .7)}${palm(1344, 496, .9)}${palm(1450, 496, .7)}${tree(1672, 494, .7)}
    <g class="car c1">${car('flag')}</g><g class="car c2">${car('dome')}</g><g class="car c3">${car('coin')}</g>
    <g aria-hidden="true">${tags.join('')}</g>`;
  }
  const car = c => pa('M0 0q2-13 14-14l12-12h32l14 12q16 2 18 14v6H0z', c) + pa('M30-23h11v9H20zM45-23h11l10 9H45z', 'win') + ci(20, 6, 8, 'dark') + ci(70, 6, 8, 'dark') + ci(20, 6, 3, 'trim') + ci(70, 6, 3, 'trim') + r(0, -6, 5, 5, 'lamp') + r(86, -6, 5, 5, 'lamp');
  const scene = (phase, f = .3) => `<svg class="city ${phase}" viewBox="0 0 ${W} ${H}" style="--sx:${Math.round(160 + f * 1480)}px;--sy:${Math.round(250 - Math.sin(Math.PI * Math.min(1, Math.max(0, f * .92 + .06))) * 170)}px" role="group" aria-label="خريطة المدينة">${art()}</svg>`;
  const phase = f => f < .22 ? 'dawn' : f < .6 ? 'day' : f < .85 ? 'dusk' : 'night';

  /* شخصية: look = الزي، seed = الملامح */
  function face(o) {
    const s = o.seed || 0, f = o.sex === 'f', a = o.age || 25; const skin = [['#f1c9a5', '#dca67e'], ['#e0aa7d', '#c48a5c'], ['#c68a5b', '#a56d42'], ['#8f5b3a', '#734527']][s % 4]; const hair = a > 62 ? '#e4e4ea' : a > 48 ? '#8d8a92' : ['#231a1c', '#3b2620', '#5d3a24', '#17161c'][(s >> 2) % 4]; const beard = !f && (s >> 4) % 3 === 0 && !['thief', 'cop'].includes(o.look);
    const L = { civ: ['#1ba39c', '#137a78'], suit: ['#26406f', '#192c50'], thief: ['#2b2d3a', '#1b1c26'], spy: ['#8a7556', '#6b5940'], pres: ['#16284e', '#0e1a35'], cop: ['#2f5fb0', '#204483'], star: ['#ef5b7b', '#c93c5e'], jail: ['#f08a3c', '#cc6c22'] }[o.look] || ['#1ba39c', '#137a78'];
    const bg = { civ: '#ffd166', suit: '#9fd8e8', thief: '#6c5b8f', spy: '#c9d6df', pres: '#f4a6a0', cop: '#ffe3a3', star: '#8ce0d2', jail: '#b9bec9' }[o.look] || '#ffd166'; const id = 'f' + (o.id || Math.random().toString(36).slice(2, 7));
    const tie = ['suit', 'pres'].includes(o.look);
    return `<svg class="face" viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="${id}"><rect width="120" height="120" rx="18"/></clipPath></defs><g clip-path="url(#${id})"><rect width="120" height="120" fill="${bg}"/><circle cx="92" cy="30" r="46" fill="#fff" opacity=".22"/>
    ${f && o.look !== 'thief' ? `<path d="M30 50Q28 14 60 14T90 50Q94 82 86 96H34Q26 82 30 50z" fill="${hair}"/>` : ''}
    <path d="M12 124Q14 90 44 86H76Q106 90 108 124z" fill="${L[0]}"/><path d="M76 86Q106 90 108 124H82z" fill="${L[1]}"/>
    <path d="M49 72h22v18q-11 10-22 0z" fill="${skin[1]}"/>
    ${tie ? `<path d="M46 86L60 104 74 86 68 84 60 90 52 84z" fill="#fff"/><path d="M57 93h6l4 27H53z" fill="${o.look === 'pres' ? '#d3224b' : '#1ba39c'}"/>` : ''}
    ${o.look === 'pres' ? '<path d="M24 92L40 88 96 124H70z" fill="#d3224b"/><path d="M31 90L36 89 84 124H76z" fill="#fff"/>' : ''}
    ${o.look === 'cop' ? '<path d="M78 98l7 3v6q0 6-7 9-7-3-7-9v-6z" fill="#ffd166"/><path d="M48 87l12 9 12-9-4 14h-16z" fill="#fff"/>' : ''}
    ${o.look === 'spy' ? '<path d="M40 88L58 112 60 124H34zM80 88L62 112 60 124H86z" fill="#6b5940"/><path d="M50 88l10 8 10-8v8l-10 12-10-12z" fill="#fff"/>' : ''}
    ${o.look === 'jail' ? '<path d="M14 104h92v8H14z" fill="#fff" opacity=".7"/>' : ''}${o.look === 'thief' ? '<path d="M40 86q20 14 40 0l2 10q-22 14-44 0z" fill="#d3224b"/>' : ''}
    <ellipse cx="38" cy="54" rx="5" ry="7" fill="${skin[1]}"/><ellipse cx="82" cy="54" rx="5" ry="7" fill="${skin[1]}"/>
    <path d="M38 46Q38 24 60 24T82 46V56Q82 80 60 82 38 80 38 56z" fill="${skin[0]}"/><path d="M68 25Q82 30 82 46V56Q82 78 62 82 74 70 74 52 74 36 68 25z" fill="${skin[1]}" opacity=".55"/>
    ${beard ? `<path d="M38 58Q40 84 60 85 80 84 82 58 78 68 70 67 60 63 50 67 42 68 38 58z" fill="${hair}"/>` : ''}
    ${o.look === 'thief' ? `<path d="M36 44Q34 14 60 14T84 44L82 50H38z" fill="#1b1c26"/><path d="M35 40h50v9H35z" fill="#383b4d"/><path d="M38 51h44v11q-11 5-17-2h-10q-6 7-17 2z" fill="#1b1c26"/>` : o.look === 'spy' ? `<path d="M40 34Q42 12 60 12T80 34z" fill="#5b4c37"/><path d="M40 28h40v7H40z" fill="#2b2419"/><path d="M22 36Q60 24 98 36 60 46 22 36z" fill="#6b5940"/>` : o.look === 'cop' ? `<path d="M34 34Q36 14 60 14T86 34z" fill="#204483"/><path d="M36 34h48q-4 10-24 10T36 34z" fill="#14264a"/><circle cx="60" cy="24" r="5" fill="#ffd166"/>` : f ? `<path d="M36 52Q34 22 60 20 86 22 84 52 80 38 66 32 48 36 36 52z" fill="${hair}"/>` : (s >> 3) % 2 ? `<path d="M36 46Q32 18 60 17T84 46Q80 34 72 33 52 36 44 32 38 38 36 46z" fill="${hair}"/>` : `<path d="M37 44Q34 20 56 18 82 14 84 42 80 32 60 32T37 44z" fill="${hair}"/>`}
    ${o.look === 'spy' ? '<path d="M41 50h16v5q-1 7-8 7t-8-7zM63 50h16v5q-1 7-8 7t-8-7zM57 51h6v3h-6z" fill="#17161c"/>' : `<ellipse cx="50" cy="55" rx="3" ry="${o.look === 'thief' ? 2.6 : 3.8}" fill="${o.look === 'thief' ? '#fff' : '#221a1c'}"/><ellipse cx="70" cy="55" rx="3" ry="${o.look === 'thief' ? 2.6 : 3.8}" fill="${o.look === 'thief' ? '#fff' : '#221a1c'}"/>${o.look === 'thief' ? '' : `<path d="M44 48q6-4 11 0M65 48q6-4 11 0" stroke="${hair}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`}`}
    ${o.look === 'star' ? '<path d="M34 54V44Q36 18 60 18T86 44V54" stroke="#17161c" stroke-width="5" fill="none"/><rect x="29" y="46" width="11" height="19" rx="5" fill="#d3224b"/><rect x="80" y="46" width="11" height="19" rx="5" fill="#d3224b"/>' : ''}
    <path d="M${o.mood < 35 ? '52 73q8-5 16 0' : '52 70q8 7 16 0'}" stroke="${beard ? '#fff' : '#9c3b3b'}" stroke-width="2.6" fill="none" stroke-linecap="round"/>${a > 55 ? `<path d="M44 63q2 3 1 6M76 63q-2 3-1 6" stroke="${skin[1]}" stroke-width="2" fill="none"/>` : ''}</g></svg>`;
  }
  return { scene, phase, face };
})();
