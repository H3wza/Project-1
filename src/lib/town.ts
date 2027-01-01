// The drawn street, for devices that cannot show it in 3D. The drawing is 1200 by 700.
import type { Stop } from '../three/street';
import { ROOMS, type Room } from '../rooms';
import { aside } from './places';
import { season } from './season';

/** Where each building is in the drawing: left, top, right, bottom, then the point its name sits on. */
const SPOTS: Record<Stop, number[]> = { museum: [440, 220, 760, 610, 600, 322], lodge: [500, 250, 700, 520, 600, 300], decor: [130, 200, 310, 590, 220, 400], gift: [316, 270, 486, 570, 401, 405], useful: [714, 270, 884, 570, 799, 405], elec: [890, 200, 1070, 590, 980, 400], arcade: [78, 500, 128, 596, 103, 512] };
const fit = () => { const k = Math.max(innerWidth / 1200, innerHeight / 700); return { k, x: (innerWidth - 1200 * k) / 2, y: innerHeight - 700 * k }; };
/** The museum is on the drawing to the side, and everything else is on the street. */
const here = () => Object.entries(SPOTS).filter(([id]) => (id === 'museum') === aside.get());
export const townTags = () => { const { k, x, y } = fit(); return Object.fromEntries(here().map(([id, s]) => [id, [x + s[4] * k, y + s[5] * k] as [number, number]])); };
export function townPick(px: number, py: number) { const { k, x, y } = fit(), a = (px - x) / k, b = (py - y) / k; return (here().find(([, s]) => a > s[0] && a < s[2] && b > s[1] && b < s[3])?.[0] ?? null) as Stop | null; }

