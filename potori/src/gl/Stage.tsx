import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef, useState } from 'react';
import { AppState, PanResponder, PixelRatio, Platform, View, type ViewStyle } from 'react-native';
import { Thumb } from '../components/UI';
import { useTheme } from '../theme';
import type { ColorId, ShapeId } from '../types';
import { lampAt, rayAt } from '../light';
import { keyAt } from './keys';
import { tintOf } from './tint';
import { COPY, FRAG, VERT } from './shader';

export type Item = { id: string; shape: number; color?: ColorId };
type Props = {
  items: Item[]; focus: string | null; width: number; height: number;
  /** browse: なでると時間をさかのぼる / shape: なでると形が変わる / still: 回るだけ */
  mode: 'browse' | 'shape' | 'still';
  onFocus?: (id: string) => void; onShape?: (v: ShapeId) => void;
  /** 値が変わるたび、立体がぽとりと落ち、床に光の輪が広がる */
  pulse?: number;
  /** 床についた瞬間。手応えを返すために使う */
  onLand?: () => void;
  /** 差す光の時刻 */
  hour?: number;
};
const hasGL = () => {
  if (Platform.OS !== 'web') return true;
  try { const c = document.createElement('canvas').getContext('webgl'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; }
};
// 高密度の画面では、動くあいだだけ少ない画素で描いて拡大する。粗い画面では逆に細かく描いて縮める
const DPR = PixelRatio.get(), K = DPR < 1.5 ? 1.7 : 1, MOVING = DPR >= 2.5 ? 0.6 : 1;
// 止まったら、画素の中の少しずつ違う場所を4回描いて重ね、ふちをなめらかに仕上げる
const JIT = [[-0.125, -0.375], [0.375, -0.125], [-0.375, 0.125], [0.125, 0.375]] as const;
// 記録するまでは、床から少し浮いて待つ
const LIFT = 0.42, G = 9;
const ROT = -0.25, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (v: number) => v * v * (3 - 2 * v);

/** 記録が時間の順に並ぶ、ひと続きの舞台。中央の1つに光が当たり、前後の記録が奥に控える */
export function Stage({ items, focus, width, height, mode, onFocus, onShape, pulse = 0, onLand, hour = 10 }: Props) {
  const t = useTheme();
  const [gl] = useState(hasGL);
  const [lost, setLost] = useState(false);
  const at = Math.max(0, items.findIndex((i) => i.id === focus));
  const live = useRef({ items, at, width, height, mode, onFocus, onShape, onLand, hour, dark: 0, still: false });
  const m = useRef({ pos: at, pv: 0, s: items[at]?.shape ?? 4, v: 0, wob: 0, wv: 0, twist: 0, tv: 0, ring: 1, lift: mode === 'shape' ? LIFT : 0, lv: 0, sq: 0, sv: 0, drop: false, lamp: lampAt(hour), ray: rayAt(hour), fine: 0, sig: [...tintOf(items[at]?.color).sig] as number[], glow: [...tintOf(items[at]?.color).glow] as number[], solo: mode === 'browse' ? 0 : 1, grab: null as null | { pos: number; shape: number }, until: 0, alive: true, raf: 0, kick: () => {} }).current;

  // 並びが変わっても、いま見ているものの位置は動かさない
  const old = live.current;
  if (old.items !== items) {
    const seen = old.items[Math.round(m.pos)]?.id, i = items.findIndex((x) => x.id === seen);
    if (i >= 0) m.pos += i - Math.round(m.pos);
  }
  const was = old.items[old.at]?.id;
  Object.assign(live.current, { items, at, width, height, mode, onFocus, onShape, onLand, hour, dark: t.dark ? 1 : 0, still: t.reduceMotion });
  if (was !== focus) { const c = tintOf(items[at]?.color); m.s = items[at]?.shape ?? 4; m.sig = [...c.sig]; m.glow = [...c.glow]; }

  // 画面の大きさが変わると描いた絵は消える。落ち着くまで描き続ける
  const redraw = () => { m.until = performance.now() + 700; m.kick(); };
  useEffect(redraw, [width, height]); // eslint-disable-line react-hooks/exhaustive-deps
  const shape = items[at]?.shape, color = items[at]?.color;
  useEffect(() => { m.kick(); }, [hour, items, at, shape, color, t.dark, mode, m]);
  useEffect(() => { if (pulse) { if (live.current.still) live.current.onLand?.(); else m.drop = true; m.kick(); } }, [pulse, m]);
  useEffect(() => {
    m.alive = true;
    const a = AppState.addEventListener('change', (v) => { if (v === 'active') { m.until = performance.now() + 700; m.kick(); } });
    return () => { m.alive = false; cancelAnimationFrame(m.raf); m.raf = 0; a.remove(); };
  }, [m]);

  const gap = () => Math.min(live.current.width, 460) * 0.475;
  const end = (vx: number) => {
    const g = m.grab, l = live.current; m.grab = null;
    if (g && l.mode === 'browse') {
      const i = clamp(Math.round(m.pos - clamp(vx, -4, 4) * 1.1), 0, l.items.length - 1);
      m.pv = -vx * 3.2;
      const id = l.items[i]?.id; if (id) l.onFocus?.(id);
    }
    m.kick();
  };
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => { const l = live.current; m.grab = { pos: m.pos, shape: l.items[l.at]?.shape ?? 4 }; },
    onPanResponderMove: (_, g) => {
      const l = live.current; if (!m.grab) return;
      if (l.mode === 'browse') {
        let p = m.grab.pos - g.dx / gap(); const last = l.items.length - 1;
        if (p < 0) p *= 0.3; if (p > last) p = last + (p - last) * 0.3;
        m.pos = p;
        const id = l.items[clamp(Math.round(p), 0, last)]?.id; if (id && id !== l.items[l.at]?.id) l.onFocus?.(id);
      } else if (l.mode === 'shape') {
        const n = clamp(Math.round(m.grab.shape + g.dx / 42), 1, 7); m.twist = clamp(g.dx * 0.003, -0.5, 0.5);
        if (n !== l.items[l.at]?.shape) l.onShape?.(n as ShapeId);
      } else m.twist = clamp(g.dx * 0.008, -1.1, 1.1);
      m.kick();
    },
    onPanResponderRelease: (_, g) => end(g.vx), onPanResponderTerminate: () => end(0),
  })).current;

  const start = (g: ExpoWebGLRenderingContext) => {
    const sh = (type: number, src: string) => { const x = g.createShader(type)!; g.shaderSource(x, src); g.compileShader(x); return x; };
    const P = g.createProgram()!;
    g.attachShader(P, sh(g.VERTEX_SHADER, VERT)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FRAG)); g.bindAttribLocation(P, 0, 'p'); g.linkProgram(P);
    if (!g.getProgramParameter(P, g.LINK_STATUS)) { setLost(true); return; }
    const C = g.createProgram()!;
    g.attachShader(C, sh(g.VERTEX_SHADER, VERT)); g.attachShader(C, sh(g.FRAGMENT_SHADER, COPY)); g.bindAttribLocation(C, 0, 'p'); g.linkProgram(C);
    const part = g.getUniformLocation(C, 'part'), edge = g.getUniformLocation(C, 'edge'), tex = g.createTexture(), buf = g.createFramebuffer();
    let tw = 0, th = 0;
    g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const u: Record<string, WebGLUniformLocation | null> = {};
    for (const n of ['res', 'b', 'bend', 'k', 'flat_', 'crack', 'lump', 'rot', 'tilt', 'dark', 'soft', 'wob', 'time', 'fade', 'pulse', 'lamp', 'lift', 'sig', 'gc', 'sun', 'jit']) u[n] = g.getUniformLocation(P, n);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.enable(g.SCISSOR_TEST);
    let last = 0, clock = 0, slow = 0, k = MOVING, avg = 16, was = 0, prev = MOVING, settled = false;
    const f = (n: string, v: number) => g.uniform1f(u[n]!, v);
    const acc = g.createTexture(), sum = g.createFramebuffer();
    const sheet = (x: WebGLTexture, b: WebGLFramebuffer, W: number, H: number) => {
      g.bindTexture(g.TEXTURE_2D, x); g.bindFramebuffer(g.FRAMEBUFFER, b);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, W, H, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      for (const f of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, f, g.LINEAR);
      for (const f of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, f, g.CLAMP_TO_EDGE);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, x, 0);
    };
    /** pass: 仕上げの何回目か。動いているあいだは-1 */
    const draw = (q0 = 1, pass = -1) => {
      const FW = g.drawingBufferWidth, FH = g.drawingBufferHeight, low = q0 < 1 || pass >= 0;
      if (low) {
        if (tw !== FW || th !== FH) { tw = FW; th = FH; sheet(acc, sum, FW, FH); sheet(tex, buf, FW, FH); }
        g.bindTexture(g.TEXTURE_2D, tex); g.bindFramebuffer(g.FRAMEBUFFER, buf);
      }
      g.useProgram(P);
      const j = pass < 0 ? [0, 0] as const : JIT[pass]!; g.uniform2f(u.jit!, j[0], j[1]); g.uniform3f(u.sun!, m.ray[0]!, m.ray[1]!, m.ray[2]!);
      g.uniform3f(u.lamp!, m.lamp[0]!, m.lamp[1]!, m.lamp[2]!);
      const l = live.current, BW = Math.round(FW * q0), BH = Math.round(FH * q0), d = BW / Math.max(1, l.width);
      g.scissor(0, 0, BW, BH); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      const base = Math.min(l.width, 460) * 0.94, order: number[] = [];
      for (let i = Math.max(0, Math.floor(m.pos) - 2); i <= Math.min(l.items.length - 1, Math.ceil(m.pos) + 2); i++) order.push(i);
      order.sort((a, b) => Math.abs(b - m.pos) - Math.abs(a - m.pos));
      for (const i of order) {
        const rel = i - m.pos, far = Math.min(1, Math.abs(rel)), e = ease(far);
        // 脇の2つは小さく、少し奥の床に置く
        const w = base * (1 - e * 0.6) * d, h = w * 0.72, cx = l.width * d / 2 + rel * gap() * d * (1 - Math.max(0, Math.abs(rel) - 1) * 0.12);
        const x = Math.round(cx - w / 2), y = Math.round(BH * 0.5 - h * 0.5 + e * BH * 0.11), W = Math.round(w), H = Math.round(h);
        const x0 = Math.max(0, x), x1 = Math.min(BW, x + W), y0 = Math.max(0, y), y1 = Math.min(BH, y + H);
        const fade = ((1 - e * 0.35) * (1 - m.solo) + (1 - Math.min(1, far * 1.7)) * m.solo) * clamp(2.6 - Math.abs(rel), 0, 1);
        if (x1 <= x0 || y1 <= y0 || fade < 0.01) continue;
        const mine = i === l.at, s = mine ? m.s : l.items[i]!.shape, q = keyAt(s);
        g.viewport(x, y, W, H); g.scissor(x0, y0, x1 - x0, y1 - y0);
        g.uniform2f(u.res!, W, H); const c = mine ? m : tintOf(l.items[i]!.color); g.uniform3f(u.sig!, c.sig[0]!, c.sig[1]!, c.sig[2]!); g.uniform3f(u.gc!, c.glow[0]!, c.glow[1]!, c.glow[2]!);
        g.uniform4fv(u.b!, new Float32Array(q.balls)); f('bend', q.bend);
        f('k', q.k); f('flat_', q.flat * (mine ? 1 + m.sq : 1)); f('lift', mine ? m.lift : 0); f('crack', q.crack); f('lump', q.lump); f('tilt', 0.34); f('dark', l.dark); f('time', clock);
        // 動いたぶんだけ、転がるように向きが変わる
        f('rot', ROT + rel * 1.15 + (mine ? m.twist : 0)); f('soft', clamp((s - 3.5) / 3, 0, 1)); f('wob', mine ? m.wob : 0); f('fade', fade); f('pulse', mine && m.ring < 1 ? m.ring : 0);
        g.drawArrays(g.TRIANGLES, 0, 3);
      }
      if (low) {
        g.useProgram(C); g.viewport(0, 0, FW, FH); g.scissor(0, 0, FW, FH);
        g.uniform2f(part, BW / FW, BH / FH); g.uniform2f(edge, (BW - 1) / FW, (BH - 1) / FH); // 枠の外の古い画素を拾わない
        if (pass >= 0) {
          g.bindFramebuffer(g.FRAMEBUFFER, sum); g.blendColor(0, 0, 0, 1 / (pass + 1)); g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA); g.drawArrays(g.TRIANGLES, 0, 3);
          g.bindTexture(g.TEXTURE_2D, acc);
        }
        g.bindFramebuffer(g.FRAMEBUFFER, null); g.blendFunc(g.ONE, g.ZERO); g.drawArrays(g.TRIANGLES, 0, 3); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      }
      g.endFrameEXP();
    };
    const loop = (now: number) => {
      m.raf = 0;
      if (!m.alive) return;
      const l = live.current, gone = last ? now - last : 16, dt = Math.min(0.034, gone / 1000); last = now;
      // 描画が追いつかない端末では、細かさを落として動きを守る
      avg += (Math.min(gone, 200) - avg) * 0.25; slow = gone > 26 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 8 && !settled) {
        // 落としても速くならないなら(省電力で30コマに抑えられている場合など)、元の細かさに戻して終わる
        if (was && avg > was * 0.88) { k = prev; settled = true; }
        else if (k > 0.31) { was = avg; prev = k; k = k > 0.9 ? 0.6 : k > 0.5 ? 0.42 : 0.3; }
        else settled = true;
        slow = -6;
      } clock += dt;
      const to = l.items[l.at]?.shape ?? 4, held = !!m.grab, alone = l.mode === 'browse' ? 0 : 1;
      m.solo = l.still ? alone : m.solo + clamp(alone - m.solo, -dt * 4, dt * 4);
      if (l.still) { m.s = to; if (!held) m.pos = l.at; m.wob = m.v = m.wv = m.pv = m.tv = 0; if (!held) m.twist = 0; m.ring = 1; m.lift = l.mode === 'shape' ? LIFT : 0; m.lv = m.sq = m.sv = 0; m.drop = false; }
      else {
        // 遠い記録へは、途中を流しながら一気に近づく
        if (!held && Math.abs(l.at - m.pos) > 6) m.pos = l.at - Math.sign(l.at - m.pos) * 6;
        for (let i = 0; i < 3; i++) {
          const h = dt / 3, soft = (m.s - 1) / 6;
          m.v += ((to - m.s) * 210 - m.v * 25) * h; m.s += m.v * h;
          if (!held || l.mode !== 'browse') { m.pv += ((l.at - m.pos) * 120 - m.pv * 19) * h; m.pos += m.pv * h; }
          // やわらかいほど、揺れが大きく長く残る
          m.wv += (-m.wob * 70 - m.wv * (13 - soft * 9) + (Math.abs(m.v) + Math.abs(m.pv) * 0.35) * (1 + soft * 11)) * h; m.wob = clamp(m.wob + m.wv * h, -1.3, 1.3);
          if (l.mode === 'shape') { m.lv += ((LIFT - m.lift) * 90 - m.lv * 13) * h; m.lift += m.lv * h; }
          else if (m.lift > 0 || m.lv) {
            m.lv -= G * h; m.lift += m.lv * h;
            if (m.lift <= 0) {
              const hit = -m.lv; m.lift = 0;
              // やわらかいほど大きくつぶれ、かたいほど小さくはねる
              m.sv -= hit * (0.9 + soft * 1.5); m.wv += hit * (0.5 + soft * 2.5); m.lv = soft < 0.45 && hit > 0.7 ? hit * (0.34 - soft * 0.5) : 0;
              if (m.drop) { m.drop = false; m.ring = 0; l.onLand?.(); }
            }
          } else if (m.drop) { m.drop = false; m.ring = 0; l.onLand?.(); }
          m.sv += (-m.sq * 260 - m.sv * (20 - soft * 8)) * h; m.sq = clamp(m.sq + m.sv * h, -0.42, 0.25);
          if (!held) { m.tv += (-m.twist * 70 - m.tv * 10) * h; m.twist += m.tv * h; }
        }
        m.ring = Math.min(1, m.ring + dt / 1.1);
      }
      const lamp = lampAt(l.hour), ray = rayAt(l.hour), step = l.still ? 1 : Math.min(1, dt * 5);
      m.lamp = m.lamp.map((v, i) => v + (lamp[i]! - v) * step);
      m.ray = m.ray.map((v, i) => v + (ray[i]! - v) * step);
      // 色を選ぶと、ガラスが染まるように移る
      const hue = tintOf(l.items[l.at]?.color), dye = l.still ? 1 : Math.min(1, dt * 7);
      m.sig = m.sig.map((v, i) => v + (hue.sig[i]! - v) * dye); m.glow = m.glow.map((v, i) => v + (hue.glow[i]! - v) * dye);
      const dyed = m.sig.every((v, i) => Math.abs(v - hue.sig[i]!) < 0.02) && m.glow.every((v, i) => Math.abs(v - hue.glow[i]!) < 0.004);
      const rest = l.mode === 'shape' ? LIFT : 0;
      const calm = dyed && m.ray.every((v, i) => Math.abs(v - ray[i]!) < 0.003) && Math.abs(m.lift - rest) + Math.abs(m.lv) * 0.1 + Math.abs(m.sq) + Math.abs(m.sv) * 0.1 < 0.006 && !m.drop && now > m.until && m.lamp.every((v, i) => Math.abs(v - lamp[i]!) < 0.004) && m.ring >= 1 && m.solo === alone && Math.abs(to - m.s) + Math.abs(m.v) * 0.1 + Math.abs(m.wob) + Math.abs(m.wv) * 0.1 + Math.abs(l.at - m.pos) + Math.abs(m.pv) * 0.1 + Math.abs(m.twist) + Math.abs(m.tv) * 0.1 < 0.01;
      // 動いているあいだは速さを、止まった絵は細かさを優先する。止まったら描くのもやめる
      if (calm) { draw(1, m.fine); m.fine++; last = 0; if (m.fine < JIT.length) m.raf = requestAnimationFrame(loop); else m.fine = 0; }
      else { m.fine = 0; draw(k); if (!(held && l.still)) m.raf = requestAnimationFrame(loop); else last = 0; }
    };
    m.kick = () => { if (!m.raf && m.alive) m.raf = requestAnimationFrame(loop); };
    if (!live.current.still) m.tv = 3.4; // 開いたときに、ひと呼吸だけ回って立体だと伝える
    draw(); redraw();
  };

  return (
    <View {...pan.panHandlers} style={[{ width, height, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, Platform.OS === 'web' && ({ touchAction: 'pan-y', cursor: 'grab', userSelect: 'none' } as unknown as ViewStyle)]} aria-hidden>
      {gl && !lost ? <GLView onLayout={redraw} onContextCreate={start} style={{ width: width * K, height: height * K, transform: [{ scale: 1 / K }], pointerEvents: 'none' }} /> : items[at] && <Thumb id={clamp(Math.round(items[at].shape), 1, 7) as ShapeId} color={items[at].color} width={Math.min(width, 340)} />}
    </View>
  );
}
