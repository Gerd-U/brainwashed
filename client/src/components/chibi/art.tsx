import type { ReactNode } from 'react';
import type { AnimalId } from '@brainwashed/shared';

/**
 * Hand-made SVG parts for each animal. Shared frame (viewBox units):
 * head centered at (100, 92) with radius ~64, small body under it at (100, 176).
 */
export interface Ear {
  node: ReactNode;
  /** Pivot used when the ear droops (sad state). */
  origin: [number, number];
}

export interface AnimalArt {
  body: string;
  belly: string;
  limbs: string;
  /** Drawn behind everything (tails, back hair). */
  back?: ReactNode;
  earL?: Ear;
  earR?: Ear;
  /** Head shape and face patches, drawn before the eyes. */
  head: ReactNode;
  eyeY?: number;
  eyeDx?: number;
  eyeScale?: number;
  /** Nose, beak, whiskers: drawn after the eyes. */
  face?: ReactNode;
  /** Around the neck (scarf). */
  neck?: ReactNode;
  /** Worn on the head or face, drawn last. */
  accessory?: ReactNode;
  /** Held in the right paw when it is not holding the phone. */
  held?: ReactNode;
}

const INK = '#2a1b3d';

export const ART: Record<AnimalId, AnimalArt> = {
  sloth: {
    body: '#7d8f4e',
    belly: '#a9b77a',
    limbs: '#5f6e38',
    earL: { node: <circle cx="40" cy="86" r="11" fill="#5f6e38" />, origin: [46, 92] },
    earR: { node: <circle cx="160" cy="86" r="11" fill="#5f6e38" />, origin: [154, 92] },
    head: (
      <>
        <circle cx="100" cy="92" r="64" fill="#7d8f4e" />
        <ellipse cx="100" cy="102" rx="52" ry="42" fill="#e9dcbc" />
        <path d="M58 92 q18 -14 34 6 q-6 18 -22 16 q-14 -4 -12 -22z" fill="#4b3a26" />
        <path d="M142 92 q-18 -14 -34 6 q6 18 22 16 q14 -4 12 -22z" fill="#4b3a26" />
      </>
    ),
    eyeY: 100,
    eyeDx: 25,
    eyeScale: 0.8,
    face: <ellipse cx="100" cy="118" rx="9" ry="6" fill={INK} />,
    accessory: (
      <>
        <path
          d="M34 96 Q34 18 100 18 Q166 18 166 96"
          fill="none"
          stroke="#2b2b3a"
          strokeWidth="9"
        />
        <rect x="22" y="78" width="24" height="40" rx="10" fill="#ec4899" />
        <rect x="154" y="78" width="24" height="40" rx="10" fill="#ec4899" />
        <rect x="27" y="86" width="8" height="24" rx="4" fill="#ffffff66" />
      </>
    ),
  },

  toucan: {
    body: '#f28c28',
    belly: '#ffe2b0',
    limbs: '#c9661a',
    earL: {
      node: <path d="M88 32 q-8 -26 6 -30 q6 14 2 30z" fill="#c9661a" />,
      origin: [92, 32],
    },
    earR: {
      node: <path d="M104 30 q4 -24 20 -22 q-4 16 -12 26z" fill="#c9661a" />,
      origin: [108, 32],
    },
    head: (
      <>
        <circle cx="100" cy="92" r="64" fill="#f28c28" />
        <ellipse cx="100" cy="96" rx="46" ry="34" fill="#fff4e0" />
      </>
    ),
    face: (
      <>
        <path
          d="M84 110 Q100 100 118 110 Q160 118 170 140 Q140 136 116 128 Q96 126 84 110z"
          fill="#ffcf33"
        />
        <path d="M150 128 Q162 132 170 140 Q156 138 146 134z" fill="#e0383e" />
        <path d="M86 112 Q110 122 150 130" fill="none" stroke="#c98a00" strokeWidth="2" />
      </>
    ),
    held: (
      <g>
        <rect x="140" y="160" width="7" height="26" rx="3" fill="#2b2b3a" />
        <circle cx="143.5" cy="156" r="10" fill="#9aa3b5" />
        <path d="M136 154 h15 M136 158 h15" stroke="#6b7385" strokeWidth="1.5" />
      </g>
    ),
  },

  frog: {
    body: '#e0383e',
    belly: '#ffb3a8',
    limbs: '#b02a30',
    head: (
      <>
        <circle cx="66" cy="54" r="24" fill="#e0383e" />
        <circle cx="134" cy="54" r="24" fill="#e0383e" />
        <ellipse cx="100" cy="98" rx="74" ry="56" fill="#e0383e" />
        <circle cx="60" cy="88" r="5" fill="#2a1b3d" opacity="0.25" />
        <circle cx="146" cy="76" r="4" fill="#2a1b3d" opacity="0.25" />
        <circle cx="136" cy="120" r="5" fill="#2a1b3d" opacity="0.2" />
      </>
    ),
    eyeY: 56,
    eyeDx: 34,
    eyeScale: 0.95,
    face: (
      <>
        <circle cx="94" cy="102" r="2.5" fill={INK} />
        <circle cx="106" cy="102" r="2.5" fill={INK} />
      </>
    ),
    accessory: (
      <>
        <path d="M30 86 Q100 70 170 86 L170 100 Q100 84 30 100z" fill="#ffffff" />
        <path d="M30 92 Q100 77 170 92" fill="none" stroke="#22d3ee" strokeWidth="4" />
      </>
    ),
  },

  monkey: {
    body: '#8a5a3b',
    belly: '#e7c9a3',
    limbs: '#6e4329',
    back: (
      <path
        d="M128 196 q48 6 46 -30 q-2 -22 -20 -18"
        fill="none"
        stroke="#6e4329"
        strokeWidth="9"
        strokeLinecap="round"
      />
    ),
    earL: {
      node: (
        <>
          <circle cx="36" cy="96" r="19" fill="#8a5a3b" />
          <circle cx="36" cy="96" r="10" fill="#e7c9a3" />
        </>
      ),
      origin: [50, 96],
    },
    earR: {
      node: (
        <>
          <circle cx="164" cy="96" r="19" fill="#8a5a3b" />
          <circle cx="164" cy="96" r="10" fill="#e7c9a3" />
        </>
      ),
      origin: [150, 96],
    },
    head: (
      <>
        <circle cx="100" cy="92" r="64" fill="#8a5a3b" />
        <path
          d="M100 72 C84 52 50 62 54 96 C56 126 80 146 100 146 C120 146 144 126 146 96 C150 62 116 52 100 72z"
          fill="#e7c9a3"
        />
      </>
    ),
    face: (
      <>
        <ellipse cx="94" cy="118" rx="2.5" ry="2" fill={INK} />
        <ellipse cx="106" cy="118" rx="2.5" ry="2" fill={INK} />
      </>
    ),
    accessory: (
      <>
        <path d="M44 66 Q50 18 100 18 Q150 18 156 66 Q100 52 44 66z" fill="#3b82f6" />
        <path d="M44 66 Q20 58 14 42 Q36 40 56 54z" fill="#1e40af" />
        <circle cx="100" cy="22" r="5" fill="#1e40af" />
        <path d="M70 26 Q100 40 130 26" fill="none" stroke="#ffffff88" strokeWidth="3" />
      </>
    ),
  },

  cat: {
    body: '#b9a3e3',
    belly: '#eee6ff',
    limbs: '#9a83c9',
    back: (
      <path
        d="M130 196 q40 0 42 -34 q0 -14 -12 -16"
        fill="none"
        stroke="#9a83c9"
        strokeWidth="10"
        strokeLinecap="round"
      />
    ),
    earL: {
      node: (
        <>
          <path d="M44 62 L46 8 L92 36z" fill="#b9a3e3" />
          <path d="M52 52 L54 22 L80 38z" fill="#ffb3d1" />
        </>
      ),
      origin: [64, 48],
    },
    earR: {
      node: (
        <>
          <path d="M156 62 L154 8 L108 36z" fill="#b9a3e3" />
          <path d="M148 52 L146 22 L120 38z" fill="#ffb3d1" />
        </>
      ),
      origin: [136, 48],
    },
    head: <circle cx="100" cy="94" r="64" fill="#b9a3e3" />,
    face: (
      <>
        <path d="M95 114 h10 l-5 6z" fill="#ff7aa8" />
        <path
          d="M40 112 l26 2 M40 124 l26 -4 M160 112 l-26 2 M160 124 l-26 -4"
          stroke="#6b5a8e"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </>
    ),
    accessory: (
      <>
        <rect x="56" y="48" width="38" height="20" rx="9" fill="#1d1330" />
        <rect x="106" y="48" width="38" height="20" rx="9" fill="#1d1330" />
        <path d="M94 56 h12" stroke="#1d1330" strokeWidth="4" />
        <path d="M62 54 l10 0" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
        <path d="M112 54 l10 0" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },

  fox: {
    body: '#d9561f',
    belly: '#fff1e6',
    limbs: '#3a2430',
    back: (
      <path
        d="M126 190 q50 4 52 -40 q-24 6 -40 26z"
        fill="#d9561f"
        stroke="#fff1e6"
        strokeWidth="0"
      />
    ),
    earL: {
      node: (
        <>
          <path d="M40 64 L44 4 L94 40z" fill="#d9561f" />
          <path d="M44 4 L46 26 L60 18z" fill="#3a2430" />
        </>
      ),
      origin: [64, 50],
    },
    earR: {
      node: (
        <>
          <path d="M160 64 L156 4 L106 40z" fill="#d9561f" />
          <path d="M156 4 L154 26 L140 18z" fill="#3a2430" />
        </>
      ),
      origin: [136, 50],
    },
    head: (
      <>
        <circle cx="100" cy="92" r="64" fill="#d9561f" />
        <path
          d="M38 104 Q60 92 100 118 Q140 92 162 104 Q150 156 100 156 Q50 156 38 104z"
          fill="#fff1e6"
        />
      </>
    ),
    face: <ellipse cx="100" cy="120" rx="8" ry="5.5" fill={INK} />,
    neck: (
      <>
        <path d="M60 150 Q100 170 140 150 L142 164 Q100 184 58 164z" fill="#22d3ee" />
        <path d="M120 162 l10 34 l14 -4 l-8 -34z" fill="#22d3ee" />
        <path
          d="M68 156 l6 14 M84 162 l4 14 M100 164 l0 14 M116 162 l-4 14"
          stroke="#a855f7"
          strokeWidth="4"
        />
      </>
    ),
  },

  panda: {
    body: '#2b2b3a',
    belly: '#f4f4f4',
    limbs: '#2b2b3a',
    earL: { node: <circle cx="48" cy="44" r="20" fill="#2b2b3a" />, origin: [56, 56] },
    earR: { node: <circle cx="152" cy="44" r="20" fill="#2b2b3a" />, origin: [144, 56] },
    head: (
      <>
        <circle cx="100" cy="92" r="64" fill="#f4f4f4" />
        <ellipse cx="74" cy="100" rx="17" ry="21" transform="rotate(25 74 100)" fill="#2b2b3a" />
        <ellipse cx="126" cy="100" rx="17" ry="21" transform="rotate(-25 126 100)" fill="#2b2b3a" />
      </>
    ),
    face: <ellipse cx="100" cy="118" rx="8" ry="5.5" fill={INK} />,
    held: (
      <g>
        <path
          d="M134 186 L158 140 M140 188 L164 144"
          stroke="#b07a3c"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="160" cy="138" r="7" fill="#fff6e0" stroke="#e5d3a8" strokeWidth="2" />
      </g>
    ),
  },

  penguin: {
    body: '#2f5fa8',
    belly: '#f4f8ff',
    limbs: '#24497f',
    head: (
      <>
        <circle cx="100" cy="92" r="64" fill="#2f5fa8" />
        <path
          d="M100 74 C88 56 52 62 52 98 C52 130 76 148 100 148 C124 148 148 130 148 98 C148 62 112 56 100 74z"
          fill="#f4f8ff"
        />
      </>
    ),
    face: <path d="M90 114 L110 114 L100 126z" fill="#ffa53d" />,
    held: (
      <g>
        <rect x="76" y="166" width="48" height="24" rx="12" fill="#3b3f52" />
        <path d="M88 172 v12 M82 178 h12" stroke="#ffffff" strokeWidth="3" />
        <circle cx="110" cy="174" r="3" fill="#ec4899" />
        <circle cx="116" cy="181" r="3" fill="#22d3ee" />
      </g>
    ),
  },

  capybara: {
    body: '#c8a27a',
    belly: '#dcc09c',
    limbs: '#a8825c',
    earL: { node: <ellipse cx="54" cy="44" rx="10" ry="8" fill="#a8825c" />, origin: [58, 50] },
    earR: { node: <ellipse cx="146" cy="44" rx="10" ry="8" fill="#a8825c" />, origin: [142, 50] },
    head: (
      <>
        <rect x="38" y="36" width="124" height="118" rx="54" fill="#c8a27a" />
        <ellipse cx="100" cy="126" rx="40" ry="26" fill="#a8825c" />
      </>
    ),
    eyeY: 92,
    eyeScale: 0.85,
    face: (
      <>
        <ellipse cx="90" cy="118" rx="4" ry="3" fill={INK} />
        <ellipse cx="110" cy="118" rx="4" ry="3" fill={INK} />
      </>
    ),
    accessory: (
      <>
        <circle cx="100" cy="26" r="18" fill="#ff8c1a" />
        <circle cx="94" cy="20" r="4" fill="#ffb366" />
        <path d="M100 8 q10 -10 20 -4 q-8 8 -20 4z" fill="#3fa34d" />
      </>
    ),
  },

  owl: {
    body: '#6b4aa8',
    belly: '#c9b8ec',
    limbs: '#ffa53d',
    earL: { node: <path d="M44 56 L40 14 L76 38z" fill="#553a8a" />, origin: [56, 46] },
    earR: { node: <path d="M156 56 L160 14 L124 38z" fill="#553a8a" />, origin: [144, 46] },
    head: (
      <>
        <circle cx="100" cy="92" r="64" fill="#6b4aa8" />
        <circle cx="74" cy="98" r="26" fill="#d8ccf2" />
        <circle cx="126" cy="98" r="26" fill="#d8ccf2" />
      </>
    ),
    eyeY: 98,
    eyeDx: 26,
    face: <path d="M93 116 L107 116 L100 130z" fill="#ffa53d" />,
    accessory: (
      <>
        <circle cx="74" cy="98" r="20" fill="#ffffff22" stroke="#ffd23f" strokeWidth="4" />
        <circle cx="126" cy="98" r="20" fill="#ffffff22" stroke="#ffd23f" strokeWidth="4" />
        <path d="M94 96 Q100 90 106 96" fill="none" stroke="#ffd23f" strokeWidth="4" />
      </>
    ),
  },

  raccoon: {
    body: '#8e909c',
    belly: '#e6e3dc',
    limbs: '#4a4b55',
    back: (
      <g>
        <path
          d="M128 194 q46 8 50 -34 q2 -16 -10 -20"
          fill="none"
          stroke="#8e909c"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M150 194 l8 -10 M168 178 l10 -6 M174 158 l12 -2"
          stroke="#3b3c45"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>
    ),
    earL: {
      node: (
        <>
          <path d="M42 66 Q38 26 70 34 Q74 52 60 66z" fill="#8e909c" />
          <path d="M50 60 Q48 38 66 42 Q66 52 58 60z" fill="#3b3c45" />
        </>
      ),
      origin: [58, 62],
    },
    earR: {
      node: (
        <>
          <path d="M158 66 Q162 26 130 34 Q126 52 140 66z" fill="#8e909c" />
          <path d="M150 60 Q152 38 134 42 Q134 52 142 60z" fill="#3b3c45" />
        </>
      ),
      origin: [142, 62],
    },
    head: (
      <>
        <circle cx="100" cy="94" r="64" fill="#8e909c" />
        <path d="M44 112 Q100 160 156 112 Q150 156 100 158 Q50 156 44 112z" fill="#e6e3dc" />
        <path
          d="M40 96 Q60 78 100 92 Q140 78 160 96 Q158 120 132 118 Q112 116 100 106 Q88 116 68 118 Q42 120 40 96z"
          fill="#2f3039"
        />
        <path
          d="M70 62 Q100 50 130 62"
          fill="none"
          stroke="#e6e3dc"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </>
    ),
    eyeY: 100,
    eyeDx: 26,
    eyeScale: 0.9,
    face: <ellipse cx="100" cy="122" rx="9" ry="6.5" fill="#22232b" />,
    accessory: (
      <>
        <path d="M46 54 Q52 16 100 16 Q148 16 154 54z" fill="#f2c230" />
        <path d="M30 58 Q100 36 170 58 Q172 66 164 68 Q100 50 36 68 Q28 66 30 58z" fill="#e0a91a" />
        <path d="M58 40 Q100 30 142 40" fill="none" stroke="#c98d0c" strokeWidth="3" />
      </>
    ),
  },
};
