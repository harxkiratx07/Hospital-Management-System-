// Generates every image used by the site into public/assets (original SVG illustrations, no downloads needed).
// Run:  node scripts/generate-assets.mjs      (already run once; the output is committed in public/assets)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets');
const save = (rel, svg) => { const p = join(OUT, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, svg.trim() + '\n'); };
const svg = (w, h, body, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" role="img">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
const grad = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const cross = (x, y, s, c, o = 1) => `<g opacity="${o}" fill="${c}"><rect x="${x - s / 6}" y="${y - s / 2}" width="${s / 3}" height="${s}" rx="${s / 14}"/><rect x="${x - s / 2}" y="${y - s / 6}" width="${s}" height="${s / 3}" rx="${s / 14}"/></g>`;

/* ---------------------------------------------------------------- HOSPITAL BUILDING */
function building() {
  let win = '';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) {
    if (c === 4 || c === 5) continue;
    const lit = (r * 7 + c * 3) % 5 === 0;
    win += `<rect x="${330 + c * 54}" y="${150 + r * 66}" width="34" height="42" rx="4" fill="${lit ? '#ffe9a8' : '#cfe9f2'}" stroke="#7fb4c6" stroke-width="2"/>`;
  }
  const body = `
  <rect width="1200" height="700" fill="url(#sky)"/>
  <circle cx="1020" cy="120" r="60" fill="#fff6d6" opacity=".9"/><circle cx="1020" cy="120" r="95" fill="#fff6d6" opacity=".25"/>
  <g fill="#fff" opacity=".9"><ellipse cx="220" cy="110" rx="90" ry="26"/><ellipse cx="280" cy="95" rx="60" ry="24"/><ellipse cx="820" cy="170" rx="80" ry="22"/><ellipse cx="880" cy="155" rx="50" ry="20"/></g>
  <path d="M0 560 Q300 520 600 548 T1200 540 V700 H0Z" fill="#9ed7b6"/>
  <rect x="300" y="110" width="600" height="420" rx="10" fill="url(#wall)"/>
  <rect x="260" y="250" width="70" height="280" fill="#e3eef2"/><rect x="870" y="250" width="70" height="280" fill="#e3eef2"/>
  <rect x="300" y="110" width="600" height="26" fill="#0a6c74"/>
  ${win}
  <rect x="520" y="60" width="160" height="70" rx="8" fill="#0a6c74"/>${cross(600, 95, 44, '#fff')}
  <rect x="470" y="380" width="260" height="150" fill="#bfe0ea"/>
  <rect x="480" y="392" width="116" height="138" fill="#8fc7d8" stroke="#fff" stroke-width="5"/><rect x="604" y="392" width="116" height="138" fill="#8fc7d8" stroke="#fff" stroke-width="5"/>
  <rect x="446" y="350" width="308" height="26" rx="6" fill="#0a6c74"/>
  <rect x="446" y="530" width="308" height="14" fill="#cdd8de"/><rect x="420" y="544" width="360" height="12" fill="#b7c4cb"/>
  <rect x="0" y="556" width="1200" height="144" fill="#6b7f89"/><rect x="0" y="556" width="1200" height="10" fill="#8ea0a9"/>
  <g fill="#fff" opacity=".85"><rect x="90" y="640" width="90" height="8" rx="3"/><rect x="300" y="640" width="90" height="8" rx="3"/><rect x="510" y="640" width="90" height="8" rx="3"/><rect x="720" y="640" width="90" height="8" rx="3"/><rect x="930" y="640" width="90" height="8" rx="3"/></g>
  <g transform="translate(900 575)"><rect width="190" height="72" rx="10" fill="#fff"/><rect x="118" y="-18" width="72" height="40" rx="8" fill="#fff"/><rect x="128" y="-10" width="52" height="22" rx="4" fill="#bfe0ea"/>
    <rect y="30" width="190" height="10" fill="#e5483f"/>${cross(52, 28, 30, '#e5483f')}<circle cx="44" cy="76" r="14" fill="#2b3a42"/><circle cx="148" cy="76" r="14" fill="#2b3a42"/><circle cx="44" cy="76" r="6" fill="#aab6bc"/><circle cx="148" cy="76" r="6" fill="#aab6bc"/><rect x="136" y="-28" width="26" height="8" rx="3" fill="#e5483f"/></g>
  ${[110, 190, 1010, 1100].map((x, i) => `<g transform="translate(${x} 470)"><rect x="-6" y="40" width="12" height="60" fill="#7a5a3a"/><circle cx="0" cy="20" r="${44 - (i % 2) * 8}" fill="#3f9c68"/><circle cx="-18" cy="40" r="26" fill="#4cb27a"/><circle cx="20" cy="42" r="24" fill="#4cb27a"/></g>`).join('')}
  <g fill="#e8527a"><circle cx="360" cy="560" r="8"/><circle cx="388" cy="566" r="7"/><circle cx="820" cy="562" r="8"/><circle cx="848" cy="568" r="7"/></g>`;
  return svg(1200, 700, body, grad('sky', '#8fd3f4', '#e6f6ff') + grad('wall', '#ffffff', '#e7f1f5'));
}

