/** "Brainfeed": the made-up social network of the game. */
export default function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`logo logo--${size}`}>
      <svg viewBox="0 0 64 64" className="logo-mark" aria-hidden>
        <defs>
          <linearGradient id="bf-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a855f7" />
            <stop offset=".5" stopColor="#ec4899" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="18" fill="url(#bf-grad)" />
        <path
          d="M32 48s-15-9-15-19a8.5 8.5 0 0 1 15-5.6A8.5 8.5 0 0 1 47 29c0 10-15 19-15 19z"
          fill="#fff"
        />
        <circle cx="26" cy="29" r="2.6" fill="#ec4899" />
        <circle cx="38" cy="29" r="2.6" fill="#ec4899" />
      </svg>
      <span className="logo-word">Brainfeed</span>
    </span>
  );
}