const win = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="lit"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}M${x} ${y}h${w}v${h}h-${w}z" class="sash"/><path d="M${x - 5} ${y + h + 2}h${w + 10}v6h-${w + 10}z" class="ledge"/>`;
const lamp = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cy="-104" r="52" fill="url(#t-glow)"/><path d="M-3 0v-96h6V0zM-9 0h18v-6H-9z" class="ink"/><path d="M-9-96h18l3-20h-24z" class="lit"/><path d="M-14-116h28l-14-10z" class="ink"/></g>`;
const tree = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0l2-70-26-34M-3-60l30-40M-1-70v-52" class="bough"/><g class="crown"><circle cx="-30" cy="-112" r="30"/><circle cx="28" cy="-110" r="32"/><circle cy="-140" r="36"/><circle cy="-100" r="28"/></g></g>`;
const shop = (id: Stop, x: number, foot: number, w: number, floors: number, wall: string, paint: string, right: boolean) => {
  const top = foot - 122 - floors * 82, d = right ? x + w - 46 : x + 14, v = right ? x + 14 : x + 56, shut = right ? d + 32 : d;
  return `<g><path d="M${x} ${top}h${w}v${foot - top}h-${w}z" class="${wall}"/><path d="M${x - 5} ${top}l14-54h${w - 18}l14 54z" class="slates"/><path d="M${right ? x + 12 : x + w - 40} ${top - 82}h28v46h-28z" class="${wall}"/>
${Array.from({ length: floors }, (_, i) => win(x + w * 0.16, top + 18 + i * 82, 34, 48) + win(x + w * 0.84 - 34, top + 18 + i * 82, 34, 48)).join('')}
<path d="M${x} ${foot - 122}h${w}V${foot}h-${w}z" fill="${paint}"/><path d="M${x - 3} ${foot - 126}h${w + 6}v7h-${w + 6}z" class="trim"/><rect x="${v}" y="${foot - 82}" width="${w - 72}" height="56" class="lit"/><path d="M${v + (w - 72) / 3} ${foot - 82}v56M${v + (w - 72) * 2 / 3} ${foot - 82}v56" stroke="${paint}" stroke-width="4"/>
<path d="M${d} ${foot}v-80h32v80z" class="lit"/><g class="swing" data-id="${id}" style="transform-origin:${shut}px 0"><path d="M${d} ${foot}v-80h32v80z" fill="${paint}" stroke="#0005" stroke-width="2"/><path d="M${d + 6} ${foot - 73}h20v30h-20z" class="lit"/></g><ellipse cx="${x + w / 2}" cy="${foot + 8}" rx="${w * 0.6}" ry="16" fill="url(#t-glow)"/></g>`;
};
/** A shop with a room of its own is painted the way that room says. The others stay plain until they open. */
const side = (id: Stop, r: Room, x: number, foot: number, w: number, floors: number, wall: string, paint: string, right: boolean) => (r.open ? shop(id, x, foot, w, floors, r.outside.wall, r.outside.paint, right) + r.outside.art : shop(id, x, foot, w, floors, wall, paint, right));
const pillar = (x: number) => `<path d="M${x - 8} 562h16v-130h-16zM${x - 12} 432h24v-9h-24zM${x - 12} 570h24v-10h-24z" class="ashlar"/>`;
const tall = (x: number) => `<path d="M${x - 17} 536v-92a17 17 0 0 1 34 0v92z" class="lit"/><path d="M${x} 427v109M${x - 17} 468h34M${x - 17} 500h34M${x - 17} 536v-92a17 17 0 0 1 34 0v92z" class="sash"/><path d="M${x - 23} 536h46v7h-46z" class="ledge"/>`;
const museum = `<g><path d="M1190 340l21-46 21 46z" class="lit"/><path d="M1170 340h82v-14h-82z" class="trim"/><path d="M1096 352h230v226h-230z" class="brick"/><path d="M1090 340h242v14h-242zM1096 560h230v18h-230z" class="ashlar"/>${tall(1122)}${tall(1300)}
<path d="M1190 562v-98a21 21 0 0 1 42 0v98z" class="lit"/><g class="swing" data-id="museum" style="transform-origin:1190px 0"><path d="M1190 562v-118h42v118z" class="door"/></g>${[1158, 1180, 1242, 1264].map(pillar).join('')}
<path d="M1142 423h138v-24h-138zM1136 399l75-38 75 38z" class="ashlar"/><text x="1211" y="417" text-anchor="middle" class="carved">MUSEUM</text><path d="M1146 562h130v8h-130zM1138 570h146v9h-146zM1130 579h162v9h-162z" class="ashlar"/><ellipse cx="1211" cy="596" rx="110" ry="16" fill="url(#t-glow)"/></g>`;
export const TOWN = `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" class="${season}" aria-hidden="true">
<defs><linearGradient id="t-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sk1"/><stop offset="1" class="sk2"/></linearGradient><radialGradient id="t-glow"><stop offset="0" stop-color="#ffb35c" stop-opacity=".7"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="700" fill="url(#t-sky)"/><g class="stars">${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 271) % 1200}" cy="${(i * 97) % 270}" r="${0.8 + (i % 3) * 0.5}"/>`).join('')}</g><circle cx="760" cy="92" r="24" class="moon"/>
<path d="M0 520h1200v180H0z" class="pave"/><path d="M540 520h120l250 180H290z" class="road"/><path d="M540 520L290 700h-26l262-180zM660 520l250 180h26L674 520z" class="kerb"/>
<path d="M0 330h120v250H0zM1080 330h120v250h-120z" class="far"/><path d="M-10 330l20-52h110l14 52zM1066 330l14-52h110l20 52z" class="slates"/>
<g><path d="M512 400h176v120H512z" class="plaster"/><path d="M496 402l104-128 104 128z" class="plaster"/><path d="M600 262L484 404h22l94-116 94 116h22z" class="slates"/><path d="M640 236h26v88l-26-32z" class="rock"/><g class="puffs"><circle cx="654" cy="216" r="12"/><circle cx="668" cy="190" r="18"/><circle cx="690" cy="158" r="25"/></g><path d="M512 400h176M512 520V400M688 520V400M556 520V400M644 520V400M530 362h140M568 400v-86M632 400v-86M512 400l44 40M688 400l-44 40" class="timber"/>${win(520, 436, 28, 34)}${win(652, 436, 28, 34)}${win(584, 330, 32, 26)}<path d="M582 446h36v74h-36z" class="lit"/><g class="swing" data-id="lodge" style="transform-origin:582px 0"><path d="M582 446h36v74h-36z" class="door"/></g><ellipse cx="600" cy="528" rx="90" ry="14" fill="url(#t-glow)"/></g>
${side('gift', ROOMS.ribbon, 318, 562, 166, 1, 'brick', '#6e2230', true)}${side('useful', ROOMS.wood, 716, 562, 166, 1, 'brick', '#274d40', false)}${side('decor', ROOMS.art, 132, 584, 178, 2, 'buff', '#27495c', true)}${side('elec', ROOMS.spark, 890, 584, 178, 2, 'buff', '#26373f', false)}
<path d="M897 467h164v-20H897z" fill="#10181e"/><text x="979" y="463" text-anchor="middle" class="neon">The Spark Shop</text><path d="M1010 244v-56M992 196h36M998 206h24" stroke="#1f1e1e" stroke-width="3" fill="none"/><g transform="translate(990 558)"><path d="M-9-8h18v-14q0-6-9-6t-9 6zM-12-30h24v-14h-24z" fill="#efe9dd"/><path d="M-9-33h18v-8H-9z" fill="#10171b"/><path d="M-6-37h3M3-37h3" stroke="#a9ecff" stroke-width="3"/></g>
<path d="M0 330h124v254H0z" class="brick"/>${win(28, 372, 40, 56)}<path d="M82 512h42v74H82z" class="ledge"/><path d="M87 517h32v69H87z" fill="#ff7fc4"/><g class="swing" data-id="arcade" style="transform-origin:87px 0"><path d="M87 517h32v69H87z" fill="#7d2430" stroke="#0005" stroke-width="2"/><circle cx="113" cy="554" r="2.4" fill="#ffd27a"/></g>
${tree(24, 650, 1.5)}${tree(1140, 650, 1.5)}${lamp(500, 590, 0.9)}${lamp(700, 590, 0.9)}${lamp(300, 680, 1.4)}${lamp(900, 680, 1.4)}
${season === 'winter' ? `<g transform="translate(440 672)"><circle cy="-22" r="24" class="man"/><circle cy="-58" r="18" class="man"/><circle cy="-88" r="13" class="man"/><path d="M0-88l17 4-17 3z" fill="#e07a2b"/><path d="M-13-102h26v-4h-6v-16H-7v16h-6z" class="ink"/><path d="M-14-74h28v7h-28z" class="post"/><circle cx="-4" cy="-92" r="1.6"/><circle cx="6" cy="-92" r="1.6"/></g><g class="snowing">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 353) % 1200}" cy="${(i * 137) % 700}" r="${1.6 + (i % 3) * 0.8}" style="animation-delay:-${(i * 0.7) % 9}s"/>`).join('')}</g>` : ''}
</svg>`;

