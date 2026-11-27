interface Props {
  endsAt: number | null;
  totalMs: number;
  now: number;
  size: number;
  stroke?: number;
  paused?: boolean;
}

/** Circular countdown drawn around an avatar. */
export default function TimerRing({ endsAt, totalMs, now, size, stroke = 6, paused }: Props) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const left = endsAt ? Math.max(0, Math.min(1, (endsAt - now) / totalMs)) : 1;
  const urgent = endsAt !== null && endsAt - now < 5000 && !paused;
  return (
    <svg className={`timer-ring ${urgent ? 'urgent' : ''}`} width={size} height={size}>
      <circle cx={size / 2} cy={size / 2} r={r} className="timer-track" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        className="timer-bar"
        strokeWidth={stroke}
        strokeDasharray={c}
        strokeDashoffset={c * (1 - left)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}
