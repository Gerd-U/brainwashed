/** "Brainwashed!" wordmark, printed as a die-cut sticker. */
export default function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`logo logo--${size}`} aria-label="Brainwashed!">
      <span className="logo-sticker" aria-hidden>
        <span className="logo-brain">Brain</span>
        <span className="logo-washed">washed!</span>
      </span>
    </span>
  );
}