const flakes = `<g class="snowing">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 353) % 1200}" cy="${(i * 137) % 700}" r="${1.6 + (i % 3) * 0.8}" style="animation-delay:-${(i * 0.7) % 9}s"/>`).join('')}</g>`;
const home = (x: number, w: number, wall: string, paint: string) => `<path d="M${x} 300h${w}v290h-${w}z" class="${wall}"/><path d="M${x - 8} 302l16-66h${w - 16}l16 66z" class="slates"/><path d="M${x + w - 64} 196h38v62h-38z" class="${wall}"/>${win(x + w * 0.16, 336, 46, 66)}${win(x + w * 0.84 - 46, 336, 46, 66)}${win(x + w * 0.84 - 52, 470, 58, 66)}<path d="M${x + w * 0.16} 592v-122h50v122z" fill="${paint}"/><path d="M${x + w * 0.16 + 5} 474h40v14h-40z" class="lit"/>`;
/** What is to the right of you on the drawn street: the museum on its square. */
export const SIDE = `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" class="${season}" aria-hidden="true">
<defs><linearGradient id="t-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sk1"/><stop offset="1" class="sk2"/></linearGradient><radialGradient id="t-glow"><stop offset="0" stop-color="#ffb35c" stop-opacity=".7"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="700" fill="url(#t-sky)"/><g class="stars">${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 313) % 1200}" cy="${(i * 89) % 210}" r="${0.8 + (i % 3) * 0.5}"/>`).join('')}</g>
<path d="M0 560h1200v140H0z" class="pave"/>${home(-60, 230, 'brick', '#33373d')}${home(806, 230, 'buff', '#c79a3c')}${home(1036, 230, 'brick', '#7d2430')}
${tree(300, 604, 1.7)}<path d="M176 606h250M176 572h250${Array.from({ length: 13 }, (_, i) => `M${182 + i * 20} 612v-50`).join('')}" class="rail"/>
<path d="M500 604h200l70 96H430z" class="road"/><g transform="translate(-913.75 -135) scale(1.25)">${museum}</g>
${lamp(366, 668, 1.4)}${lamp(834, 668, 1.4)}${season === 'winter' ? flakes : ''}
</svg>`.replaceAll('t-sky', 's-sky').replaceAll('t-glow', 's-glow');

const cloud = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-110 30a34 34 0 0 1 14-65 52 52 0 0 1 96-22 44 44 0 0 1 74 26 32 32 0 0 1 32 61z"/></g>`;
/** The drawn sky for the intro. It has no buildings in it. */
export const SKY = `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" class="${season}" aria-hidden="true">
<defs><linearGradient id="h-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sk1"/><stop offset="1" class="sk2"/></linearGradient></defs>
<rect width="1200" height="700" fill="url(#h-sky)"/><g class="stars">${Array.from({ length: 90 }, (_, i) => `<circle cx="${(i * 271) % 1200}" cy="${(i * 97) % 520}" r="${0.8 + (i % 3) * 0.5}"/>`).join('')}</g><circle cx="860" cy="130" r="38" class="moon"/>
<g class="cloud back">${cloud(220, 420, 1.3)}${cloud(980, 380, 1.5)}${cloud(620, 520, 1.7)}</g><g class="cloud mid">${cloud(60, 580, 2.4)}${cloud(1130, 600, 2.5)}${cloud(560, 690, 2.6)}</g><g class="cloud near">${cloud(290, 760, 3)}${cloud(900, 770, 3.1)}</g>
${season === 'winter' ? `<g class="snowing">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 353) % 1200}" cy="${(i * 137) % 700}" r="${1.6 + (i % 3) * 0.8}" style="animation-delay:-${(i * 0.7) % 9}s"/>`).join('')}</g>` : ''}
<g class="first-look"><rect width="1200" height="700"/><g class="rings" transform="translate(90 -24) scale(.85)"><ellipse cx="600" cy="345" rx="262" ry="112" transform="rotate(-20 600 345)"/><ellipse cx="600" cy="345" rx="238" ry="80" transform="rotate(54 600 345)"/></g>
<g transform="translate(90 -24) scale(.85) rotate(11 600 345)"><circle cx="600" cy="312" r="46" class="lit"/><g class="wire"><path d="M566 436C562 396 500 372 500 296a100 100 0 0 1 200 0c0 76-62 100-66 140"/><path d="M590 436C588 390 552 360 552 292q0-94 48-96 48 2 48 96c0 68-36 98-38 144"/><path d="M566 438q34 20 68 2M566 462q34 20 68 2M566 486q34 20 68 2M580 508q20 14 40 1"/></g></g></g>
</svg>`;

/** The drawn museum room, seen from its door. The frames themselves are on the page. */
export const HALL = `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="m-glow"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="700" class="h-wall"/><path d="M0 0h1200L930 130H270z" class="h-ceil"/><path d="M430 0h340l-60 96H490z" class="h-sky"/><path d="M600 0v96M515 0l30 96M685 0l-30 96" class="h-bar"/><path d="M0 0l270 130v300L0 620z" class="h-side"/><path d="M1200 0L930 130v300l270 190z" class="h-side"/>
<path d="M270 330h660v100H270zM270 330v100L0 620V430zM930 330v100l270 190V430z" class="h-oak"/><path d="M270 330h660v7H270z" class="h-rail"/><path d="M0 620l270-190h660l270 190v80H0z" class="floor"/><path d="M500 430h200l110 270H390z" class="h-rug"/>
${[360, 540, 720].map(x => `<rect x="${x}" y="176" width="120" height="84" class="h-frame"/><rect x="${x + 9}" y="185" width="102" height="66" class="h-art"/><ellipse cx="${x + 60}" cy="205" rx="110" ry="84" fill="url(#m-glow)"/>`).join('')}</svg>`;
