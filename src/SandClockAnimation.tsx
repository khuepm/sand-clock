import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

/**
 * Kinetic sand-table animation:
 *  1. A circular sand plate fades in.
 *  2. Metal clock-style arms appear, each tipped with a solid metal ball.
 *  3. As the arms sweep (rotating while drifting in/out), the balls carve
 *     grooves into the sand, leaving trails that slowly "heal" away.
 */

type HandConfig = {
  /** Angular speed (radians per second). Negative = counter-clockwise. */
  speed: number;
  /** How fast the ball drifts between minR and maxR (cycles per second). */
  radialSpeed: number;
  /** Inner/outer orbit limits as a fraction of the plate radius. */
  minR: number;
  maxR: number;
  /** Ball radius as a fraction of the plate radius. */
  ballR: number;
  /** Starting angle offset. */
  phase: number;
};

const HANDS: HandConfig[] = [
  { speed: 0.85, radialSpeed: 0.02, minR: 0.3, maxR: 0.9, ballR: 0.05, phase: 0 },
  { speed: -0.5, radialSpeed: 0.03, minR: 0.22, maxR: 0.72, ballR: 0.034, phase: 2.1 },
  { speed: 1.5, radialSpeed: 0.05, minR: 0.14, maxR: 0.5, ballR: 0.024, phase: 4.2 },
];

/** Number of thin decorative spokes radiating from the hub (as in the photo). */
const SPOKE_COUNT = 9;
/** Max points kept per trail; older points are dropped so the sand "heals". */
const MAX_TRAIL = 900;
/** Seconds before the hands appear, and how long the fade-in takes. */
const HANDS_DELAY = 1.4;
const HANDS_FADE = 1.6;

type Point = { x: number; y: number };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Deterministic pseudo-random, so the grain pattern is stable per mount. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ballPosition(hand: HandConfig, t: number, plateR: number, cx: number, cy: number): Point {
  const angle = hand.phase + hand.speed * t;
  const drift = 0.5 + 0.5 * Math.sin(2 * Math.PI * hand.radialSpeed * t + hand.phase);
  const r = (hand.minR + (hand.maxR - hand.minR) * drift) * plateR;
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

function pointsToPath(points: Point[]): string {
  if (points.length < 2) return '';
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
  }
  return d;
}

/** Split a trail into chunks so older sections can render more faded. */
function trailChunks(points: Point[], chunks: number): Point[][] {
  const out: Point[][] = [];
  const size = Math.ceil(points.length / chunks);
  for (let i = 0; i < points.length; i += size) {
    // Overlap by one point so chunks connect seamlessly.
    out.push(points.slice(Math.max(0, i - 1), i + size));
  }
  return out;
}

export type SandClockAnimationProps = {
  /** Width/height of the square canvas, in dp. */
  size: number;
};

