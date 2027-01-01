// Help that works for everyone, also without Claude: what to use when something is missing, and what to check when a step goes wrong.
// The first line that fits is shown, so put the more exact ones first. Never offer a swap that makes a project less safe.
const SWAPS: [RegExp, string][] = [
  [/solder/i, 'Twist the wires together tightly and wrap the join in electrical tape, or use a small screw connector. Both are fine for battery projects.'],
  [/craft knife|cutting mat/i, 'Use sharp scissors. To start a hole in the middle of card, push a pencil through into a ball of sticky tack, then cut from there.'],
  [/glue gun/i, 'Use strong craft glue or wood glue. Press the parts together with tape, clips or a heavy book while it dries, for about an hour.'],
  [/wood glue/i, 'White school glue also holds wood. Use a thin layer on both sides, clamp or weigh it down, and leave it overnight.'],
  [/fabric glue/i, 'Sew it with a needle and thread instead. Small, close stitches hold better than glue.'],
  [/\bglue\b/i, 'For paper and card, double-sided tape or a paste of flour and water works. For wood, plastic or metal you do need a strong glue.'],
  [/double-sided|sticky tack|glue dots/i, 'Roll a piece of normal tape into a ring with the sticky side out.'],
  [/electrical tape/i, 'For battery projects, a few layers of any strong, dry tape will cover a join.'],
  [/masking tape/i, 'Use any tape, but press it on your sleeve first. That makes it less sticky, so it comes off cleanly.'],
  [/\btape\b/i, 'For paper and card, use glue and hold it with pegs or paper clips until it is dry.'],
  [/battery holder/i, 'There is no safe swap for this one. The holder keeps the batteries from touching metal and getting hot. They are cheap in online shops and hardware shops, and often sit inside broken battery toys.'],
  [/resistor/i, 'Do not leave it out, because the light can burn out. You can use a ready-made battery string light instead of the loose parts.'],
  [/\bLEDs?\b/i, 'Take the lights from a ready-made battery string light, or use the whole string.'],
  [/string lights?|fairy lights?|tea ?lights?|battery candle/i, 'A small torch, or any little battery light, works inside too. Do not use a real candle.'],
  [/buzzer/i, 'Use a small light instead. It then shows you when it works, and makes no sound.'],
  [/motor/i, 'Look inside a broken battery toy. Never take one from something that plugs into the wall.'],
  [/copper tape/i, 'Cut kitchen foil into thin strips and stick them down with glue. Press the parts on firmly with tape.'],
  [/\bwires?\b/i, 'For battery projects, use wire from an old headphone cable or a broken toy. To shape something, a wire coat hanger or pipe cleaners work.'],
  [/switch/i, 'Use a paper clip that touches two metal pins. Turn it away to switch off.'],
  [/breadboard/i, 'Twist the wires of the parts together and tape each join.'],
  [/\bdrill\b/i, 'In thin wood, turn a screw in and out to make the hole. In card, push a pencil through into sticky tack. For thick wood you do need a drill.'],
  [/\bsaw\b/i, 'Ask at the shop: many hardware shops cut wood to size. Thin sticks can be cut a little all round with a knife and then snapped.'],
  [/screwdriver/i, 'For a screw with one line, use the edge of an old coin. For other screws you do need the right one, so that they do not get damaged.'],
  [/\bhammer\b/i, 'Use a smooth, heavy stone with a piece of wood in between. Keep your fingers well away.'],
  [/clamps?\b/i, 'Use heavy books, strong tape or thick rubber bands while the glue dries.'],
  [/sandpaper/i, 'For small edges, a nail file works. On soft wood you can rub with a rough stone.'],
  [/hooks?\b/i, 'Use a strong nail or screw put in at a slant, or a cut piece of wire coat hanger.'],
  [/eyelets?|grommets?/i, 'Put tape on both sides of the spot before you make the hole. It then does not tear.'],
  [/needle/i, 'If there is no needle, use fabric glue, or cut narrow slits and lace a ribbon through them.'],
  [/embroidery|thread|yarn|wool/i, 'Use any strong string, thin ribbon, or strips cut from an old T-shirt.'],
  [/\b(string|twine|cord|ribbon|rope)\b/i, 'Use wool, a shoelace, or a strip cut from an old T-shirt.'],
  [/felt/i, 'Use cloth that does not fray, such as fleece, or an old jumper washed hot so that it shrinks.'],
  [/stuffing|filling/i, 'Cut old socks or T-shirts into small pieces, or open an old pillow.'],
  [/\b(fabric|cloth|cotton|linen|canvas|denim|jeans|shirt|sheet|pillowcase|trousers)\b/i, 'Use any old cloth that feels about as thick: a pillowcase, a tea towel, a shirt or a tablecloth.'],
  [/air-dry clay|\bclay\b/i, 'Make salt dough: 2 cups of flour, 1 cup of salt and about 1 cup of water. Dry it for a few days. It is not for food or water.'],
  [/varnish|sealer/i, 'Brush on white glue mixed with a little water. It looks milky and dries clear, but it is not waterproof.'],
  [/acrylic|paints?\b/i, 'Cover it with coloured paper or magazine pages and glue, or use felt pens on light surfaces.'],
  [/brush/i, 'Use a piece of sponge, a cotton bud or the tip of a cloth.'],
  [/hole punch/i, 'Push a pencil through the paper into a piece of sticky tack.'],
  [/bone folder/i, 'Use the back of a spoon to press folds flat.'],
  [/ruler|tape measure/i, 'Use the edge of a book for straight lines. An A4 sheet is 21 cm by 29.7 cm, so you can measure with it.'],
  [/compass/i, 'Draw around a cup, a bowl or a plate.'],
  [/\b(card|cardboard|cardstock)\b/i, 'Use cereal boxes for thin card and parcel boxes for thick card. Two thin pieces glued together make a thick one.'],
  [/\b(paper|magazines?|newspaper)\b/i, 'Use old maps, envelopes, wrapping paper or paper bags.'],
  [/\bjars?\b/i, 'Use a drinking glass or a clear plastic pot. With plastic, keep it away from anything hot.'],
  [/\b(tins?|cans?)\b/i, 'Use a jar, a plastic pot or a strong card tube.'],
  [/shoebox|\bbox\b/i, 'Fold one from strong card and tape the corners.'],
  [/plastic bottle/i, 'Use a clean milk or juice carton.'],
  [/\b(plank|scrap wood|wood scraps?|plywood|board)\b/i, 'Look at old shelves, crates or broken furniture. For small, light things, three layers of thick card glued together can do.'],
  [/\b(dowel|stick|branch|skewers?|lolly sticks?|craft sticks?|chopsticks?)\b/i, 'Use a straight stick from outside that lies on the ground, a pencil, or a chopstick.'],
  [/magnets?/i, 'Use sticky-back hooks or double-sided tape instead.'],
  [/beads?|buttons?/i, 'Cut small pieces from straws or thick paper, and roll them into beads.'],
  [/rubber bands?|elastic/i, 'Cut a ring from a bicycle inner tube or a rubber glove.'],
  [/potting|compost|\bsoil\b/i, 'There is no good swap. Soil from the garden can be too heavy for pots, so mix it with some sand.'],
  [/scissors/i, 'For paper, fold it sharply and tear it along a ruler. For cloth, you do need scissors.'],
  [/pencil|\bpens?\b|marker/i, 'Use anything that leaves a mark, such as chalk, a crayon, or a thin piece of soap on dark cloth.'],
];
/** What to use instead of this thing, or nothing if we know no good swap. */
export const swapFor = (thing: string) => SWAPS.find(([is]) => is.test(thing))?.[1] ?? '';

