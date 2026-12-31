// The 3D world behind every page: a studio of soft light with glass bubbles in it. One unit is one pixel of the page, so a bubble can float exactly where a page asks for it.
// Each picture is made in four steps: the light with the big headlines (class "deep"), then the glass ribbon and the objects in front of them, then the bubbles that bend it, then the glass panels of the page that bend and frost all of that.
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { areaOf, type Tint } from '../areas';
import { bursts, orbs, type Orb } from '../lib/orbs';
import { BACK, COPY, DROPS, FULL, LENS, ORB_F, ORB_V, PANELS, RIBBON_F, RIBBON_V } from './shaders';
import { model, photo, pieces, thing, type Pieces, type Thing } from './things';

export interface World { colours(t: Tint, dark: boolean, now?: boolean): void; end(): void }
interface Live { orb: Orb; ball: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; hold: T.Group; what: Thing | null; sign: string; x: number; y: number; r: number; /** Where it still has to come from, after a change of page. */ dx: number; dy: number; dr: number; life: number; speed: number; gone: number; yaw: number; pitch: number; turn: number; spin: number; grown: number; born: number; bornSpeed: number; cheer: number; /** The beads it bursts into, and how far they are: 0 is the old shape, 1 the new one. */ bits: Pieces | null; flight: number; old: Thing | null; seed: number; ax: number; ay: number; near: number }
interface Panel { el: Element; now: number[]; speed: number[]; veil: number; round: number; age: number; left: boolean }
const FOV = 22, clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const signOf = ({ inside: i }: Orb) => ('thing' in i ? i.thing : i.photo ? 'photo' + i.photo : `${i.idea.id} ${i.idea.pic?.length ?? 0}`);

