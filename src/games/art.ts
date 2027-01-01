// The small pixel pictures of the secret arcade: one for every game, and the things that are used inside the games. Each letter is one square of colour.
export const PAINT: Record<string, string> = { W: '#f8f3ff', P: '#ff5fa8', C: '#4fe0ff', Y: '#ffd84a', G: '#5fe08a', O: '#ff9a4a', V: '#a07bff', R: '#ff5560', B: '#5b8cff', N: '#a8714a', K: '#3b2a66', L: '#c3b8e0', S: '#ffd9a8', D: '#2f9d5c' };
const rows = (s: string) => s.trim().split(/\s+/);
export const ART: Record<string, string[]> = Object.fromEntries(Object.entries({
  // ---- one for every game
  snake: `.......... .GGGGGG... .G....G... .G.GGGG.R. .G.G...... .G.GGGGG.. .G.....G.. .G..WGGG.. .G..GGG... ..........`,
  blocks: `...VVV.... ....V..... .......... .......... .........C YY.......C YY.OOO..RC GG.O.BRRRC .GGPPBBB.C YYGPP.....`,
  bricks: `RRR.RRR.RR .......... OO.OOO.OOO .......... GGG....GGG .......... ....W..... .......... .......... ..CCCCCC..`,
  munch: `VVVVVVVVVV V........V V.CCCC.Y.V V.CWCC...V V.CCCC.Y.V VVV.VVVV.V V....RR..V V.Y.RRRY.V V........V VVVVVVVVVV`,
  mines: `....RR.... ....RRR... ....RR.... ....W..... ....W..... ..LLLLLL.. .LLWLLLLL. .LWLLLLVL. ..LLLLVV.. ..........`,
  tiles: `YYYY..OOOO YYYY..OOOO YYYY..OOOO YYYY..OOOO .......... .......... RRRR..PPPP RRRR..PPPP RRRR..PPPP RRRR..PPPP`,
  flappy: `GG......GG GG......GG GG..NN..GG ...NNNN... ..NNWKNO.. ..NRRRN... ...RRR..GG GG......GG GG......GG GG......GG`,
  words: `GGG.YYY.KK GGG.YYY.KK GGG.YYY.KK .......... GGG.GGG.YY GGG.GGG.YY GGG.GGG.YY .......... GGG.GGG.GG GGG.GGG.GG`,
  road: `....YY.... ...YYYO... ....YY.... LLLLLLLLLL RRR...BBB. RRRR..BBBB LLLLLLLLLL ..OOO...GG .OOOO..GGG LLLLLLLLLL`,
  planets: `....P..... ...PPP.... ....P..... .......... ..BBB..OO. .BCBBBOOOO .BBCBBOYOO .BBBBBOOOO ..BBB..OO. ..........`,
  cut: `.......... .NNN..NNNN NSSS..SSSN NSS..SSSSN NSSS..SSSN NSS..SSSSN NSSS..SSSN .NN..NNNN. .......... ..........`,
  selves: `..CC...Y.. ..CC..YYY. .CCCC..Y.. .CCCC.VV.. ..CC..VV.. ..CC.VVVV. .C..CVVVV. .C..C.VV.. .....V..V. .....V..V.`,
  echo: `....CC.... ..CC..CC.. .C......C. .C..PP..C. C..PWWP..C C..PWWP..C .C..PP..C. .C......C. ..CC..CC.. ....CC....`,
  cat: `O...O..... OO.OO..... OOOOO..... KOKOO..... OOOOO.OOO. .OOOOOOOOO ..OOOOOOOO ..OOOOOOOO ..OOOOOOO. .OO..OO.OO`,
  wires: `Y......... YYYY...... ...Y..CCC. ...Y..CWC. ...YYYCCC. ......C.C. ..YYYY.... ..Y....... YYY....... Y.........`,
  // ---- things
  heart: `.......... ..RR..RR.. .RRRRRRRR. .RWRRRRRR. .RRRRRRRR. ..RRRRRR.. ...RRRR... ....RR.... .......... ..........`,
  robot: `....Y..... ....L..... ..CCCCCC.. ..CKCCKC.. ..CCCCCC.. ....LL.... .CCCCCCCC. .C.CCCC.C. ...C..C... ..CC..CC..`,
  bolt: `....YYY... ...YYY.... ...YYY.... ..YYYYYY.. ....YYY... ...YYY.... ...YY..... ..YY...... ..Y....... ..........`,
  star: `....YY.... ....YY.... ...YYYY... YYYYYYYYYY .YYYYYYYY. ..YYYYYY.. ..YYYYYY.. .YYY..YYY. .YY....YY. ..........`,
  magnet: `RRR....RRR RRR....RRR RRR....RRR RRR....RRR RRR....RRR RRRRRRRRRR .RRRRRRRR. ..RRRRRR.. LL......LL ..........`,
  scared: `BBB....BBB BBB....BBB BBB....BBB BWB....BWB BBB....BBB BBBBBBBBBB .BWBWBWBB. ..BBBBBB.. LL......LL ..........`,
  battery: `....LL.... ..YYYYYY.. ..YYYYYY.. ..BBBBBB.. ..BBWBBB.. ..BWWWBB.. ..BBWBBB.. ..BBBBBB.. ..BBBBBB.. ..........`,
  hammer: `..LLLLLL.. .LLLLLLL.. ..LLLLLL.. ....NN.... ....NN.... ....NN.... ....NN.... ....NN.... ....NN.... ..........`,
  key: `.......... .YYY...... YY.YY..... Y...YYYYYY YY.YY..Y.Y .YYY...Y.Y .......... .......... .......... ..........`,
  picture: `NNNNNNNNNN NCCCCCYYCN NCCCCCYYCN NCCDCCCCCN NCDDDCCDCN NDDDDDDDDN NGGGGGGGGN NNNNNNNNNN .......... ..........`,
  gift: `..YY.YY... ...YYY.... RRRRYRRRR. RRRRYRRRR. .RRRYRRR.. .YYYYYYY.. .RRRYRRR.. .RRRYRRR.. .......... ..........`,
  biscuits: `..LLLLLL.. ..NNNNNN.. .L......L. .L.NN...L. .LNNNN.NL. .L.NNNNNL. .LNNSNN.L. .LNNNNNNL. ..LLLLLL.. ..........`,
}).map(([id, s]) => [id, rows(s)]));
