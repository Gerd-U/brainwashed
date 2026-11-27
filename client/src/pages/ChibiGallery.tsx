import { ANIMALS, type ChibiState } from '@brainwashed/shared';
import Chibi from '../components/chibi/Chibi';

const STATES: ChibiState[] = ['idle', 'turn', 'happy', 'sad'];

/** Preview page for the 10 chibis and their states: /chibis */
export default function ChibiGallery() {
  return (
    <main className="chibi-gallery">
      <h1 className="brand">Brainwashed! creators</h1>
      <table>
        <thead>
          <tr>
            <th />
            {STATES.map((s) => (
              <th key={s}>{s}</th>
            ))}
            <th>full</th>
          </tr>
        </thead>
        <tbody>
          {ANIMALS.map((a) => (
            <tr key={a.id}>
              <td>
                <strong>{a.name}</strong>
                <br />
                <span className="muted small">{a.username}</span>
              </td>
              {STATES.map((s) => (
                <td key={s}>
                  <Chibi animal={a.id} state={s} size={120} trending={s === 'happy'} />
                </td>
              ))}
              <td>
                <Chibi animal={a.id} variant="full" size={110} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