export function createWorld(canvas: HTMLCanvasElement, calm: boolean, lost: () => void, slow: () => void): World {
  const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }), small = matchMedia('(pointer:coarse)').matches;
  gl.autoClear = false; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.outputColorSpace = T.LinearSRGBColorSpace; // the last step does the colours itself
  canvas.addEventListener('webglcontextlost', lost);
  const pmrem = new T.PMREMGenerator(gl), env = pmrem.fromScene(new RoomEnvironment(), 0.03).texture; pmrem.dispose();
  const eye = new T.PerspectiveCamera(FOV, 1, 10, 9000), flat = new T.Camera(), quad = new T.PlaneGeometry(2, 2), size = new T.Vector2(1, 1);
  const full = (frag: string, uniforms: Record<string, T.IUniform>) => { const m = new T.Mesh(quad, new T.ShaderMaterial({ vertexShader: FULL, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false })); m.frustumCulled = false; m.renderOrder = -10; return m; };
  const col = { ground: new T.Color(), glow: new T.Color(), warm: new T.Color(), act: new T.Color(), paper: new T.Color() }, goal = { ground: new T.Color(), glow: new T.Color(), warm: new T.Color(), act: new T.Color(), paper: new T.Color() }, night = { value: 0 }, time = { value: 0 }; let nightGoal = 0;
  const target = (mips: boolean) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, generateMipmaps: mips, minFilter: mips ? T.LinearMipmapLinearFilter : T.LinearFilter, depthBuffer: true });
  const zero = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }), first = target(false), second = target(true), aspect = { value: 1 }, ratio = { value: 1 };

  const behind = new T.Scene(), things = new T.Scene(), glass = new T.Scene(), last = new T.Scene(); things.environment = env; things.environmentIntensity = 0.62;
  behind.add(full(BACK, { ground: { value: col.ground }, glow: { value: col.glow }, warm: { value: col.warm }, act: { value: col.act }, t: time, aspect, dark: night })); things.add(full(COPY, { from: { value: zero.texture } }));
  glass.add(full(COPY, { from: { value: first.texture } }));
  const rects = Array.from({ length: PANELS }, () => new T.Vector4()), kinds = Array.from({ length: PANELS }, () => new T.Vector4()), drops = Array.from({ length: DROPS }, () => new T.Vector4(0, 0, -99, 0)), counts = { panels: { value: 0 }, drops: { value: DROPS } };
  last.add(full(LENS, { from: { value: second.texture }, rect: { value: rects }, kind: { value: kinds }, drop: { value: drops }, ...counts, size: { value: size }, paper: { value: col.paper }, glow: { value: col.glow }, act: { value: col.act }, dark: night, ratio }));
  const phase = { value: 0 }, lie = { value: new T.Vector3(0.16, 0.1, 1.1) }, ribbon = new T.Mesh(new T.PlaneGeometry(1, 1, small ? 160 : 260, 60), new T.ShaderMaterial({ vertexShader: RIBBON_V, fragmentShader: RIBBON_F, side: T.DoubleSide, uniforms: { from: { value: zero.texture }, glow: { value: col.glow }, warm: { value: col.warm }, act: { value: col.act }, dark: night, size: { value: size }, t: time, phase, lie } })); ribbon.frustumCulled = false; things.add(ribbon);
  const chrome = new T.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.13, envMapIntensity: 1.5 }), balls = [[0.3, 0.3, -170, 0.042], [0.2, -0.41, 60, 0.026], [0.41, -0.41, 30, 0.04]].map(([x, y, z, r], i) => { const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), chrome); m.castShadow = true; things.add(m); return { m, x, y, z, r, i }; });
  const sun = new T.DirectionalLight('#fff6ea', 2.5), fill = new T.DirectionalLight('#dfeaff', 0.55); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.normalBias = 1.2; sun.shadow.bias = -0.0006; sun.shadow.radius = 4; things.add(sun, sun.target, fill, new T.HemisphereLight('#ffffff', '#8e98a4', 0.5));

  const sphere = new T.IcosahedronGeometry(1, small ? 14 : 22), tiny = new T.IcosahedronGeometry(1, 6);
  const bubble = (geo: T.BufferGeometry, wob: number, clear = 0) => new T.Mesh(geo, new T.ShaderMaterial({ vertexShader: ORB_V, fragmentShader: ORB_F, transparent: true, uniforms: { from: { value: first.texture }, glow: { value: col.glow }, warm: { value: col.warm }, act: { value: col.act }, dark: night, fade: { value: 1 }, clear: { value: clear }, size: { value: size }, r: { value: 1 }, t: time, seed: { value: Math.random() * 40 }, wob: { value: wob }, pull: { value: new T.Vector3() } } }));

  let W = 1, H = 1, far = 1, scale = 1, over = false, raf = 0, before = 0, t = 0; const mouse = { x: 0, y: 0, sx: 0, sy: 0, vx: 0, vy: 0 };
  const ink = new T.Color(), inkGoal = new T.Color(), hue = new T.Color(), best = () => { const most = small ? 1.2e6 : 2.6e6; return Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / (innerWidth * innerHeight))); };
  function fit() {
    W = innerWidth; H = innerHeight; size.set(W, H); const k = best() * scale, w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k)); ratio.value = k; aspect.value = W / H; gl.setSize(w, h, false); zero.setSize(w, h); first.setSize(w, h); second.setSize(w, h);
    far = H / 2 / Math.tan((FOV * Math.PI) / 360); eye.aspect = W / H; eye.position.z = far; eye.near = Math.max(10, far - 1200); eye.far = far + 2600; eye.updateProjectionMatrix();
    sun.position.set(-W * 0.32, H * 0.75, 900); fill.position.set(W * 0.6, -H * 0.2, 500); Object.assign(sun.shadow.camera, { left: -W * 0.75, right: W * 0.75, top: H * 0.75, bottom: -H * 0.75, near: 100, far: 2600 }); sun.shadow.camera.updateProjectionMatrix();
  }

  // Bubbles that drift up behind everything, at different distances. They keep to the sides, away from the words.
  const aside = (k: number) => (k < 0.5 ? -0.42 + k * 0.1 : 0.485 - (k - 0.5) * 0.34);
  const drift = Array.from({ length: small ? 6 : 10 }, (_, i) => { const m = bubble(tiny, 0.05, 1), z = -900 + ((i * 397) % 860), r = 7 + ((i * 53) % 30); glass.add(m); return { m, z, r, x: aside((i % 2) * 0.5 + ((i * 0.31) % 0.5)), y: (i / (small ? 6 : 10)) * 1.1 - 0.62, up: 0.012 + ((i * 7) % 5) * 0.004, seed: i * 1.7 }; });
  // The small liquid drops. They come out of a press.
  const loose = Array.from({ length: DROPS }, () => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, life: 0 }));

  const live = new Map<string, Live>(), panels = new Map<Element, Panel>(), shown = document.getElementsByClassName('glass');
  function dress(l: Live) {
    const s = signOf(l.orb); if (l.sign === s) return; const bare = 'thing' in l.orb.inside; if (l.what && bare && !calm && l.bits) { l.old?.end(); if (l.old) l.hold.remove(l.old.root); l.old = l.what; l.what = null; } if (l.what) { l.hold.remove(l.what.root); l.what.end(); } l.sign = s; const i = l.orb.inside;
    l.what = 'thing' in i ? thing(i.thing) : i.photo ? photo(i.photo, () => {}) : model(i.idea.pic); l.hold.add(l.what.root); l.grown = 'idea' in i ? i.grown ?? 1 : 1; l.what.grow?.(l.grown); l.born = calm ? 1 : 0; l.bornSpeed = 0;
    if (bare && !calm) { if (!l.bits) { l.bits = pieces(small ? 420 : 900); l.hold.add(l.bits.root); } l.bits.to(l.what.root); l.flight = 0; l.born = 0; }
  }
  const drop = (key: string, l: Live) => { live.delete(key); glass.remove(l.ball); things.remove(l.hold); l.ball.material.dispose(); l.what?.end(); l.old?.end(); l.bits?.end(); };

  function moveOrbs(dt: number) {
    let made = 0;
    for (const [key, orb] of orbs) if (!live.has(key) && made++ < 1) { // one new model for each picture, so that nothing stutters
      const ball = bubble(sphere, 0.03), hold = new T.Group(), l: Live = { orb, ball, hold, what: null, sign: '', x: 0, y: 0, r: 0, dx: 0, dy: 0, dr: 0, life: calm ? 1 : 0, speed: 0, gone: 0, yaw: 0, pitch: 0, turn: 0, spin: Math.random() * 6, grown: 1, born: 1, bornSpeed: 0, cheer: orb.cheer, seed: Math.random() * 9, bits: null, flight: 1, old: null, ax: 0, ay: 0, near: 0 };
      ball.renderOrder = 1; glass.add(ball); for (const k of ['glow', 'warm', 'act'] as const) ball.material.uniforms[k] = { value: new T.Color(-1, 0, 0) }; things.add(hold); live.set(key, l); const b = orb.el.getBoundingClientRect(); l.x = b.left + b.width / 2; l.y = b.top + b.height / 2; l.r = Math.min(b.width, b.height) / 2;
    }
    for (const [key, l] of live) {
      const orb = orbs.get(key);
      if (!orb) { l.gone += dt; if (l.gone > 0.12) { l.life -= dt * 5; if (l.life <= 0 || calm) { drop(key, l); continue; } } } // the next page gets a moment to ask for the same bubble
      else {
        const b = orb.el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, r = (Math.min(b.width, b.height) / 2) * 0.94;
        if (orb !== l.orb) { l.dx = l.x - x; l.dy = l.y - y; l.dr = l.r - r; l.orb = orb; if (calm) l.dx = l.dy = l.dr = 0; } l.gone = 0; dress(l);
        const k = Math.exp(-dt * 5.2); l.ax += (l.dx * (k - 1)); l.ay += l.dy * (k - 1); l.dx *= k; l.dy *= k; l.dr *= k; l.x = x + l.dx; l.y = y + l.dy; l.r = r + l.dr;
        if (calm) l.life = 1; else { l.speed += ((1 - l.life) * 130 - l.speed * 13) * dt; l.life += l.speed * dt; }
        if (orb.cheer !== l.cheer) { l.cheer = orb.cheer; l.turn += Math.PI * 2; for (let i = 0; i < 2; i++) bursts.push({ x: l.x + (i ? 1 : -1) * l.r * 0.5, y: l.y - l.r * 0.4, n: 5, size: 1.3 }); }
        const i = orb.inside; if ('idea' in i && l.what?.grow) { const to = i.grown ?? 1; l.grown = calm ? to : l.grown + Math.sign(to - l.grown) * Math.min(Math.abs(to - l.grown), dt * (to < l.grown ? 1.6 : 0.3)); l.what.grow(l.grown); }
      }
      const bare = 'thing' in l.orb.inside;
      if (l.bits && l.flight < 1) { l.flight = Math.min(1, l.flight + dt / 1.55); l.bits.at(l.flight); if (l.old) { const k = clamp(1 - l.flight / 0.13, 0, 1); l.old.root.scale.setScalar(0.72 + 0.28 * k); if (!k) { l.hold.remove(l.old.root); l.old.end(); l.old = null; } } }
      if (calm) l.born = 1; else if (!bare || l.flight > 0.74) { l.bornSpeed += ((1 - l.born) * 90 - l.bornSpeed * 11) * dt; l.born += l.bornSpeed * dt; }
      const o = l.orb, see = clamp(l.life, 0, 1.2), up = calm ? 0 : Math.sin(t * 0.7 + l.seed) * l.r * 0.022, X = l.x - W / 2, Y = H / 2 - l.y + up, out = l.y < -l.r * 1.5 || l.y > H + l.r * 1.5 || l.x < -l.r * 1.5 || l.x > W + l.r * 1.5;
      l.hold.visible = !out && see > 0.01; l.ball.visible = l.hold.visible && !bare; if (l.what) l.what.root.scale.setScalar(bare ? Math.max(0.001, l.born) : 1), l.what.root.visible = !bare || l.born > 0.02; const e = 1 - Math.exp(-dt * 7); l.near += ((o.over ? 1 : 0) - l.near) * e;
      const spins = 'thing' in o.inside; if (!o.held) { l.turn *= Math.exp(-dt * 1.9); } l.spin += dt * (spins ? 0.35 : 0) * (o.held ? 0 : 1);
      l.yaw += (o.yaw + (o.held || calm ? 0 : mouse.sx * 0.3) - l.yaw) * e; l.pitch += (o.pitch + (o.held || calm ? 0 : mouse.sy * 0.14) - l.pitch) * e;
      const R = l.r * see * (1 + l.near * 0.035), u = l.ball.material.uniforms; l.ball.position.set(X, Y, 0); l.ball.scale.setScalar(Math.max(0.01, R)); u.r.value = R; u.fade.value = clamp(orb ? l.life * 1.6 : l.life, 0, 1); u.wob.value = calm ? 0.02 : 0.03 + l.near * 0.05 + Math.max(0, 1 - l.life) * 0.25 + Math.abs(l.turn) * 0.02;
      const own = 'thing' in o.inside ? areaOf(o.inside.thing).tint : null; for (const k of ['glow', 'warm', 'act'] as const) { const c = u[k].value as T.Color, to = own ? hue.set(own[k][nightGoal]) : goal[k]; if (c.r < 0) c.copy(to); else c.lerp(to, 1 - Math.exp(-dt * 4)); }
      const p = u.pull.value as T.Vector3; p.x += (clamp(l.ax * -0.0035, -0.2, 0.2) - p.x) * e; p.y += (clamp(l.ay * 0.0035, -0.2, 0.2) - p.y) * e; l.ax *= Math.exp(-dt * 9); l.ay *= Math.exp(-dt * 9);
      l.hold.position.set(X, Y, 0); l.hold.scale.setScalar(Math.max(0.01, R * (spins ? 1.2 : 0.79) * (bare ? 1 : clamp(l.born, 0.001, 1.2)) * (orb ? 1 : clamp(l.life, 0, 1)))); l.hold.rotation.set(0.14 + l.pitch, l.yaw + l.turn + (spins ? (calm ? 0.5 : l.spin) : calm ? 0.25 : Math.sin(t * 0.5 + l.seed) * 0.34), 0);
    }
  }

  const box = (el: Element) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, b.width / 2, b.height / 2]; };
  function movePanels(dt: number) {
    const leaving = 'leaving' in document.body.dataset;
    for (const p of panels.values()) p.left = true;
    for (const el of shown) {
      let p = panels.get(el); const to = box(el); if (!to[2]) continue;
      if (!p) { // a panel of the last page flows into the nearest panel of this one
        let from: Panel | undefined, d = 1e9; if (!calm) for (const q of panels.values()) if (!q.el.isConnected && q.veil > 0.05) { const e = Math.hypot(q.now[0] - to[0], q.now[1] - to[1]); if (e < d) { d = e; from = q; } }
        p = { el, now: from ? from.now : [to[0], to[1] + (calm ? 0 : 14), to[2] * (calm ? 1 : 0.9), to[3] * (calm ? 1 : 0.84)], speed: from ? from.speed : [0, 0, 0, 0], veil: from ? from.veil : 0, round: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, age: 0, left: false }; if (from) panels.delete(from.el); panels.set(el, p);
      }
      p.left = false; p.age += dt; const old = p.age > 1.1 || calm;
      for (let i = 0; i < 4; i++) if (old) p.now[i] = to[i]; else { p.speed[i] += ((to[i] - p.now[i]) * 190 - p.speed[i] * 21) * dt; p.now[i] += p.speed[i] * dt; }
      p.veil += ((leaving && el.closest('main') ? 0.25 : 1) - p.veil) * (1 - Math.exp(-dt * 12));
    }
    for (const [el, p] of panels) if (p.left) { p.veil -= dt * 4.5; p.now[2] *= 1 - dt * 0.5; p.now[3] *= 1 - dt * 0.8; if (p.veil <= 0 || calm) panels.delete(el); }
    let n = 0; for (const p of panels.values()) { if (n >= PANELS) break; const [x, y, w, h] = p.now; if (y + h < -40 || y - h > H + 40) continue; rects[n].set(x, y, Math.max(1, w), Math.max(1, h)); kinds[n].set(Math.min(p.round, w, h), clamp(p.veil, 0, 1), 0, 0); n++; } counts.panels.value = n;
  }

  function moveDrops(dt: number) {
    for (const b of bursts.splice(0)) for (let i = 0; i < b.n; i++) { const d = loose.find(d => d.life <= 0); if (!d) break; const a = Math.random() * 6.283, v = (60 + Math.random() * 130) * b.size; Object.assign(d, { x: b.x + Math.cos(a) * 6, y: b.y + Math.sin(a) * 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: (3 + Math.random() * 7) * b.size, life: 1 }); }
    loose.forEach((d, i) => {
      if (d.life > 0) { d.life -= dt * 1.15; d.vx *= Math.exp(-dt * 2.6); d.vy = d.vy * Math.exp(-dt * 2.6) - 90 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
      drops[i].set(d.x, d.y, d.life > 0 ? d.r * Math.min(1, d.life * 2.2) : -99, 0);
    });
    for (const b of drift) { b.y += b.up * dt; if (b.y > 0.5) { b.y = -0.72; b.x = aside(Math.random()); } const k = (far - b.z) / far, x = (b.x * W * 1.05 + Math.sin(t * 0.4 + b.seed) * 16 - mouse.sx * b.z * -0.03) * k; b.m.position.set(x, b.y * H * k + mouse.sy * b.z * 0.02, b.z); b.m.scale.setScalar(Math.max(0.01, b.r * k * (small ? 0.7 : 1) * clamp((0.36 - b.y) * 9, 0, 1))); b.m.material.uniforms.fade.value = 0.6; b.m.material.uniforms.r.value = b.r; }
  }

  // The big headlines are part of the world, so the ribbon and the bubbles bend them. The page keeps the real words for reading aloud and for the plain version.
  const words = new Map<Element, { m: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>; key: string; see: number }>(), titles = document.getElementsByClassName('deep'), PAD = 12; let soft = false, fonts = 0; const loaded = () => { fonts++; }; document.fonts.addEventListener('loadingdone', loaded);
  function write(el: HTMLElement, w: number, h: number, old: T.Texture | null) {
    const k = Math.max(1, ratio.value), c = document.createElement('canvas'), x = c.getContext('2d')!, css = getComputedStyle(el), top = el.getBoundingClientRect(), range = document.createRange(), node = el.firstChild!, text = node.textContent ?? '', lines: { s: string; l: number; r: number; t: number; b: number }[] = [];
    for (const m of text.matchAll(/\S+/g)) { range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length); const b = range.getBoundingClientRect(), q = lines.at(-1); if (q && Math.abs(q.t - b.top) < 4) { q.s += ' ' + m[0]; q.r = b.right; } else lines.push({ s: m[0], l: b.left, r: b.right, t: b.top, b: b.bottom }); }
    c.width = Math.ceil((w + PAD * 2) * k); c.height = Math.ceil((h + PAD * 2) * k); x.scale(k, k); x.fillStyle = '#fff'; x.font = `${css.fontWeight} expanded ${css.fontSize} ${css.fontFamily}`; if ('letterSpacing' in x) x.letterSpacing = css.letterSpacing;
    for (const q of lines) { const m = x.measureText(q.s), rise = m.fontBoundingBoxAscent, all = rise + m.fontBoundingBoxDescent; x.save(); x.translate(q.l - top.left + PAD, q.t - top.top + PAD + (q.b - q.t - all) / 2 + rise); x.scale((q.r - q.l) / m.width, 1); x.fillText(q.s, 0, 0); x.restore(); }
    old?.dispose(); const map = new T.CanvasTexture(c); map.generateMipmaps = false; map.minFilter = T.LinearFilter; return map;
  }
  function moveWords(dt: number) {
    const low = ratio.value < Math.min(1, devicePixelRatio || 1) * 0.72; if (low !== soft) { soft = low; document.body.toggleAttribute('data-soft', soft); }
    const leaving = 'leaving' in document.body.dataset;
    for (const el of titles) {
      const b = el.getBoundingClientRect(); let q = words.get(el); if (!q) { q = { m: new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })), key: '', see: calm ? 1 : 0 }; q.m.material.color = ink; behind.add(q.m); words.set(el, q); }
      q.m.visible = !soft && b.width > 0 && b.bottom > 0 && b.top < H; if (!q.m.visible) continue;
      const key = `${Math.round(b.width)} ${Math.round(b.height)} ${ratio.value.toFixed(2)} ${fonts}`; if (key !== q.key) { q.key = key; const had = q.m.material.map; q.m.material.map = write(el as HTMLElement, b.width, b.height, had); if (!had) q.m.material.needsUpdate = true; }
      q.see += ((leaving ? 0 : 1) - q.see) * (1 - Math.exp(-dt * (leaving ? 16 : 5))); q.m.material.opacity = q.see; q.m.scale.set(b.width + PAD * 2, b.height + PAD * 2, 1); q.m.position.set(b.left + b.width / 2 - W / 2, H / 2 - b.top - b.height / 2, 0);
    }
    for (const [el, q] of words) if (!el.isConnected) { behind.remove(q.m); q.m.material.map?.dispose(); q.m.material.dispose(); q.m.geometry.dispose(); words.delete(el); }
  }
  /** Where the ribbon lies on each page. */
  const LIE: Record<string, [phase: number, lift: number, wave: number, slope: number]> = { intro: [0.3, -0.24, 0.08, -0.75], home: [0.35, 0.18, 0.1, 1.1], start: [1.5, -0.05, 0.3, 0.3], ideas: [2.7, 0, 0.36, -0.4], plan: [3.5, 0, 0.32, 0.5], saved: [4.4, 0, 0.36, 0.4], mine: [5.3, 0, 0.3, -0.5] };
  const at = new T.Vector3(); let open = 1;
  function moveSet(dt: number) {
    const [to, ...how] = LIE[document.body.dataset.view ?? 'home'] ?? LIE.home, e = calm ? 1 : 1 - Math.exp(-dt * 1.8); phase.value += (to - phase.value) * e; at.set(...how); if (H > W && to < 1) at.set(to < 0.33 ? -0.46 : -0.2, how[1], to < 0.33 ? -0.3 : 1.1); /* out of the way of the headline on a phone */ lie.value.lerp(at, e); const view = document.body.dataset.view; open += ((view === 'home' || view === 'intro' ? 1 : 0) - open) * (calm ? 1 : 1 - Math.exp(-dt * 4)); // the metal balls belong to the open pages
    for (const b of balls) { const k = (far - b.z) / far, tall = H > W; b.m.position.set((b.x * W * (tall ? 0.95 : 1) + mouse.sx * b.z * 0.05) * k, (b.y * H + (view === 'intro' ? scrollY : 0) + Math.sin(t * 0.35 + b.i * 2) * 14) * k, b.z); b.m.scale.setScalar(Math.max(0.01, b.r * Math.min(W, H) * k * (tall && b.i ? 0 : open))); b.m.visible = open > 0.02; }
  }

  let slowest = 0, frames = 0, sum = 0, good = 0; const always = /[?&]3d=/.test(location.search);
  /** Draws fewer pixels when pictures come too slowly, and more again once they come fast. */
  function pace(ms: number) {
    if (ms > 1500 || /3d=full/.test(location.search)) return; sum += ms; if (++frames < 36) return; const mean = sum / frames; frames = sum = 0;
    if (mean > 23 && scale > 0.5) { scale = Math.max(0.5, scale * (mean > 40 ? 0.68 : 0.84)); good = -6; fit(); } else if (mean > 90 && !always && ++slowest > 1) slow(); else if (mean < 17.5 && scale < 1 && ++good > 5) { scale = Math.min(1, scale * 1.14); good = 0; fit(); }
  }
  function frame(ms: number) {
    if (over) return; raf = requestAnimationFrame(frame); if (document.hidden) { before = ms; return; } const real = ms - before; if (calm && real < 90) return; before = ms; pace(real);
    const dt = clamp(real / 1000, 0.001, always ? 0.4 : 0.05); if (!calm) t += dt; time.value = t; const e = calm ? 1 : 1 - Math.exp(-dt * 4.2);
    for (const k of Object.keys(col) as (keyof typeof col)[]) col[k].lerp(goal[k], e); ink.lerp(inkGoal, e); night.value += (nightGoal - night.value) * e; mouse.sx += (mouse.x / W * 2 - 1 - mouse.sx) * (1 - Math.exp(-dt * 3)); mouse.sy += (mouse.y / H * 2 - 1 - mouse.sy) * (1 - Math.exp(-dt * 3));
    if (innerWidth !== W || innerHeight !== H) { fit(); for (const p of panels.values()) { p.age = 9; p.round = parseFloat(getComputedStyle(p.el).borderTopLeftRadius) || p.round; } }
    things.environmentIntensity = 0.62 - 0.2 * night.value; sun.intensity = 2.5 - 0.5 * night.value;
    // A long picture is worked out in small steps, so that springs stay steady.
    const n = Math.ceil(dt / 0.0175); for (let i = 0; i < n; i++) { moveOrbs(dt / n); movePanels(dt / n); moveDrops(dt / n); } moveSet(dt); moveWords(dt);
    gl.setRenderTarget(zero); gl.render(behind, eye); gl.setRenderTarget(first); gl.clear(); gl.render(things, eye); gl.setRenderTarget(second); gl.clear(); gl.render(glass, eye); gl.setRenderTarget(null); gl.render(last, flat);
  }
  const point = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; }; if (!small) addEventListener('pointermove', point, { passive: true }); mouse.x = innerWidth / 2; mouse.y = innerHeight / 2;
  fit(); raf = requestAnimationFrame(frame);
  return {
    colours(c, dark, now) { const i = dark ? 1 : 0; goal.ground.set(c.ground[i]); goal.glow.set(c.glow[i]); goal.warm.set(c.warm[i]); goal.act.set(c.act[i]); goal.paper.set(dark ? c.ground[1] : '#ffffff'); if (dark) goal.paper.lerp(goal.warm, 0.35); inkGoal.set(dark ? '#f6f8fa' : '#0e1216'); nightGoal = i; if (now) { ink.copy(inkGoal); for (const k of Object.keys(col) as (keyof typeof col)[]) col[k].copy(goal[k]); night.value = i; } },
    end() { over = true; cancelAnimationFrame(raf); removeEventListener('pointermove', point); document.fonts.removeEventListener('loadingdone', loaded); document.body.removeAttribute('data-soft'); canvas.removeEventListener('webglcontextlost', lost); for (const [k, l] of [...live]) drop(k, l); zero.dispose(); first.dispose(); second.dispose(); env.dispose(); gl.dispose(); },
  };
}
