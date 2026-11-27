const HOST_KEY = 'brainfeed.host';
const playerKey = (code: string) => `brainfeed.player.${code.toUpperCase()}`;

export const storage = {
  getHost(): { code: string; hostToken: string } | null {
    try {
      return JSON.parse(localStorage.getItem(HOST_KEY) ?? 'null');
    } catch {
      return null;
    }
  },
  setHost(v: { code: string; hostToken: string } | null) {
    if (v) localStorage.setItem(HOST_KEY, JSON.stringify(v));
    else localStorage.removeItem(HOST_KEY);
  },
  getPlayerId(code: string): string | null {
    return localStorage.getItem(playerKey(code));
  },
  setPlayerId(code: string, id: string | null) {
    if (id) localStorage.setItem(playerKey(code), id);
    else localStorage.removeItem(playerKey(code));
  },
};
