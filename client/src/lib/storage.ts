const HOST_KEY = 'brainfeed.host';
const playerKey = (code: string) => `brainfeed.player.${code.toUpperCase()}`;

export interface PlayerCredentials {
  playerId: string;
  secret: string;
}

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export const storage = {
  getHost: () => read<{ code: string; hostToken: string }>(HOST_KEY),
  setHost(v: { code: string; hostToken: string } | null) {
    if (v) localStorage.setItem(HOST_KEY, JSON.stringify(v));
    else localStorage.removeItem(HOST_KEY);
  },
  getPlayer(code: string): PlayerCredentials | null {
    const v = read<PlayerCredentials>(playerKey(code));
    return v?.playerId && v.secret ? v : null;
  },
  setPlayer(code: string, v: PlayerCredentials | null) {
    if (v) localStorage.setItem(playerKey(code), JSON.stringify(v));
    else localStorage.removeItem(playerKey(code));
  },
};
