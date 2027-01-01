// The legal pages, in plain words. They must say what the app really does, so change them when one of these changes: what lib/store.ts, lib/photos.ts or lib/sync.ts keep,
// who is asked for live ideas (lib/ai.ts, lib/puter.ts, api/claude.ts), or where the app stands online. Who runs it, and the date, are in shared/brand.ts.
import { CONTACT, COUNTRY, NAME, OPERATOR, PAPERS_DATE, SITE } from '../../shared/brand';
import { info, PAGES, type Paper } from '../lib/info';

/** Without these three, no page here may look final. */
export const DRAFT = !OPERATOR || !CONTACT || !COUNTRY;
const Who = () => <>{OPERATOR || '[name of the person who runs the app, still to be filled in]'}</>;
const Where = () => <>{COUNTRY || '[country, still to be filled in]'}</>;
const Mail = () => (CONTACT ? <a href={`mailto:${CONTACT}`}>{CONTACT}</a> : <>[email address, still to be filled in]</>);
const Out = ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to} target="_blank" rel="noreferrer">{children}</a>;
const Go = ({ to }: { to: Paper }) => <button type="button" className="link" onClick={() => info.set(to)}>{PAGES[to]}</button>;
const Dated = () => <p className="fine">Last changed on {PAPERS_DATE}.</p>;

const About = () => <>
  <p>{NAME} gives you ideas for things to make with your hands. You walk down a street, go into a room, answer a few questions and get three ideas with steps.</p>
  <p>It is free. There are no adverts, nothing to buy and no account to make.</p>
  <p>Most of it works without live AI, with ideas that were written ahead of time. Live AI is your own choice. <Go to="ai" /> says more.</p>
  <p>It is run by <Who />, in <Where />. The app was built with the help of Claude, an AI made by Anthropic. It does not belong to Anthropic, Puter or Vercel, and they do not stand behind it.</p>
</>;

const Privacy = () => <>
  <p><b>In short:</b> what you save stays in your browser. We have no accounts, no adverts, no visitor counting and no database with your details. We cannot see your projects.</p>
  <h2>Who is responsible</h2><p><Who />, <Where />. Write to <Mail />.</p>
  <h2>What stays on your device</h2><p>Your saved ideas, finished projects, points, photos, answers and settings are kept by your browser. <Go to="storage" /> lists them all, and <Go to="data" /> deletes them.</p>
  <h2>What the host sees</h2><p>Like every website, ours is sent to you by a hosting company, Vercel. It sees your internet address (IP), your browser type and what was asked for, and uses that to run and protect the site. See <Out to="https://vercel.com/legal/privacy-policy">Vercel’s privacy policy</Out>. If you open the app inside Claude, Anthropic is the host, and <Out to="https://www.anthropic.com/legal/privacy">its privacy policy</Out> applies.</p>
  <h2>If you use live AI</h2><p>Only then, these things leave your device: your answers and anything you typed with them, the titles of ideas you already saw, your questions about a step with the steps of that project, and the photo you take of your things.</p>
  <p>On our website they go to <Out to="https://puter.com/privacy">Puter</Out>, a company in Canada, which passes them to an AI company to answer. Puter also gets your IP address and makes an account for you. Puter’s script is fetched only after you open the window about it, and again on later visits while you are signed in. Inside Claude they go to Anthropic through your own Claude account. We get no copy. What these companies do with it is in their own policies.</p>
  <p>Do not type names, addresses, health details or other private things.</p>
  <h2>Photos</h2><p>A photo of a finished project stays in your browser. A photo of your things goes to the AI once. It is made smaller first, which also removes hidden details such as where it was taken. The app does not keep it. Leave people out of the picture.</p>
  <h2>The same projects on more devices</h2><p>Only the owner of the page inside Claude can use this. Their projects are then kept in their own Claude account. For everyone else, projects never leave the browser.</p>
  <h2>Why this is allowed</h2><p>Where the law of the EU or the United Kingdom applies: keeping your projects is what you ask the app to do. Running and protecting the site is a legitimate interest. Live AI happens only because you choose it, and you can stop at any time.</p>
  <h2>Other countries</h2><p>Vercel, Puter, Anthropic and other AI companies may handle data in the United States, Canada and elsewhere. The law there can differ from yours.</p>
  <h2>How long</h2><p>We hold nothing about you. What is in your browser stays until you delete it or the browser clears it. The other companies follow their own policies.</p>
  <h2>Your rights</h2><p>Depending on where you live, you may ask to see, correct, move or delete data about you, and to object to its use. Most of it you can do yourself: <Go to="data" /> deletes it, and “Save a copy” in My museum gives you a file with your projects. For Puter, Vercel or Anthropic, ask them. You can also write to us, or complain to the data protection office of your country.</p>
  <h2>Selling data</h2><p>We do not sell or share your data for adverts, and we do not use it to make decisions about you.</p>
  <h2>Children</h2><p>We do not knowingly collect data from children. Anyone under 18 should ask a parent before using live AI, and Puter is not for children under 13. The ready-made ideas need no data at all.</p>
  <h2>Changes</h2><p>If this page changes, the date below changes too.</p><Dated />