/* ---------------------------------------------------------------- RECEPTION */
function reception() {
  const body = `
  <rect width="1200" height="700" fill="#eaf4f6"/><rect y="470" width="1200" height="230" fill="#d4e3e8"/>
  <g stroke="#c5d6dc" stroke-width="2"><path d="M0 520H1200M0 580H1200M0 640H1200"/></g>
  <rect x="120" y="70" width="320" height="210" rx="10" fill="#cfe9f2" stroke="#fff" stroke-width="10"/><path d="M280 70V280M120 175H440" stroke="#fff" stroke-width="8"/>
  <circle cx="200" cy="140" r="26" fill="#fff6d6"/>
  <rect x="520" y="90" width="300" height="86" rx="14" fill="#0a6c74"/>${cross(570, 133, 46, '#fff')}<rect x="610" y="116" width="170" height="12" rx="6" fill="#fff"/><rect x="610" y="140" width="120" height="10" rx="5" fill="#a9e0e5"/>
  <g transform="translate(900 120)"><rect width="200" height="140" rx="8" fill="#fff" stroke="#b8cdd4" stroke-width="3"/><path d="M20 100 L55 70 L85 90 L125 40 L180 70" stroke="#e5483f" stroke-width="5" fill="none"/><rect x="20" y="20" width="90" height="8" rx="4" fill="#b8cdd4"/></g>
  <g transform="translate(350 300)">
    <path d="M0 150 Q0 110 40 110 H520 Q560 110 560 150 V260 H0Z" fill="#fff" stroke="#c4d6dc" stroke-width="3"/>
    <rect x="-20" y="96" width="600" height="30" rx="12" fill="#0a6c74"/><rect x="-20" y="96" width="600" height="8" rx="4" fill="#118791"/>
    <rect x="40" y="170" width="480" height="14" rx="7" fill="#dbe8ec"/>
    <g transform="translate(110 -64)"><rect x="-6" y="102" width="150" height="14" rx="6" fill="#4b5b63"/><rect x="40" y="48" width="60" height="56" rx="6" fill="#2d3b43"/><rect x="46" y="54" width="48" height="40" rx="3" fill="#8fd3f4"/></g>
    <g transform="translate(330 -90)">
      <path d="M-70 200 Q-70 90 0 90 Q70 90 70 200Z" fill="#0a6c74"/><path d="M-26 92 L0 150 L26 92Z" fill="#fff"/>
      <rect x="-14" y="62" width="28" height="34" fill="#e0ac86"/><circle cx="0" cy="38" r="40" fill="#f0bd98"/>
      <path d="M-44 36 Q-46 -14 0 -16 Q46 -14 44 36 Q36 4 0 6 Q-36 4 -44 36Z" fill="#2a1d17"/><path d="M-44 30 Q-52 90 -30 110 Q-44 60 -34 34Z" fill="#2a1d17"/>
      <circle cx="-14" cy="40" r="4" fill="#2a1d17"/><circle cx="14" cy="40" r="4" fill="#2a1d17"/><path d="M-12 58 Q0 68 12 58" stroke="#b5524a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <rect x="22" y="112" width="34" height="20" rx="3" fill="#fff"/><rect x="26" y="118" width="26" height="4" fill="#0a6c74"/>
    </g>
  </g>
  <g transform="translate(70 380)"><rect x="0" y="120" width="260" height="14" rx="6" fill="#7a8b93"/><rect x="0" y="60" width="260" height="60" rx="14" fill="#118791"/><rect x="0" y="40" width="260" height="30" rx="14" fill="#1a9aa5"/>
    <rect x="20" y="134" width="12" height="56" fill="#5b6b73"/><rect x="228" y="134" width="12" height="56" fill="#5b6b73"/></g>
  <g transform="translate(1030 320)"><rect x="-26" y="120" width="52" height="46" rx="8" fill="#b9764a"/><g fill="#3f9c68"><ellipse cx="0" cy="70" rx="14" ry="58" transform="rotate(-22)"/><ellipse cx="0" cy="68" rx="14" ry="62" transform="rotate(18)"/><ellipse cx="0" cy="60" rx="13" ry="66"/></g></g>
  <g transform="translate(40 300)"><rect x="-22" y="120" width="44" height="40" rx="8" fill="#b9764a"/><g fill="#4cb27a"><ellipse cx="0" cy="66" rx="12" ry="50" transform="rotate(-20)"/><ellipse cx="0" cy="66" rx="12" ry="50" transform="rotate(20)"/><ellipse cx="0" cy="58" rx="12" ry="56"/></g></g>`;
  return svg(1200, 700, body);
}

