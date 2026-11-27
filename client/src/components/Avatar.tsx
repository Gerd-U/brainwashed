import { ANIMAL_BY_ID, type AnimalId } from '@brainwashed/shared';

/** Temporary avatar: colored circle with the animal initial. */
export default function Avatar({ animal, size = 64 }: { animal: AnimalId; size?: number }) {
  const meta = ANIMAL_BY_ID[animal];
  return (
    <div
      className="avatar"
      style={{ width: size, height: size, background: meta.color, fontSize: size * 0.4 }}
      title={meta.name}
    >
      {meta.name[0]}
    </div>
  );
}
