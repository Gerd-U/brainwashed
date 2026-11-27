import { ANIMAL_BY_ID, type AnimalId, type ChibiState } from '@brainwashed/shared';
import Chibi from './chibi/Chibi';

interface Props {
  animal: AnimalId;
  size?: number;
  state?: ChibiState;
  trending?: boolean;
}

/** Round avatar with the chibi head, like a profile picture. */
export default function Avatar({ animal, size = 64, state = 'idle', trending }: Props) {
  const meta = ANIMAL_BY_ID[animal];
  return (
    <div
      className="avatar"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 50% 35%, ${meta.ui}55, #1a1030 75%)`,
      }}
      title={meta.name}
    >
      <Chibi animal={animal} variant="head" size={size * 0.92} state={state} trending={trending} />
    </div>
  );
}