/* ---------------------------------------------------------------- DOCTOR PORTRAITS */
const SKIN = { a: ['#f1c4a0', '#e0a97f'], b: ['#d9a37a', '#c58b62'], c: ['#b97c55', '#a46843'], d: ['#8d5a3b', '#79492d'] };
const DOCTORS = {
  'arjun-mehta': { g: 'm', skin: 'b', hair: '#1c1512', style: 'short', bg: ['#0a6c74', '#12a3ae'], glasses: true },
  'priya-sharma': { g: 'f', skin: 'b', hair: '#17110e', style: 'long', bg: ['#6a4c93', '#8f6bc0'] },
  'rohan-kapoor': { g: 'm', skin: 'a', hair: '#2a1d17', style: 'short', bg: ['#1d5fa8', '#4a90d9'], beard: true },
  'neha-verma': { g: 'f', skin: 'a', hair: '#3a2519', style: 'bun', bg: ['#e0707a', '#f2a3a9'] },
  'simran-kaur': { g: 'f', skin: 'b', hair: '#17110e', style: 'long', bg: ['#c2548a', '#e386b5'], glasses: true },
  'aman-singh': { g: 'm', skin: 'c', hair: '#14100e', style: 'short', bg: ['#2f7d4f', '#58b27c'], beard: true },
  'kabir-malhotra': { g: 'm', skin: 'a', hair: '#5a5a5e', style: 'short', bg: ['#34495e', '#5f7d99'], glasses: true },
  'anjali-bedi': { g: 'f', skin: 'a', hair: '#4a2c1c', style: 'bob', bg: ['#e08a3c', '#f4b469'] },
  'harpreet-gill': { g: 'm', skin: 'b', hair: '#17110e', style: 'short', bg: ['#0f7b86', '#3cb7c2'] },
  'meera-joshi': { g: 'f', skin: 'b', hair: '#1c1512', style: 'bun', bg: ['#4a6fa5', '#7e9fd1'], glasses: true },
  'sandeep-arora': { g: 'm', skin: 'b', hair: '#6a6a6e', style: 'short', bg: ['#7a4e2d', '#b07a4f'], beard: true },
  'vikram-chauhan': { g: 'm', skin: 'c', hair: '#14100e', style: 'short', bg: ['#b23a48', '#e06a76'] },
  'rajesh-khanna': { g: 'm', skin: 'b', hair: '#8b8b90', style: 'short', bg: ['#1f6f8b', '#4fb0cc'], glasses: true }
};
function doctor(key, o) {
  const [s1, s2] = SKIN[o.skin];
  const f = o.g === 'f';
  const hairBack = o.style === 'long' ? `<path d="M110 200 Q96 330 130 380 L270 380 Q304 330 290 200Z" fill="${o.hair}"/>`
    : o.style === 'bob' ? `<path d="M112 190 Q100 290 132 306 L268 306 Q300 290 288 190Z" fill="${o.hair}"/>` : '';
  const bun = o.style === 'bun' ? `<circle cx="200" cy="82" r="36" fill="${o.hair}"/>` : '';
  const hairTop = `<path d="M124 190 Q116 96 200 94 Q284 96 276 190 Q262 140 200 138 Q138 140 124 190Z" fill="${o.hair}"/>`;
  const beard = o.beard ? `<path d="M138 214 Q140 296 200 300 Q260 296 262 214 Q250 262 200 262 Q150 262 138 214Z" fill="${o.hair}" opacity=".92"/><path d="M178 262 Q200 272 222 262" stroke="#b5524a" stroke-width="5" fill="none" stroke-linecap="round" transform="translate(0 4)"/>` : '';
  const mouth = o.beard ? '' : `<path d="M178 254 Q200 276 222 254" stroke="#b5524a" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  const glasses = o.glasses ? `<g fill="none" stroke="#2a2f36" stroke-width="5"><circle cx="168" cy="212" r="20"/><circle cx="232" cy="212" r="20"/><path d="M188 212H212M148 208L134 202M252 208L266 202"/></g>` : '';
  const lashes = f ? `<path d="M154 200 Q168 192 182 200M218 200 Q232 192 246 200" stroke="${o.hair}" stroke-width="4" fill="none" stroke-linecap="round"/>` : '';
  const body = `
  <rect width="400" height="480" fill="url(#bg)"/>
  <circle cx="320" cy="80" r="120" fill="#fff" opacity=".10"/><circle cx="60" cy="420" r="150" fill="#fff" opacity=".08"/>
  ${hairBack}
  <path d="M30 480 Q36 360 140 336 L200 372 L260 336 Q364 360 370 480Z" fill="#fff"/>
  <path d="M140 336 L200 430 L170 480 H30 Q36 360 140 336Z" fill="#eef3f6"/><path d="M260 336 L200 430 L230 480 H370 Q364 360 260 336Z" fill="#eef3f6"/>
  <path d="M168 338 L200 372 L232 338 L200 420Z" fill="${o.bg[0]}"/>
  <path d="M146 342 Q130 420 190 440" stroke="#2f3a42" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M254 342 Q270 420 210 440" stroke="#2f3a42" stroke-width="7" fill="none" stroke-linecap="round"/>
  <circle cx="200" cy="448" r="16" fill="#9aa8b1" stroke="#2f3a42" stroke-width="5"/>
  <rect x="268" y="400" width="62" height="34" rx="5" fill="#fff" stroke="#c3d1d8" stroke-width="3"/><rect x="276" y="408" width="30" height="6" rx="3" fill="${o.bg[0]}"/><rect x="276" y="420" width="44" height="5" rx="2" fill="#c3d1d8"/>
  <rect x="172" y="300" width="56" height="52" rx="14" fill="${s2}"/>
  <ellipse cx="124" cy="226" rx="16" ry="26" fill="${s2}"/><ellipse cx="276" cy="226" rx="16" ry="26" fill="${s2}"/>
  <ellipse cx="200" cy="216" rx="78" ry="96" fill="${s1}"/>
  ${hairTop}${bun}
  ${beard}
  <ellipse cx="168" cy="212" rx="7" ry="9" fill="#241a15"/><ellipse cx="232" cy="212" rx="7" ry="9" fill="#241a15"/>
  <circle cx="170" cy="209" r="2.4" fill="#fff"/><circle cx="234" cy="209" r="2.4" fill="#fff"/>
  <path d="M152 188 Q168 180 184 188M216 188 Q232 180 248 188" stroke="${o.hair}" stroke-width="6" fill="none" stroke-linecap="round"/>
  ${lashes}
  <path d="M200 222 Q192 244 202 248" stroke="${s2}" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${mouth}${glasses}
  ${f ? '<circle cx="150" cy="244" r="12" fill="#e8808a" opacity=".25"/><circle cx="250" cy="244" r="12" fill="#e8808a" opacity=".25"/>' : ''}`;
  return svg(400, 480, body, grad('bg', o.bg[0], o.bg[1], 0.4, 1));
}

/* ---------------------------------------------------------------- ICONS (100x100 grid, white) */
const ICONS = {
  cardiology: `<path d="M50 86 C8 56 8 24 31 21 C42 20 48 27 50 33 C52 27 58 20 69 21 C92 24 92 56 50 86Z" fill="#fff"/><polyline points="12,52 34,52 41,34 51,70 60,42 66,52 90,52" fill="none" stroke="#e5483f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  neurology: `<g fill="#fff"><circle cx="36" cy="42" r="19"/><circle cx="64" cy="42" r="19"/><circle cx="50" cy="62" r="22"/><circle cx="28" cy="58" r="13"/><circle cx="72" cy="58" r="13"/></g><g fill="none" stroke="#7b5fc4" stroke-width="3.5" stroke-linecap="round"><path d="M50 26V82"/><path d="M34 38q8 6 0 14M66 38q-8 6 0 14M38 66q8-4 12 2M62 66q-8-4-12 2"/></g>`,
  orthopedics: `<g stroke="#fff" stroke-width="15" stroke-linecap="round"><path d="M28 72L72 28"/></g><g fill="#fff"><circle cx="22" cy="66" r="10"/><circle cx="32" cy="80" r="10"/><circle cx="68" cy="20" r="10"/><circle cx="78" cy="34" r="10"/></g>`,
  pediatrics: `<g fill="#fff"><circle cx="30" cy="30" r="12"/><circle cx="70" cy="30" r="12"/><circle cx="50" cy="44" r="27"/><ellipse cx="50" cy="80" rx="24" ry="17"/></g><circle cx="50" cy="54" r="11" fill="#f2b56b"/><circle cx="40" cy="40" r="3.6" fill="#3a2a22"/><circle cx="60" cy="40" r="3.6" fill="#3a2a22"/><ellipse cx="50" cy="51" rx="4.5" ry="3.2" fill="#3a2a22"/><path d="M45 58Q50 62 55 58" stroke="#3a2a22" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  gynecology: `<circle cx="50" cy="38" r="24" fill="none" stroke="#fff" stroke-width="9"/><path d="M50 62V90M36 78H64" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M50 46 C36 36 40 28 46 30 C48 31 50 33 50 33 C50 33 52 31 54 30 C60 28 64 36 50 46Z" fill="#e8527a"/>`,
  gastro: `<path d="M40 10 H58 V30 C58 38 72 38 80 50 C92 68 80 90 56 90 C32 90 18 72 26 52 C30 42 40 40 40 30Z" fill="#fff"/><path d="M46 56 Q60 50 68 62 Q72 74 58 78" stroke="#e08a3c" stroke-width="4.5" fill="none" stroke-linecap="round"/><rect x="38" y="4" width="22" height="10" rx="4" fill="#fff"/>`,
  surgery: `<g transform="rotate(-35 50 50)"><rect x="14" y="44" width="48" height="12" rx="6" fill="#fff"/><path d="M60 44 L92 50 L60 56Z" fill="#dbe7ec"/></g><circle cx="26" cy="74" r="8" fill="none" stroke="#fff" stroke-width="5"/><path d="M33 78 L66 56" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  dermatology: `<path d="M50 10 C50 10 20 44 20 64 C20 82 34 92 50 92 C66 92 80 82 80 64 C80 44 50 10 50 10Z" fill="#fff"/><g fill="#f2b56b"><circle cx="40" cy="62" r="4"/><circle cx="56" cy="70" r="4"/><circle cx="58" cy="54" r="3"/><circle cx="44" cy="76" r="3"/></g>`,
  ent: `<path d="M60 12 C32 10 22 36 32 58 C38 70 36 78 48 86 C60 92 70 80 64 70 C60 64 72 60 74 46 C78 28 72 13 60 12Z" fill="#fff"/><path d="M58 30 C46 30 42 44 48 52 C52 58 58 56 58 50" fill="none" stroke="#0f7b86" stroke-width="4.5" stroke-linecap="round"/>`,
  ophthalmology: `<path d="M6 50 Q50 6 94 50 Q50 94 6 50Z" fill="#fff"/><circle cx="50" cy="50" r="21" fill="#4a90d9"/><circle cx="50" cy="50" r="10" fill="#14233a"/><circle cx="43" cy="43" r="4.5" fill="#fff"/>`,
  nephrology: `<path d="M62 10 C88 16 94 46 80 68 C70 84 52 94 40 80 C32 70 44 62 50 54 C54 46 40 42 32 36 C20 28 30 8 62 10Z" fill="#fff"/><path d="M52 40 Q62 44 64 54" stroke="#b23a48" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="36" cy="80" r="0" fill="#fff"/>`,
  icu: `<rect x="10" y="14" width="80" height="56" rx="8" fill="#fff"/><polyline points="18,44 34,44 40,28 50,60 58,36 64,44 82,44" fill="none" stroke="#2f7d4f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="44" y="70" width="12" height="12" fill="#fff"/><rect x="28" y="82" width="44" height="8" rx="4" fill="#fff"/>`,
  general: `<path d="M24 12 V42 Q24 62 44 62 Q64 62 64 42 V12" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M44 62 V70 Q44 88 64 88 Q82 88 82 68" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="82" cy="60" r="11" fill="#fff"/><circle cx="82" cy="60" r="4.5" fill="#0f7b86"/>`
};
const DEPT_COLORS = {
  cardiology: ['#b23a48', '#e5667a'], neurology: ['#5b3f9e', '#8e6fd0'], orthopedics: ['#1d5fa8', '#4a9be0'], pediatrics: ['#e08a3c', '#f6b86d'],
  gynecology: ['#c2548a', '#ec8cbb'], gastro: ['#c47a1e', '#eaa84a'], surgery: ['#2c4a6e', '#587fa8'], dermatology: ['#d0617a', '#f09aad'],
  ent: ['#0f7b86', '#3cb7c2'], ophthalmology: ['#2e6bb0', '#6aa5e2'], nephrology: ['#8a3a52', '#c06a85'], icu: ['#2f7d4f', '#58b27c'], general: ['#0a6c74', '#2fb0ba']
};
function department(key) {
  const [a, b] = DEPT_COLORS[key];
  const body = `
  <rect width="600" height="400" fill="url(#g)"/>
  <circle cx="500" cy="60" r="150" fill="#fff" opacity=".10"/><circle cx="60" cy="360" r="170" fill="#fff" opacity=".08"/>
  <g stroke="#fff" opacity=".10" stroke-width="2">${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 54} 0V400"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${i * 54}H600"/>`).join('')}</g>
  ${cross(90, 80, 40, '#fff', .35)}${cross(520, 330, 54, '#fff', .25)}${cross(470, 120, 22, '#fff', .35)}${cross(130, 320, 26, '#fff', .3)}
  <circle cx="300" cy="200" r="118" fill="#fff" opacity=".16"/><circle cx="300" cy="200" r="94" fill="#fff" opacity=".18"/>
  <g transform="translate(212 112) scale(1.76)">${ICONS[key]}</g>`;
  return svg(600, 400, body, grad('g', a, b, 1, 1));
}

/* ---------------------------------------------------------------- ROOMS */
function room(kind) {
  const accent = { ward: '#0a6c74', private: '#6a4c93', icu: '#2f7d4f', ot: '#2c4a6e' }[kind];
  const bed = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="60" width="230" height="16" rx="6" fill="#c5d3d9"/><rect x="0" y="30" width="230" height="36" rx="10" fill="#fff" stroke="#c5d3d9" stroke-width="3"/><rect x="10" y="22" width="56" height="22" rx="10" fill="#e9f3f6" stroke="#c5d3d9" stroke-width="3"/><rect x="74" y="34" width="150" height="30" rx="8" fill="${accent}" opacity=".85"/><rect x="-4" y="14" width="10" height="74" rx="4" fill="#9fb0b8"/><rect x="224" y="30" width="10" height="58" rx="4" fill="#9fb0b8"/><circle cx="14" cy="92" r="8" fill="#6b7b83"/><circle cx="216" cy="92" r="8" fill="#6b7b83"/></g>`;
  const monitor = (x, y) => `<g transform="translate(${x} ${y})"><rect width="110" height="76" rx="8" fill="#1d2b33"/><polyline points="10,44 30,44 38,22 48,60 58,34 66,44 100,44" fill="none" stroke="#5ee38f" stroke-width="3.5"/><rect x="48" y="76" width="14" height="30" fill="#6b7b83"/><rect x="30" y="104" width="50" height="8" rx="4" fill="#6b7b83"/></g>`;
  let inner = '';
  if (kind === 'ward') inner = bed(90, 330) + bed(400, 330) + bed(710, 330) + `<g stroke="#9fb0b8" stroke-width="6" fill="none"><path d="M330 120V470M640 120V470"/></g><rect x="332" y="120" width="40" height="350" fill="#bfe0ea" opacity=".5"/><rect x="640" y="120" width="40" height="350" fill="#bfe0ea" opacity=".5"/>`;
  if (kind === 'private') inner = bed(300, 330, 1.3) + `<rect x="820" y="300" width="230" height="170" rx="14" fill="#8f6bc0"/><rect x="840" y="320" width="190" height="60" rx="8" fill="#a98ad2"/><rect x="90" y="240" width="130" height="230" rx="10" fill="#fff" stroke="#c5d3d9" stroke-width="3"/><rect x="104" y="254" width="102" height="96" rx="6" fill="#e9f3f6"/><rect x="104" y="364" width="102" height="96" rx="6" fill="#e9f3f6"/><g transform="translate(920 190)"><rect x="-8" y="60" width="16" height="50" fill="#b9764a"/><circle cx="0" cy="50" r="30" fill="#3f9c68"/></g><rect x="500" y="80" width="200" height="110" rx="8" fill="#1d2b33"/><rect x="506" y="86" width="188" height="98" rx="4" fill="#8fd3f4"/>`;
  if (kind === 'icu') inner = bed(160, 330, 1.2) + monitor(480, 230) + bed(660, 330, 1.2) + monitor(960, 230) + `<g stroke="#dbe7ec" stroke-width="6" fill="none"><path d="M440 340V240M440 240H530"/><path d="M510 150V240"/></g><rect x="410" y="130" width="60" height="96" rx="12" fill="#bfe0ea" stroke="#fff" stroke-width="4"/>`;
  if (kind === 'ot') inner = `<g transform="translate(520 40)"><rect x="-90" y="0" width="180" height="26" rx="10" fill="#cfd8dc"/><circle cx="-50" cy="64" r="44" fill="#fff6d6" stroke="#cfd8dc" stroke-width="6"/><circle cx="50" cy="64" r="44" fill="#fff6d6" stroke="#cfd8dc" stroke-width="6"/><path d="M0 26V0" stroke="#9fb0b8" stroke-width="8"/></g><rect x="360" y="360" width="340" height="40" rx="12" fill="#e6eef1" stroke="#b7c6cc" stroke-width="4"/><rect x="480" y="400" width="100" height="90" fill="#9fb0b8"/><rect x="440" y="486" width="180" height="14" rx="7" fill="#6b7b83"/>${monitor(820, 280)}<rect x="130" y="330" width="170" height="140" rx="10" fill="#fff" stroke="#c5d3d9" stroke-width="3"/><g fill="#c5d3d9"><rect x="146" y="346" width="60" height="50" rx="4"/><rect x="220" y="346" width="64" height="50" rx="4"/><rect x="146" y="408" width="138" height="50" rx="4"/></g>`;
  const body = `
  <rect width="1200" height="700" fill="${kind === 'ot' ? '#d9ece9' : '#eaf4f6'}"/><rect y="500" width="1200" height="200" fill="#d0e0e6"/>
  <g stroke="#bccfd6" stroke-width="2"><path d="M0 560H1200M0 620H1200M0 680H1200"/></g>
  <rect y="480" width="1200" height="22" fill="${accent}" opacity=".9"/>
  ${kind !== 'ot' && kind !== 'icu' ? `<rect x="470" y="70" width="260" height="170" rx="10" fill="#cfe9f2" stroke="#fff" stroke-width="10"/><path d="M600 70V240M470 155H730" stroke="#fff" stroke-width="7"/>` : ''}
  ${cross(150, 120, 54, accent, .9)}
  ${inner}`;
  return svg(1200, 700, body);
}

