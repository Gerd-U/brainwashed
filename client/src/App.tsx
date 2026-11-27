import Logo from './components/Logo';
import { Link, Route, Routes } from 'react-router';
import HostApp from './host/HostApp';
import PlayerApp from './player/PlayerApp';
import JoinByCode from './player/JoinByCode';
import ChibiGallery from './pages/ChibiGallery';

function Home() {
  return (
    <main className="home">
      <Logo size="md" />
      <p className="muted">A memory game about social media. Don't get brainwashed.</p>
      <div className="home-actions">
        <Link className="btn btn-primary" to="/host">
          I'm the host
        </Link>
        <Link className="btn" to="/play">
          I'm a player
        </Link>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/host" element={<HostApp />} />
      <Route path="/play" element={<JoinByCode />} />
      <Route path="/play/:code" element={<PlayerApp />} />
      <Route path="/chibis" element={<ChibiGallery />} />
    </Routes>
  );
}
