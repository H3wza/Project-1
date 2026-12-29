// ---- project pictures. The page draws the setting, so every picture matches. Claude draws only the object.
const SETTINGS = [['#46695b','#3b5a4e'],['#b5764a','#a4683f'],['#8c4a35','#7c3f2c'],['#5d6b6e','#505d60']];
export const BLANK = `<g><path d="M132 215v-78l68-24 68 24v78z" fill="#d6a878"/><path d="M200 113l68 24v78h-68z" fill="#bd8c5c"/><path d="M132 137l68 20 68-20-68-24z" fill="#e7c398"/><path d="M200 157v58" stroke="#a4744a" stroke-width="3"/><path d="M160 127l68 23v20l-14-7-10 9v-15l-68-24z" fill="#a8401b"/><path d="M292 215l10-86 10 86z" fill="#f0d9b5"/><path d="M297 172h10l5 43h-20z" fill="#a8401b"/></g>`;
export function pictureUrl(i: { id: string; pic?: string }): string {
  const n = [...i.id].reduce((a,c) => a + c.charCodeAt(0), 0) % SETTINGS.length, [wall, dark] = SETTINGS[n];
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><defs><radialGradient id="page-l" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient></defs><rect width="400" height="260" fill="${wall}"/><path d="M0 52h400M0 104h400M0 156h400" stroke="${dark}" stroke-width="4"/><rect width="400" height="260" fill="url(#page-l)"/><rect y="205" width="400" height="55" fill="#7a4a2c"/><rect y="205" width="400" height="6" fill="#a87248"/><path d="M0 236h400" stroke="#653b22" stroke-width="3"/><ellipse cx="200" cy="218" rx="112" ry="9" fill="#3a2418" opacity=".38"/>${i.pic || BLANK}</svg>`);
}
// Keeps plain shapes only. The result is shown as an image, where scripts and links cannot run.
export function cleanArt(text: unknown): string {
  if (typeof text !== 'string' || text.length < 80 || text.length > 14000) return '';
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${text.replace(/<\/?svg[^>]*>/g,'')}</svg>`, 'image/svg+xml');
  if (doc.querySelector('parsererror')) return '';
  const ok = ['g','path','rect','circle','ellipse','line','polyline','polygon','defs','lineargradient','radialgradient','stop','clippath'];
  for (const el of [...doc.documentElement.querySelectorAll('*')]) {
    if (!ok.includes(el.localName.toLowerCase())) { el.remove(); continue; }
    for (const a of [...el.attributes]) if (/^on|^style$|href$/i.test(a.name) || /url\((?!['"]?#)/i.test(a.value)) el.removeAttribute(a.name);
  }
  if (doc.querySelectorAll('path,rect,circle,ellipse,polygon').length < 3) return '';
  return [...doc.documentElement.childNodes].map(n => new XMLSerializer().serializeToString(n)).join('').replaceAll(' xmlns="http://www.w3.org/2000/svg"','');
}