</>;

const Terms = () => <>
  <p>These are the rules for using {NAME}. By using it you agree to them. If you do not agree, please do not use it.</p>
  <h2>Who can use it</h2><p>Anyone, for free. If you are under 18, use it with the permission of a parent, and make things together with an adult.</p>
  <h2>What you get</h2><p>Ideas and steps, to help you start. They are not professional advice. We do not promise that an idea is right, safe for you, or turns out like its picture.</p>
  <h2>You make it, you decide</h2><p>You choose what to make, with which tools and materials, and whether you can do it safely. Read <Go to="safety" /> first, and follow the instructions of your tools and materials.</p>
  <h2>Live AI</h2><p>It is run by other companies, and their terms apply as well: <Out to="https://puter.com/terms">Puter’s terms</Out> on our website, or the terms of your own Claude account inside Claude. Puter may offer you a paid plan. That would be a deal between you and Puter. We never ask you for money.</p>
  <h2>Please do not</h2><p>Attack, overload or copy the app as a whole, use it for anything against the law, or try to get dangerous instructions out of the AI.</p>
  <h2>What you type and photograph</h2><p>It stays yours. Only use photos that you may use.</p>
  <h2>Your projects can get lost</h2><p>They live in your browser only, and a browser can clear them. Keep a copy with “Save a copy” in My museum. We have none to give back.</p>
  <h2>Changes</h2><p>The app is free, so it can change, stop working or end at any moment. We may change these terms, and then the date below changes.</p>
  <h2>What we answer for</h2><p>The app comes as it is, without promises, as far as the law allows. As far as the law allows, we do not pay for damage that comes from using it. Nothing here takes away rights that the law gives you, such as your rights as a consumer, or limits what we answer for when the law forbids that, such as injury caused by our own carelessness, or fraud.</p>
  <h2>Which law</h2><p>The law of <Where />. If you are a consumer, you also keep the protection of the law of the country you live in.</p>
  <h2>Questions</h2><p><Who />, <Mail />.</p><Dated />
</>;

const Safety = () => <>
  <p><b>Making things can hurt you.</b> The safety notes name the main dangers we know of, not all of them. If a step feels wrong, stop.</p>
  <h2>We have not built them all</h2><p>The ready-made ideas were written with the help of AI and checked by reading. We have not built each one. Live ideas are written by AI on the spot, and nobody checks them before you see them. Sizes, strength, drying times and safety notes can be wrong.</p>
  <h2>Before you start</h2><ul>
    <li>Read every step first.</li><li>Read the label of each glue, paint and tool, and do what it says.</li><li>Clear the table, and have good light and fresh air.</li></ul>
  <h2>Always</h2><ul>
    <li>Never work on anything that plugs into the wall. Never open a battery pack.</li>
    <li>Wear eye protection when you drill, saw, hammer or cut wire.</li>
    <li>Cut away from your hand. Clamp small pieces.</li>
    <li>Keep flames, heaters and hot tools away from paper, cloth and fumes, and never leave them alone.</li>
    <li>Never mix cleaning products.</li>
    <li>Do not trust something home-made with a person’s weight, or with a life.</li></ul>
  <h2>Children</h2><p>An adult should read the idea first, stay there the whole time, and do everything that is sharp, hot or electric. Small parts, magnets, cords and small round batteries can kill a small child. Keep them out of reach. Home-made toys have not been tested.</p>
  <h2>If something goes wrong</h2><p>Call the emergency number of your country. If a child may have swallowed a battery or a magnet, get medical help at once, and do not wait for signs. This app cannot help in an emergency.</p>
  <h2>Tell us</h2><p>Did you find an idea that is not safe? Write to <Mail /> with its name.</p><Dated />
</>;

