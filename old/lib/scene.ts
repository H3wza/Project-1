// The lodge room and the fire, drawn as SVG text. Only our own shapes and picture addresses go in here.
const FLAMES = `<g class="fl f1"><path d="M0 0C-46 0-58-34-44-66-36-84-30-92-30-112-14-100-8-84-8-72 0-92 2-118-6-146 26-128 50-88 48-46 47-18 30 0 0 0z" fill="#d9481c"/></g><g class="fl f2"><path d="M2 0C-28 0-38-24-28-48-22-62-18-68-18-80-6-72-2-60-2-50 6-66 8-82 4-102 26-86 36-58 34-32 32-12 22 0 2 0z" fill="#f08a2c"/></g><g class="fl f3"><path d="M3 0C-14 0-20-14-14-28-10-38-8-42-7-50 2-44 4-36 5-30 10-40 11-48 10-58 22-46 26-30 24-18 22-6 14 0 3 0z" fill="#ffd27a"/></g>`;
const LOGS = `<g><rect x="-58" y="-10" width="116" height="20" rx="10" fill="#5b3520"/><rect x="-50" y="-7" width="80" height="4" rx="2" fill="#7d4c2e"/><circle cx="56" cy="0" r="10" fill="#c08a58"/><circle cx="56" cy="0" r="5" fill="none" stroke="#8a5a36" stroke-width="2"/><rect x="-44" y="-26" width="86" height="17" rx="8.500" fill="#6b4027" transform="rotate(-9)"/></g>`;
export const fireSvg = (size = 1): string => `<svg class="fire" viewBox="-80 -165 160 185" aria-hidden="true"><g transform="scale(${size})">${FLAMES}</g>${LOGS}</svg>`;

function stones(x: number, y: number, w: number, h: number, seed: number): string {
  let s = seed, out = ''; const next = () => (s = (s*9301 + 49297) % 233280) / 233280;
  for (let r = 0, row = y; row < y + h; row += 36, r++) for (let c = x - (r % 2 ? 26 : 0); c < x + w;) { const sw = 44 + Math.round(next()*40); const l = Math.max(c, x), e = Math.min(c + sw, x + w); if (e - l > 12) out += `<rect x="${l}" y="${row}" width="${e-l-4}" height="${Math.min(32, y+h-row)}" rx="9" class="s${Math.floor(next()*4)}"/>`; c += sw; }
  return out;
}
const LOG_WALL = Array.from({length:10}, (_,i) => `<rect x="0" y="${i*58}" width="1200" height="55" class="log"/><rect x="0" y="${i*58+41}" width="1200" height="14" class="logs"/><rect x="0" y="${i*58+7}" width="1200" height="3" class="logl"/>`).join('');
const CHIMNEY = stones(772,0,276,328,7), SURROUND = stones(740,354,340,206,31);

