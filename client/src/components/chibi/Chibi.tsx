import type { AnimalId, ChibiState } from '@brainwashed/shared';
import { ART } from './art';
import './chibi.css';

export type ChibiVariant = 'head' | 'bust' | 'full';

interface Props {
  animal: AnimalId;
  state?: ChibiState;
  size?: number;
  /** head: avatar crop · bust: default chibi · full: whole body with raised paws (card lifter). */
  variant?: ChibiVariant;
  trending?: boolean;
  className?: string;
}

const INK = '#2a1b3d';

const VIEWBOX: Record<ChibiVariant, [number, number, number, number]> = {
  head: [14, 0, 172, 172],
  bust: [0, -30, 200, 250],
  full: [0, -40, 200, 260],
};

/** Per-animal mouth placement. */
const MOUTH_Y: Partial<Record<AnimalId, number | null>> = {
  frog: 114,
  cat: 128,
  toucan: null,
  penguin: 136,
  owl: 138,
  capybara: 132,
  raccoon: 134,
};

const HEART = 'M0 4 C-10 -4 -6 -12 0 -6 C6 -12 10 -4 0 4z';

function Eyes({
  y,
  dx,
  scale,
  state,
}: {
  y: number;
  dx: number;
  scale: number;
  state: ChibiState;
}) {
  const xs = [100 - dx, 100 + dx];
  if (state === 'happy') {
    return (
      <g className="chibi-eyes">
        {xs.map((x) => (
          <path
            key={x}
            d={`M${x - 10 * scale} ${y + 3} Q${x} ${y - 11 * scale} ${x + 10 * scale} ${y + 3}`}
            fill="none"
            stroke={INK}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        ))}
      </g>
    );
  }
  return (
    <g className="chibi-eyes">
      {xs.map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={11 * scale} ry={13 * scale} fill={INK} />
          <circle cx={x - 4 * scale} cy={y - 5 * scale} r={4.5 * scale} fill="#fff" />
          <circle cx={x + 4 * scale} cy={y + 4 * scale} r={2 * scale} fill="#fff" />
        </g>
      ))}
    </g>
  );
}

