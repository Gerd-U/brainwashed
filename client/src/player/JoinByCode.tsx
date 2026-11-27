import Logo from '../components/Logo';
import { useState } from 'react';
import { useNavigate } from 'react-router';

export default function JoinByCode() {
  const [code, setCode] = useState('');
  const navigate = useNavigate();
  return (
    <main className="player join">
      <Logo size="md" />
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length === 4) navigate(`/play/${code}`);
        }}
      >
        <label htmlFor="code">Room code</label>
        <input
          id="code"
          className="input code-input"
          value={code}
          maxLength={4}
          autoCapitalize="characters"
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
        />
        <button className="btn btn-primary" disabled={code.length !== 4}>
          Join
        </button>
      </form>
    </main>
  );
}