const FIXES: [RegExp, string][] = [
  [/\b(LED|battery|batteries|buzzer|motor|wires?|circuit|switch)\b/i, 'Check these in order: the batteries face the right way, every metal part really touches, and the light or buzzer is not the wrong way round. Swap its two wires to test that.'],
  [/\b(solder)/i, 'Heat the two parts first, for about two seconds, and then touch them with the solder. If it forms a ball, the parts were too cold.'],
  [/\b(sew|stitch|needle|hem)\b/i, 'If the cloth bunches up, your thread is pulled too tight. Cut the last few stitches, smooth the cloth flat, and pull gently.'],
  [/\b(knot|weave|wrap|braid|plait|tie)\b/i, 'Undo only the last two or three moves, and look at a part that came out well. Then do the next one slowly in the same way.'],
  [/\b(saw|drill|screw|nail|hammer)\b/i, 'Fix the wood so that it cannot move before you go on. For a screw, make a thinner hole first, so that the wood does not split.'],
  [/\b(paint|varnish|brush)\b/i, 'If it looks streaky, let it dry fully and add another thin coat. Two or three thin coats look better than a thick one.'],
  [/\b(clay|dough)\b/i, 'If it cracks, rub a little water into the crack with your finger and smooth it over. If it is too sticky, let it rest for ten minutes.'],
  [/\b(glue|stick|tape)\b/i, 'If it does not hold, wipe both sides clean and dry, use a thin layer, and press for a full minute. Then leave it alone until it is dry.'],
  [/\b(cut|trim|slice|snip)\b/i, 'If the edge is rough, cut a little at a time. With thick card, make several light cuts along the same line and do not press hard.'],
  [/\b(fold|crease|bend)\b/i, 'If the fold is not sharp, draw a line first, press along it with the back of a spoon, and then fold.'],
  [/\b(draw|mark|measure)\b/i, 'Draw with light pencil lines first, and check the size twice before you cut anything.'],
];
/** What people most often get wrong in a step like this one. */
export const fixFor = (step: string) => FIXES.find(([is]) => is.test(step))?.[1] ?? '';

const PLAIN = new Set(['with', 'from', 'pair', 'some', 'small', 'large', 'thin', 'thick', 'clean', 'clear', 'strong', 'piece', 'pieces', 'about', 'each', 'that', 'sheet', 'sheets', 'long', 'wide']);
const words = (t: string) => (t.toLowerCase().match(/\p{L}{3,}/gu) ?? []).map(w => w.replace(/s$/, '')).filter(w => !PLAIN.has(w));
/** The things that this step talks about come first. */
export function inStep(things: string[], step: string): string[] { const said = new Set(words(step)), hit = (t: string) => words(t).some(w => said.has(w)); return [...things.filter(hit), ...things.filter(t => !hit(t))]; }