function Mouth({ y, state }: { y: number; state: ChibiState }) {
  switch (state) {
    case 'happy':
      return (
        <g>
          <path d={`M88 ${y - 2} q12 18 24 0z`} fill="#7a1f3d" />
          <path d={`M94 ${y + 5} q6 5 12 0 q-6 -4 -12 0z`} fill="#ff7aa8" />
        </g>
      );
    case 'sad':
      return (
        <path
          d={`M90 ${y + 5} q10 -9 20 0`}
          fill="none"
          stroke={INK}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      );
    case 'turn':
      return <ellipse cx="100" cy={y + 1} rx="5" ry="4.5" fill="#7a1f3d" />;
    default:
      return (
        <path
          d={`M91 ${y} q4.5 5 9 0 q4.5 5 9 0`}
          fill="none"
          stroke={INK}
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
  }
}

function Phone() {
  return (
    <g className="chibi-phone">
      <ellipse
        cx="124"
        cy="182"
        rx="10"
        ry="13"
        transform="rotate(-50 124 182)"
        style={{ fill: 'var(--limbs)' }}
      />
      <rect x="110" y="146" width="24" height="38" rx="6" fill="#1d1330" />
      <rect x="113" y="151" width="18" height="27" rx="3" fill="#22d3ee" />
      <path d="M122 168 C116 163 118 158 122 161 C126 158 128 163 122 168z" fill="#ec4899" />
    </g>
  );
}

/** Original chibi animal drawn in SVG. */
export default function Chibi({
  animal,
  state = 'idle',
  size = 160,
  variant = 'bust',
  trending,
  className = '',
}: Props) {
  const art = ART[animal];
  const [x, y, w, h] = VIEWBOX[variant];
  const eyeY = art.eyeY ?? 100;
  const mouthY = MOUTH_Y[animal] === undefined ? 130 : MOUTH_Y[animal];
  const withBody = variant !== 'head';
  const lifting = variant === 'full';

  return (
    <svg
      className={`chibi chibi--${state} chibi--${variant} ${className}`}
      viewBox={`${x} ${y} ${w} ${h}`}
      width={size}
      height={(size * h) / w}
      overflow="visible"
      role="img"
      aria-label={`${animal} ${state}`}
    >
      <g className="chibi-figure" style={{ ['--limbs' as string]: art.limbs }}>
        {withBody && art.back}
        {withBody && (
          <g className="chibi-body">
            <ellipse cx="84" cy="205" rx="13" ry="7" fill={art.limbs} />
            <ellipse cx="116" cy="205" rx="13" ry="7" fill={art.limbs} />
            {lifting && (
              <path
                d="M70 166 Q34 100 52 -10 M130 166 Q166 100 148 -10"
                fill="none"
                stroke={art.limbs}
                strokeWidth="17"
                strokeLinecap="round"
              />
            )}
            <ellipse cx="100" cy="178" rx="38" ry="30" fill={art.body} />
            <ellipse cx="100" cy="185" rx="24" ry="19" fill={art.belly} />
            {!lifting && (
              <ellipse
                cx="64"
                cy="172"
                rx="10"
                ry="16"
                transform="rotate(25 64 172)"
                fill={art.limbs}
              />
            )}
            {!lifting && state !== 'turn' && (
              <ellipse
                cx="136"
                cy="172"
                rx="10"
                ry="16"
                transform="rotate(-25 136 172)"
                fill={art.limbs}
              />
            )}
          </g>
        )}
        {withBody && art.neck}
        {art.earL && (
          <g
            className="chibi-ear chibi-ear--l"
            style={{ transformOrigin: `${art.earL.origin[0]}px ${art.earL.origin[1]}px` }}
          >
            {art.earL.node}
          </g>
        )}
        {art.earR && (
          <g
            className="chibi-ear chibi-ear--r"
            style={{ transformOrigin: `${art.earR.origin[0]}px ${art.earR.origin[1]}px` }}
          >
            {art.earR.node}
          </g>
        )}
        {art.head}
        <Eyes y={eyeY} dx={art.eyeDx ?? 24} scale={art.eyeScale ?? 1} state={state} />
        <ellipse cx={62} cy={eyeY + 20} rx="9" ry="5" fill="#ff7aa8" opacity="0.5" />
        <ellipse cx={138} cy={eyeY + 20} rx="9" ry="5" fill="#ff7aa8" opacity="0.5" />
        {mouthY !== null && <Mouth y={mouthY} state={state} />}
        {art.face}
        {state === 'sad' && (
          <path
            d={`M${68} ${eyeY - 19} l15 -7 M${132} ${eyeY - 19} l-15 -7`}
            stroke={INK}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
        {art.accessory}
        {withBody && !lifting && state === 'turn' && <Phone />}
        {withBody && !lifting && state !== 'turn' && art.held}
        {lifting && (
          <g fill={art.limbs}>
            <circle cx="52" cy="-12" r="13" />
            <circle cx="148" cy="-12" r="13" />
          </g>
        )}
      </g>

      {state === 'happy' && (
        <g className="chibi-hearts">
          {[
            [34, 30, 0],
            [168, 44, 0.35],
            [150, -6, 0.7],
          ].map(([hx, hy, delay]) => (
            <g key={hx} transform={`translate(${hx} ${hy}) scale(1.7)`}>
              <path className="chibi-heart" d={HEART} style={{ animationDelay: `${delay}s` }} />
            </g>
          ))}
        </g>
      )}
      {state === 'sad' && (
        <g transform="translate(100 -4)">
          <g className="chibi-cloud">
            <g fill="#8b8fa3">
              <circle cx="-22" cy="0" r="14" />
              <circle cx="0" cy="-8" r="18" />
              <circle cx="22" cy="0" r="14" />
              <rect x="-34" y="0" width="68" height="13" rx="6" />
            </g>
            <path
              className="chibi-rain"
              d="M-16 20 l-3 8 M0 22 l-3 8 M16 20 l-3 8"
              stroke="#7fb4ff"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        </g>
      )}
      {trending && (
        <g transform="translate(170 18)">
          <path
            className="chibi-flame"
            d="M0 18 C-14 14 -14 -2 -4 -14 C-4 -6 2 -4 4 -10 C14 0 14 14 0 18z"
            fill="#ff7a1a"
          />
          <path d="M0 16 C-6 14 -6 6 0 0 C6 6 6 14 0 16z" fill="#ffd23f" />
        </g>
      )}
    </svg>
  );
}
