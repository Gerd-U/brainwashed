import os from 'node:os';

/** First non-internal IPv4 address, preferring typical home/school LAN ranges. */
export function getLanIp(): string {
  const candidates: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const addr of list ?? []) {
      if (addr.family === 'IPv4' && !addr.internal) candidates.push(addr.address);
    }
  }
  const preferred = candidates.find((ip) => /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(ip));
  return preferred ?? candidates[0] ?? 'localhost';
}