const Ai = () => <>
  <p>{NAME} always shows which ideas come from live AI.</p>
  <h2>“Made by AI”</h2><p>Claude, an AI by Anthropic, wrote this idea for your answers just now, and may have drawn its picture. No person checked it. The app throws away ideas with a few very dangerous things in them, but it cannot catch everything.</p>
  <h2>“Not live AI”</h2><p>A ready-made idea, picked from a list on your answers. These were written ahead of time, also with the help of AI. We read them, but have not built them all.</p>
  <h2>Help and photos</h2><p>“Ask Claude” and “Photo of my things” also use live AI. The short tips in Help do not.</p>
  <h2>Where it can go wrong</h2><p>AI can sound sure and still be wrong about sizes, materials, shops and safety. Check anything important somewhere else. Two people can get almost the same idea, and we do not promise that an idea is new or that nobody owns it.</p>
  <h2>How it reaches the AI</h2><p>On our website through Puter, after you sign in there. Your own Puter account pays for it: first from a free monthly amount, then only if you buy more from Puter. Inside Claude it uses your own Claude account and its limits. Without either you get ready-made ideas, and the app says so.</p>
  <h2>Training</h2><p>We do not train any AI with what you type. What the AI companies do is in their own policies. See <Go to="privacy" />.</p>
  <h2>Stopping</h2><p><Go to="data" /> has a button that signs you out of Puter.</p><Dated />
</>;

const Storage = () => <>
  <p>{NAME} sets no cookies, and there is nothing in it that follows you. It does keep things in your browser, because it has no other place for them. That is why there is no cookie question.</p>
  <h2>What you save</h2><ul><li>Saved ideas, ticked steps, finished projects and points</li><li>Photos of finished projects</li><li>Your last answers and your last 12 ideas</li><li>A running timer</li><li>Small surprises that you have found</li></ul>
  <h2>How you like it</h2><ul><li>Light or dark, sound on or off, tips you have closed</li><li>That you have seen the intro, and, until you close the tab, which page you were on</li></ul>
  <h2>So that it works</h2><ul><li>Which projects you removed, and, for the owner of the page inside Claude, what was last agreed between devices</li><li>That you signed in to Puter</li></ul>
  <h2>Other companies</h2><p>If you use live AI on our website, Puter keeps its own sign-in in this browser, and puter.com may set cookies in its own window, also to measure its use. That happens only after you open the window about Puter. See <Out to="https://puter.com/privacy">Puter’s privacy policy</Out>. Inside Claude, claude.ai has its own cookies.</p>
  <h2>How long, and how to stop</h2><p>It stays until you delete it. <Go to="data" /> removes a part or all of it. Clearing this site’s data in your browser does the same.</p><Dated />
</>;

const Copyright = () => <>
  <p>The app, its 3D places, drawings, sounds and texts: © 2026 to 2027 <Who />, except for the parts below.</p>
  <h2>What you may do</h2><p>Use the app, make the ideas, change them as you like, and share pictures of what you made. Please ask before you copy the app or its collection of ideas.</p>
  <h2>Made with AI</h2><p>Much of the text and code was made with the help of AI. Countries do not agree yet on who owns such work, so we make no promise about that.</p>
  <h2>Work of others</h2><p>Some interface pieces are from <Out to="https://skiper-ui.com">Skiper UI</Out>, <Out to="https://reactbits.dev">React Bits</Out> and <Out to="https://canvasui.dev">Canvas UI</Out>. The fonts are Figtree and Familjen Grotesk. All licences are in <Out to={`${SITE}licenses.txt`}>this list</Out>.</p>
  <h2>Names</h2><p>Claude is a name of Anthropic. Puter, Vercel and other names belong to their owners. We use them only to say what the app works with.</p>
  <h2>Is something here yours?</h2><p>If you think that something in the app copies your work, write to <Mail /> with:</p><ul><li>your name and how to reach you</li><li>what your work is, and where we can see it</li><li>what in the app copies it, such as the name of the idea</li><li>that you own it, or may speak for the owner</li></ul><p>We will look at it, answer you, and take the part away if you are right.</p><Dated />
</>;

const Contact = () => <>
  <p>{NAME} is run by <Who />, in <Where />.</p>
  <p>Email: <Mail /></p>
  <h2>Write to us about</h2><ul><li>an idea that is not safe</li><li>something that does not work. Say which device and browser you use</li><li>your data or your rights</li><li>work that you think was copied</li></ul>
  <p>This is a small free app, so an answer can take some days. Please send no passwords or private photos.</p>
  <h2>Not for us</h2><p>In an emergency, call the emergency number of your country. For your Puter account or its costs, write to Puter. For your Claude account, write to Anthropic. Lost projects we cannot bring back, because we never had them.</p>
</>;

export const PAPERS: Record<Exclude<Paper, 'data'>, () => React.ReactNode> = { about: About, privacy: Privacy, terms: Terms, safety: Safety, ai: Ai, storage: Storage, copyright: Copyright, contact: Contact };