/* ---------------------------------------------------------------- EQUIPMENT */
function equipment(kind) {
  const bgc = { mri: ['#1f6f8b', '#4fb0cc'], ultrasound: ['#5b3f9e', '#8e6fd0'], xray: ['#2c4a6e', '#587fa8'], ecg: ['#b23a48', '#e5667a'], ventilator: ['#2f7d4f', '#58b27c'], lab: ['#c47a1e', '#eaa84a'] }[kind];
  const art = {
    mri: `<g transform="translate(300 90)"><circle cx="150" cy="140" r="130" fill="#eef4f6"/><circle cx="150" cy="140" r="130" fill="none" stroke="#c3d1d8" stroke-width="6"/><circle cx="150" cy="140" r="70" fill="#14233a"/><circle cx="150" cy="140" r="58" fill="#1d3552"/><rect x="-60" y="196" width="420" height="22" rx="10" fill="#dfe8ec"/><rect x="10" y="168" width="270" height="26" rx="12" fill="#fff"/><rect x="40" y="218" width="30" height="60" fill="#9fb0b8"/><rect x="230" y="218" width="30" height="60" fill="#9fb0b8"/></g>`,
    ultrasound: `<g transform="translate(180 50)"><rect x="40" y="0" width="230" height="170" rx="14" fill="#1d2b33"/><path d="M60 30 H250 V150 H60Z" fill="#0b1820"/><path d="M155 150 L70 38 H240Z" fill="#2f4c5c" opacity=".7"/><path d="M110 120 Q155 60 200 120" stroke="#6ad0e8" stroke-width="3" fill="none"/><rect x="130" y="170" width="40" height="70" fill="#9fb0b8"/><rect x="40" y="236" width="230" height="30" rx="8" fill="#e8eef1"/><circle cx="70" cy="300" r="22" fill="#4b5b63"/><circle cx="240" cy="300" r="22" fill="#4b5b63"/><rect x="60" y="262" width="190" height="14" rx="6" fill="#c5d3d9"/><path d="M300 150 Q360 150 356 220" stroke="#e8eef1" stroke-width="10" fill="none"/><rect x="340" y="214" width="34" height="62" rx="12" fill="#e8eef1"/></g>`,
    xray: `<g transform="translate(260 40)"><rect x="140" y="0" width="30" height="120" fill="#9fb0b8"/><rect x="40" y="110" width="230" height="70" rx="14" fill="#e8eef1"/><rect x="90" y="180" width="130" height="30" rx="8" fill="#cfd9de"/><rect x="0" y="290" width="330" height="50" rx="12" fill="#fff"/><rect x="20" y="270" width="290" height="26" rx="10" fill="#dfe8ec"/><path d="M155 210 L90 330 H220Z" fill="#fff6a8" opacity=".35"/></g><g transform="translate(60 120)"><rect width="150" height="190" rx="10" fill="#0b1820" stroke="#dfe8ec" stroke-width="6"/><g fill="none" stroke="#dbe7ec" stroke-width="4"><path d="M75 30 V150"/><path d="M45 50 Q75 40 105 50 M42 76 Q75 66 108 76 M45 102 Q75 92 105 102 M52 126 Q75 118 98 126"/></g></g>`,
    ecg: `<g transform="translate(260 60)"><rect width="330" height="250" rx="16" fill="#e8eef1" stroke="#c3d1d8" stroke-width="5"/><rect x="24" y="24" width="282" height="130" rx="8" fill="#0b1820"/><polyline points="34,92 80,92 98,52 118,128 138,70 154,92 200,92 218,50 238,130 256,80 272,92 296,92" fill="none" stroke="#5ee38f" stroke-width="4" stroke-linejoin="round"/><g fill="#9fb0b8"><circle cx="70" cy="196" r="16"/><circle cx="125" cy="196" r="16"/><rect x="190" y="182" width="90" height="28" rx="8"/></g></g><path d="M590 300 Q700 380 640 480 T520 520" stroke="#2f3a42" stroke-width="7" fill="none"/><circle cx="520" cy="520" r="18" fill="#9fb0b8" stroke="#2f3a42" stroke-width="5"/><circle cx="700" cy="340" r="14" fill="#e5483f"/><circle cx="740" cy="400" r="14" fill="#2e6bb0"/>`,
    ventilator: `<g transform="translate(240 50)"><rect x="40" y="0" width="260" height="200" rx="16" fill="#e8eef1" stroke="#c3d1d8" stroke-width="5"/><rect x="62" y="22" width="216" height="120" rx="8" fill="#0b1820"/><polyline points="72,92 100,92 118,48 142,112 160,70 176,92 204,92 222,46 242,108 258,80 268,92" fill="none" stroke="#6ad0e8" stroke-width="3.5"/><g fill="#9fb0b8"><circle cx="90" cy="172" r="14"/><circle cx="140" cy="172" r="14"/></g><rect x="150" y="200" width="40" height="90" fill="#9fb0b8"/><rect x="60" y="288" width="220" height="16" rx="8" fill="#6b7b83"/><circle cx="80" cy="326" r="18" fill="#4b5b63"/><circle cx="260" cy="326" r="18" fill="#4b5b63"/></g><path d="M560 160 Q640 150 650 240 Q660 320 600 360" stroke="#9fd6e6" stroke-width="14" fill="none" stroke-linecap="round"/><ellipse cx="596" cy="372" rx="38" ry="28" fill="#cfe9f2" stroke="#9fd6e6" stroke-width="5"/>`,
    lab: `<g transform="translate(240 40)"><rect x="40" y="290" width="240" height="26" rx="10" fill="#6b7b83"/><rect x="132" y="150" width="46" height="150" fill="#9fb0b8"/><path d="M90 290 Q40 210 120 120" stroke="#e8eef1" stroke-width="42" fill="none" stroke-linecap="round"/><g transform="rotate(35 190 80)"><rect x="170" y="0" width="52" height="150" rx="14" fill="#e8eef1" stroke="#c3d1d8" stroke-width="4"/><rect x="180" y="150" width="32" height="46" fill="#9fb0b8"/><rect x="164" y="196" width="64" height="16" rx="6" fill="#6b7b83"/></g><rect x="190" y="250" width="110" height="12" rx="4" fill="#fff"/></g><g transform="translate(580 140)"><g fill="#fff" stroke="#c3d1d8" stroke-width="4"><rect x="0" y="40" width="36" height="150" rx="14"/><rect x="60" y="20" width="36" height="170" rx="14"/><rect x="120" y="60" width="36" height="130" rx="14"/></g><rect x="4" y="110" width="28" height="76" rx="10" fill="#e5483f"/><rect x="64" y="90" width="28" height="96" rx="10" fill="#2e6bb0"/><rect x="124" y="120" width="28" height="66" rx="10" fill="#5ee38f"/></g>`
  }[kind];
  const body = `<rect width="800" height="450" fill="url(#g)"/><circle cx="700" cy="60" r="150" fill="#fff" opacity=".10"/><circle cx="80" cy="410" r="160" fill="#fff" opacity=".08"/>${cross(80, 70, 38, '#fff', .35)}${cross(730, 400, 30, '#fff', .3)}<rect y="380" width="800" height="70" fill="#000" opacity=".12"/>${art}`;
  return svg(800, 450, body, grad('g', bgc[0], bgc[1], 1, 1));
}

