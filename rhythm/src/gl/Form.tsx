import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef, useState } from 'react';
import { AppState, PanResponder, PixelRatio, Platform, View, type ViewStyle } from 'react-native';
import { Thumb } from '../components/UI';
import { useTheme } from '../theme';
import type { ShapeId } from '../types';
import { keyAt } from './keys';
import { FRAG, VERT } from './shader';

const hasGL = () => {
  if (Platform.OS !== 'web') return true;
  try { const c = document.createElement('canvas').getContext('webgl'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; }
};
// 高密度の画面では、少ない画素で描いて拡大する。曲面なので差は見えず、電池を使わない
const K = PixelRatio.get() >= 2.5 ? 0.5 : 1;

/** リアルタイムに描くガラスの立体。sを変えると、ばねで次の形へ移る。横になでると少し回る */
export function Form({ s, width }: { s: number; width: number }) {
  const t = useTheme();
  const [gl] = useState(hasGL);
  const [lost, setLost] = useState(false);
  const m = useRef({ to: s, s, v: 0, wob: 0, wv: 0, rot: -0.25, rv: 0, spin: 0, held: false, dark: 0, still: false, alive: true, raf: 0, kick: () => {} }).current;
  m.to = s; m.dark = t.dark ? 1 : 0; m.still = t.reduceMotion;
  useEffect(() => { m.kick(); }, [s, t.dark, m]);
  useEffect(() => {
    m.alive = true;
    const a = AppState.addEventListener('change', (v) => v === 'active' && m.kick());
    return () => { m.alive = false; cancelAnimationFrame(m.raf); a.remove(); };
  }, [m]);

  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => { m.held = true; m.spin = Math.max(-1.1, Math.min(1.1, g.dx * 0.008)); m.kick(); },
    onPanResponderRelease: () => { m.held = false; m.spin = 0; m.kick(); },
    onPanResponderTerminate: () => { m.held = false; m.spin = 0; m.kick(); },
  })).current;

  const start = (g: ExpoWebGLRenderingContext) => {
    const sh = (type: number, src: string) => { const x = g.createShader(type)!; g.shaderSource(x, src); g.compileShader(x); return x; };
    const P = g.createProgram()!;
    g.attachShader(P, sh(g.VERTEX_SHADER, VERT)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(P);
    if (!g.getProgramParameter(P, g.LINK_STATUS)) { setLost(true); return; }
    g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(P, 'p');
    g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const at: Record<string, WebGLUniformLocation | null> = {};
    for (const n of ['res', 'b', 'k', 'flat_', 'crack', 'lump', 'rot', 'tilt', 'dark', 'soft', 'wob', 'time']) at[n] = g.getUniformLocation(P, n);
    g.clearColor(0, 0, 0, 0);
    let last = 0, clock = 0;
    const draw = () => {
      const q = keyAt(m.s), f = (n: string, v: number) => g.uniform1f(at[n]!, v);
      g.viewport(0, 0, g.drawingBufferWidth, g.drawingBufferHeight);
      g.uniform2f(at.res!, g.drawingBufferWidth, g.drawingBufferHeight);
      g.uniform4fv(at.b!, new Float32Array(q.balls));
      f('k', q.k); f('flat_', q.flat); f('crack', q.crack); f('lump', q.lump); f('rot', m.rot); f('tilt', 0.34); f('dark', m.dark);
      f('soft', Math.max(0, Math.min(1, (m.s - 3.5) / 3))); f('wob', m.wob); f('time', clock);
      g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); g.endFrameEXP();
    };
    const loop = (now: number) => {
      m.raf = 0;
      if (!m.alive) return;
      const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016); last = now; clock += dt;
      const r0 = -0.25 + m.spin;
      if (m.still) { m.s = m.to; m.rot = r0; m.wob = m.v = m.rv = m.wv = 0; }
      else for (let i = 0; i < 2; i++) {
        const h = dt / 2, soft = (m.s - 1) / 6;
        m.v += ((m.to - m.s) * 210 - m.v * 25) * h; m.s += m.v * h;
        // やわらかいほど、揺れが大きく長く残る
        m.wv += (-m.wob * 70 - m.wv * (13 - soft * 9) + Math.abs(m.v) * (1 + soft * 11)) * h; m.wob = Math.min(1.4, m.wob + m.wv * h);
        m.rv += ((r0 - m.rot) * (m.held ? 320 : 70) - m.rv * (m.held ? 34 : 9)) * h; m.rot += m.rv * h;
      }
      draw();
      const calm = Math.abs(m.to - m.s) + Math.abs(m.v) * 0.1 + Math.abs(m.wob) + Math.abs(m.wv) * 0.1 + Math.abs(r0 - m.rot) + Math.abs(m.rv) * 0.1 < 0.012;
      // 止まったら描くのもやめる
      if (!calm) m.raf = requestAnimationFrame(loop); else last = 0;
    };
    m.kick = () => { if (!m.raf && m.alive) m.raf = requestAnimationFrame(loop); };
    if (!m.still) m.rv = 3.2; // 開いたときに、ひと呼吸だけ回って立体だと伝える
    draw(); m.kick();
  };

  const height = width * 0.72;
  return (
    <View {...pan.panHandlers} style={[{ width, height, alignItems: 'center', justifyContent: 'center' }, Platform.OS === 'web' && ({ touchAction: 'pan-y', cursor: 'grab', userSelect: 'none' } as unknown as ViewStyle)]} aria-hidden>
      {gl && !lost ? <GLView onContextCreate={start} style={{ width: width * K, height: height * K, transform: [{ scale: 1 / K }], pointerEvents: 'none' }} /> : <Thumb id={Math.round(s) as ShapeId} width={width} />}
    </View>
  );
}