export default function SandClockAnimation({ size }: SandClockAnimationProps) {
  const cx = size / 2;
  const cy = size / 2;
  const plateR = size * 0.46;

  const [time, setTime] = useState(0);
  const trailsRef = useRef<Point[][]>(HANDS.map(() => []));

  useEffect(() => {
    let raf: number;
    const start = Date.now();
    const loop = () => {
      const t = (Date.now() - start) / 1000;
      if (t > HANDS_DELAY) {
        HANDS.forEach((hand, i) => {
          const trail = trailsRef.current[i];
          trail.push(ballPosition(hand, t, plateR, cx, cy));
          if (trail.length > MAX_TRAIL) trail.shift();
        });
      }
      setTime(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cx, cy, plateR]);

  // Static sand grain + faint residual rings, generated once.
  const grain = useMemo(() => {
    const rand = mulberry32(1234);
    const dots: { x: number; y: number; r: number; o: number }[] = [];
    for (let i = 0; i < 420; i++) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * plateR * 0.97;
      dots.push({
        x: cx + rr * Math.cos(a),
        y: cy + rr * Math.sin(a),
        r: 0.4 + rand() * 1.1,
        o: 0.04 + rand() * 0.1,
      });
    }
    return dots;
  }, [cx, cy, plateR]);

  const plateIn = clamp01(time / 1.0);
  const handsIn = clamp01((time - HANDS_DELAY) / HANDS_FADE);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="sand" cx="50%" cy="46%" r="60%">
            <Stop offset="0%" stopColor="#cfc9bf" />
            <Stop offset="62%" stopColor="#b5afa4" />
            <Stop offset="88%" stopColor="#8e887d" />
            <Stop offset="100%" stopColor="#6f6a60" />
          </RadialGradient>
          <RadialGradient id="metal" cx="35%" cy="30%" r="75%">
            <Stop offset="0%" stopColor="#ffffff" />
            <Stop offset="35%" stopColor="#cfd2d6" />
            <Stop offset="75%" stopColor="#7d8288" />
            <Stop offset="100%" stopColor="#3c3f43" />
          </RadialGradient>
          <RadialGradient id="rim" cx="50%" cy="50%" r="50%">
            <Stop offset="80%" stopColor="#000000" stopOpacity="0" />
            <Stop offset="97%" stopColor="#000000" stopOpacity="0.55" />
            <Stop offset="100%" stopColor="#000000" stopOpacity="0.9" />
          </RadialGradient>
        </Defs>

        {/* Sand plate */}
        <G opacity={plateIn}>
          <Circle cx={cx} cy={cy} r={plateR * 1.04} fill="#1a1a18" />
          <Circle cx={cx} cy={cy} r={plateR} fill="url(#sand)" />
          {grain.map((d, i) => (
            <Circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#5d574c" opacity={d.o} />
          ))}
          {/* Faint residual rings from previous passes */}
          {[0.32, 0.5, 0.67, 0.82].map((f, i) => (
            <Circle
              key={`ring-${i}`}
              cx={cx}
              cy={cy}
              r={plateR * f}
              fill="none"
              stroke="#7a7468"
              strokeWidth={size * 0.012}
              opacity={0.18}
            />
          ))}
          <Circle cx={cx} cy={cy} r={plateR} fill="url(#rim)" />
        </G>

        {/* Sand trails carved by the balls */}
        <G opacity={handsIn}>
          {HANDS.map((hand, i) => {
            const chunks = trailChunks(trailsRef.current[i], 4);
            const grooveW = hand.ballR * plateR * 2;
            return chunks.map((chunk, j) => {
              const d = pointsToPath(chunk);
              if (!d) return null;
              // Oldest chunk is faintest: the sand slowly levels back out.
              const fade = (j + 1) / chunks.length;
              return (
                <G key={`trail-${i}-${j}`}>
                  <Path
                    d={d}
                    fill="none"
                    stroke="#56514a"
                    strokeWidth={grooveW}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.5 * fade}
                  />
                  <Path
                    d={d}
                    fill="none"
                    stroke="#e8e2d6"
                    strokeWidth={grooveW * 0.35}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.35 * fade}
                  />
                </G>
              );
            });
          })}
        </G>

        {/* Arms, spokes, hub and metal balls */}
        <G opacity={handsIn}>
          {Array.from({ length: SPOKE_COUNT }, (_, i) => {
            const a = (i / SPOKE_COUNT) * Math.PI * 2 + time * 0.12;
            const len = plateR * (0.45 + 0.4 * ((i * 37) % 10) / 10);
            return (
              <Line
                key={`spoke-${i}`}
                x1={cx}
                y1={cy}
                x2={cx + len * Math.cos(a)}
                y2={cy + len * Math.sin(a)}
                stroke="#dfe3e6"
                strokeWidth={size * 0.004}
                opacity={0.45}
              />
            );
          })}

          {HANDS.map((hand, i) => {
            const p = ballPosition(hand, time, plateR, cx, cy);
            const r = hand.ballR * plateR;
            return (
              <G key={`hand-${i}`}>
                {/* Arm: same solid metal as the ball */}
                <Line
                  x1={cx}
                  y1={cy}
                  x2={p.x}
                  y2={p.y}
                  stroke="#c9cdd1"
                  strokeWidth={size * 0.008}
                  strokeLinecap="round"
                />
                {/* Soft shadow under the ball */}
                <Circle cx={p.x + r * 0.25} cy={p.y + r * 0.35} r={r} fill="#000" opacity={0.3} />
                {/* Solid metal ball */}
                <Circle cx={p.x} cy={p.y} r={r} fill="url(#metal)" />
                <Circle cx={p.x - r * 0.3} cy={p.y - r * 0.35} r={r * 0.22} fill="#fff" opacity={0.85} />
              </G>
            );
          })}

          {/* Center hub */}
          <Circle cx={cx} cy={cy} r={size * 0.018} fill="url(#metal)" />
        </G>
      </Svg>
    </View>
  );
}