/* ---------------------------------------------------------------- ILLUSTRATIONS + BACKGROUNDS */
function person(x, y, { skin = '#f0bd98', hair = '#2a1d17', coat = '#fff', s = 1, patient = false, long = false }) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-62 190 Q-62 84 0 84 Q62 84 62 190Z" fill="${patient ? '#e0707a' : coat}" stroke="${patient ? 'none' : '#cfdbe1'}" stroke-width="3"/>
  ${patient ? '' : '<path d="M-20 86 L0 130 L20 86Z" fill="#0a6c74"/><path d="M-34 100 Q-40 150 -8 160" stroke="#2f3a42" stroke-width="5" fill="none"/><circle cx="-6" cy="162" r="9" fill="#9aa8b1" stroke="#2f3a42" stroke-width="3"/>'}
  <rect x="-12" y="62" width="24" height="28" fill="${skin}"/><circle cx="0" cy="36" r="36" fill="${skin}"/>
  <path d="M-38 32 Q-40 -16 0 -16 Q40 -16 38 32 Q28 6 0 6 Q-28 6 -38 32Z" fill="${hair}"/>${long ? `<path d="M-38 30 Q-48 90 -26 108 Q-36 56 -28 34Z M38 30 Q48 90 26 108 Q36 56 28 34Z" fill="${hair}"/>` : ''}
  <circle cx="-13" cy="38" r="4" fill="#241a15"/><circle cx="13" cy="38" r="4" fill="#241a15"/><path d="M-11 54 Q0 63 11 54" stroke="#b5524a" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
}
function care() {
  return svg(1200, 700, `<rect width="1200" height="700" fill="url(#g)"/><circle cx="1000" cy="120" r="260" fill="#fff" opacity=".10"/><circle cx="160" cy="620" r="240" fill="#fff" opacity=".08"/>${cross(180, 130, 70, '#fff', .35)}${cross(1040, 520, 54, '#fff', .3)}
  <rect x="140" y="560" width="920" height="30" rx="15" fill="#000" opacity=".12"/>
  ${person(480, 250, { s: 2, hair: '#2a1d17' })}${person(760, 310, { s: 1.75, skin: '#d9a37a', hair: '#14100e', patient: true, long: true })}
  <path d="M560 470 L640 440" stroke="#f0bd98" stroke-width="22" stroke-linecap="round"/>
  <g transform="translate(870 120)"><path d="M60 110 C-10 60 -10 0 28 -2 C46 -3 56 8 60 18 C64 8 74 -3 92 -2 C130 0 130 60 60 110Z" fill="#fff" opacity=".95"/></g>`, grad('g', '#0a6c74', '#2fb0ba', 1, 1));
}
function emergency() {
  return svg(1200, 700, `<rect width="1200" height="700" fill="url(#g)"/><circle cx="220" cy="140" r="240" fill="#fff" opacity=".1"/>${cross(180, 160, 90, '#fff', .35)}
  <rect y="520" width="1200" height="180" fill="#3a4a54"/><g fill="#fff" opacity=".7"><rect x="60" y="610" width="120" height="10" rx="4"/><rect x="300" y="610" width="120" height="10" rx="4"/><rect x="540" y="610" width="120" height="10" rx="4"/><rect x="780" y="610" width="120" height="10" rx="4"/></g>
  <g transform="translate(260 270)"><rect width="520" height="230" rx="26" fill="#fff"/><path d="M360 -10 H460 Q520 -10 520 60 V230 H360Z" fill="#fff"/><rect x="384" y="12" width="100" height="70" rx="10" fill="#bfe0ea"/><rect y="110" width="520" height="26" fill="#e5483f"/>${cross(150, 90, 100, '#e5483f')}<rect x="200" y="-34" width="90" height="30" rx="8" fill="#e5483f"/><rect x="206" y="-28" width="36" height="18" rx="4" fill="#7fd6ff"/><rect x="248" y="-28" width="36" height="18" rx="4" fill="#ff8d8d"/><circle cx="110" cy="246" r="44" fill="#2b3a42"/><circle cx="110" cy="246" r="18" fill="#aab6bc"/><circle cx="410" cy="246" r="44" fill="#2b3a42"/><circle cx="410" cy="246" r="18" fill="#aab6bc"/></g>
  <g stroke="#ffd1d1" stroke-width="8" stroke-linecap="round" opacity=".9"><path d="M520 190 L500 150"/><path d="M570 180 L570 134"/><path d="M620 190 L640 150"/></g>`, grad('g', '#b23a48', '#ef7a85', 1, 1));
}
function pharmacy() {
  return svg(1200, 700, `<rect width="1200" height="700" fill="url(#g)"/><circle cx="1000" cy="560" r="260" fill="#fff" opacity=".1"/>
  ${[0, 1, 2].map(r => `<rect x="120" y="${130 + r * 150}" width="960" height="12" rx="6" fill="#fff" opacity=".85"/>${Array.from({ length: 9 }, (_, i) => { const c = ['#e5483f', '#2e6bb0', '#f2b56b', '#5ee38f', '#8e6fd0'][(i + r) % 5]; const h = 70 + ((i * 17 + r * 23) % 40); return `<rect x="${150 + i * 104}" y="${130 + r * 150 - h}" width="56" height="${h}" rx="10" fill="#fff"/><rect x="${150 + i * 104}" y="${130 + r * 150 - h + 20}" width="56" height="${h - 40}" fill="${c}" opacity=".85"/><rect x="${154 + i * 104}" y="${130 + r * 150 - h - 12}" width="48" height="16" rx="5" fill="#dfe8ec"/>`; }).join('')}`).join('')}
  ${cross(600, 600, 70, '#fff', .8)}`, grad('g', '#2f7d4f', '#58b27c', 1, 1));
}
function lab() { return equipment('lab'); }