// rank 0 to 5 decides the size of the fire and what the room holds. frames is a list of picture addresses for the mantel.
let rooms = 0;
export function roomSvg(rank: number, frames: string[], box: string): string {
  const u = ++rooms; // names inside each drawing must differ, or a hidden room blanks the visible one
  const got = (n: number) => rank >= n;
  const shelf = frames.length ? frames.slice(0,4).map((src,i) => `<g transform="translate(${770+i*72} ${i%2?272:266})"><rect width="64" height="${i%2?56:62}" rx="3" fill="#6b4027"/><rect x="2" y="2" width="60" height="4" fill="#9a6a42"/><image href="${src.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}" x="6" y="7" width="52" height="${i%2?43:49}" preserveAspectRatio="xMidYMid slice"/></g>`).join('')
    : `<g><rect x="800" y="286" width="13" height="42" rx="2" fill="#f3e6cf"/><path d="M806 286c-7-8-2-14 1-20 5 7 7 14-1 20z" fill="#f6a545"/><rect x="822" y="300" width="13" height="28" rx="2" fill="#e8d6b8"/><path d="M828 300c-6-7-2-12 1-17 4 6 6 12-1 17z" fill="#f6a545"/><rect x="880" y="270" width="62" height="58" rx="6" fill="#7a4a2c"/><circle cx="911" cy="298" r="21" fill="#f7ecd8"/><path d="M911 285v13l9 6" fill="none" stroke="#3a2418" stroke-width="3" stroke-linecap="round"/><path d="M985 328c-14 0-17-13-12-27l5-11h20l5 11c5 14 2 27-12 27z" fill="#2f5a4b"/><path d="M990 290c-4-18-20-22-24-34 14 0 23 8 26 20 1-16 9-26 21-30 1 18-10 30-20 44z" fill="#4c7c5f"/></g>`;
  return `<svg viewBox="${box}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
<defs><radialGradient id="g-glow${u}"><stop offset="0" stop-color="#ff9a3d" stop-opacity=".62"/><stop offset=".5" stop-color="#ff8a30" stop-opacity=".2"/><stop offset="1" stop-color="#ff8a30" stop-opacity="0"/></radialGradient>
<linearGradient id="g-sky${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sky1"/><stop offset="1" class="sky2"/></linearGradient><clipPath id="c-win${u}"><rect x="604" y="150" width="112" height="150" rx="4"/></clipPath><clipPath id="c-box${u}"><path d="M812 560V440q98-72 196 0v120z"/></clipPath></defs>
${LOG_WALL}
<g clip-path="url(#c-win${u})"><rect x="604" y="150" width="112" height="150" fill="url(#g-sky${u})"/><circle cx="686" cy="180" r="11" class="orb"/><path d="M590 272l44-62 24 30 26-38 50 70z" class="mt"/><path d="M634 210l-15 21 10-3 6 7 7-6 7 1zM684 202l-15 22 10-4 6 7 7-6 9 2z" fill="#fff"/><path d="M596 300v-16q60-18 128 0v16z" class="snow"/><path d="M616 290l10-34 10 34zM694 292l9-30 9 30z" class="fir"/>
<g class="flakes" fill="#fff">${[[612,160],[632,190],[650,155],[668,215],[690,170],[706,205],[622,235],[660,250]].map(([x,y],i) => `<circle cx="${x}" cy="${y}" r="${1.600+i%3*.5}" style="animation-delay:-${i*.9}s"/>`).join('')}</g></g>
<path d="M604 150h112v150H604zM660 150v150M604 225h112" fill="none" class="frame" stroke-width="9"/><rect x="592" y="300" width="136" height="13" rx="3" class="sill"/>
<rect x="0" y="560" width="1200" height="140" class="floor"/><path d="M0 594h1200M0 640h1200M180 560v34M470 594v46M700 560v34M930 640v60M1090 594v46M330 640v60" class="gap"/>
${got(2) ? '<ellipse cx="905" cy="632" rx="225" ry="40" fill="#8d2f22"/><ellipse cx="905" cy="632" rx="192" ry="32" fill="none" stroke="#e9c791" stroke-width="5" stroke-dasharray="16 9"/><ellipse cx="905" cy="632" rx="146" ry="22" fill="#2f5a4b"/><ellipse cx="905" cy="632" rx="96" ry="13" fill="#d9a35c"/>' : ''}
<rect x="768" y="0" width="284" height="330" class="mortar"/>${CHIMNEY}<rect x="736" y="350" width="348" height="210" class="mortar"/>${SURROUND}
<path d="M800 560V434q110-82 220 0v126z" class="mortar"/><path d="M812 560V440q98-72 196 0v120z" fill="#1c0f0a"/>
<g clip-path="url(#c-box${u})"><circle cx="910" cy="530" r="130" fill="url(#g-glow${u})"/></g>

<rect x="716" y="326" width="388" height="30" rx="4" fill="#5b3520"/><rect x="716" y="326" width="388" height="8" rx="4" fill="#8a5a36"/><path d="M744 356h26v16q-22 0-26-16zM1050 356h26q-4 16-26 16z" fill="#46281a"/>
${shelf}
<g><path d="M1090 560v-96q0-34 34-34h52q34 0 34 34v96z" class="ch1"/><path d="M1108 520v-50q0-22 22-22h70v72z" class="ch2"/><rect x="1072" y="492" width="40" height="86" rx="18" class="ch3"/><rect x="1096" y="516" width="120" height="50" rx="12" class="ch3"/><path d="M1084 578h12v20h-12z" fill="#46281a"/></g>
${got(1) ? '<g><path d="M560 0v92" stroke="#2a1a12" stroke-width="3"/><path d="M544 92h32l6 14h-44z" fill="#2a1a12"/><rect x="542" y="106" width="36" height="44" fill="#ffd27a"/><path d="M542 106v44M560 106v44M578 106v44" stroke="#2a1a12" stroke-width="4"/><rect x="536" y="150" width="48" height="8" rx="2" fill="#2a1a12"/><circle cx="560" cy="128" r="80" fill="url(#g-glow${u})"/></g>' : ''}
${got(3) ? '<g><path d="M628 590l8-46h44l8 46z" fill="#a5532f"/><path d="M632 544h52v9h-52z" fill="#c46c42"/><path d="M658 400l-24 46h14l-24 42h15l-25 56h88l-25-56h15l-24-42h14z" fill="#2f5a4b"/><path d="M658 400l24 46h-14l24 42h-15l25 56h-44z" fill="#234538"/></g>' : ''}
${got(4) ? `<g><path d="M480 20q90 62 180 8t180 0 180 2 180-4" fill="none" stroke="#2a1a12" stroke-width="3"/>${[[525,42],[570,49],[620,40],[700,16],[750,17],[800,28],[880,22],[940,17],[1000,29],[1070,28],[1130,18]].map(([x,y]) => `<circle cx="${x}" cy="${y+7}" r="6" fill="#ffd27a"/>`).join('')}</g>` : ''}
${got(5) ? '<g><path d="M790 640q-6-34 44-36 58-2 60 30 0 14-20 14h-70q-12 0-14-8z" fill="#6f4a33"/><path d="M786 628q-4-20 14-22l3-9 8 7 9-6 2 12q8 8 2 20-8 12-24 10-12-2-14-12z" fill="#7d563c"/><path d="M796 622q4 4 8 0M810 621q4 4 7 0" fill="none" stroke="#2a1a12" stroke-width="2" stroke-linecap="round"/><path d="M890 640q-24 14-60 6" fill="none" stroke="#5a3a27" stroke-width="9" stroke-linecap="round"/></g>' : ''}
<ellipse class="glow" cx="910" cy="530" rx="420" ry="330" fill="url(#g-glow${u})"/><g class="blaze" transform="translate(910 540)"><g transform="scale(${(.62+rank*.07).toFixed(2)})">${FLAMES}</g>${LOGS}</g><rect class="dim" x="0" y="0" width="1200" height="700" fill="#120a06"/></svg>`;
}