function loginBg() {
  return svg(1200, 900, `<rect width="1200" height="900" fill="url(#g)"/><circle cx="1000" cy="150" r="320" fill="#fff" opacity=".08"/><circle cx="120" cy="780" r="360" fill="#fff" opacity=".07"/>
  <g stroke="#fff" opacity=".07" stroke-width="2">${Array.from({ length: 22 }, (_, i) => `<path d="M${i * 56} 0V900"/>`).join('')}${Array.from({ length: 17 }, (_, i) => `<path d="M0 ${i * 56}H1200"/>`).join('')}</g>
  ${cross(160, 160, 70, '#fff', .25)}${cross(1010, 700, 90, '#fff', .18)}${cross(560, 120, 36, '#fff', .25)}${cross(820, 330, 26, '#fff', .25)}
  <g transform="translate(220 380)" opacity=".95"><rect x="0" y="120" width="760" height="360" fill="#fff" opacity=".12"/><rect x="60" y="40" width="640" height="440" fill="#fff" opacity=".12"/><rect x="250" y="0" width="260" height="480" fill="#fff" opacity=".16"/>${Array.from({ length: 6 }, (_, r) => Array.from({ length: 11 }, (_, c) => `<rect x="${80 + c * 56}" y="${70 + r * 64}" width="30" height="38" rx="4" fill="#fff" opacity="${(r + c) % 4 === 0 ? .5 : .22}"/>`).join('')).join('')}</g>
  <polyline points="0,640 200,640 250,560 310,740 370,600 420,640 1200,640" fill="none" stroke="#fff" stroke-width="5" opacity=".35" stroke-linejoin="round"/>`, grad('g', '#06485a', '#0a8f9a', 1, 1));
}
function fallback() {
  return svg(600, 400, `<rect width="600" height="400" fill="url(#g)"/>${cross(300, 170, 110, '#fff', .85)}<rect x="180" y="270" width="240" height="14" rx="7" fill="#fff" opacity=".6"/><rect x="220" y="296" width="160" height="10" rx="5" fill="#fff" opacity=".4"/>`, grad('g', '#0a6c74', '#2fb0ba', 1, 1));
}
function fallbackDoctor() { return doctor('x', { g: 'm', skin: 'b', hair: '#2a1d17', style: 'short', bg: ['#0a6c74', '#2fb0ba'] }); }
function logo() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0a6c74"/><rect x="27" y="12" width="10" height="40" rx="3" fill="#fff"/><rect x="12" y="27" width="40" height="10" rx="3" fill="#fff"/></svg>`;
}

/* ---------------------------------------------------------------- WRITE EVERYTHING */
save('hospital/building.svg', building());
save('hospital/reception.svg', reception());
save('hospital/care-team.svg', care());
save('hospital/emergency.svg', emergency());
save('hospital/pharmacy.svg', pharmacy());
save('backgrounds/login-bg.svg', loginBg());
save('backgrounds/register-bg.svg', loginBg().replace('#06485a', '#3b2a78').replace('#0a8f9a', '#7b5fc4'));
for (const [k, o] of Object.entries(DOCTORS)) save(`doctors/${k}.svg`, doctor(k, o));
save('doctors/default.svg', fallbackDoctor());
for (const k of Object.keys(ICONS)) save(`departments/${k}.svg`, department(k));
for (const k of ['ward', 'private', 'icu', 'ot']) save(`rooms/${k}.svg`, room(k));
for (const k of ['mri', 'ultrasound', 'xray', 'ecg', 'ventilator', 'lab']) save(`equipment/${k}.svg`, equipment(k));
save('fallback.svg', fallback());
save('logo.svg', logo());
console.log('Assets written to', OUT);
