import { useEffect, useState } from 'react';

/** Builds the link the QR points to: PUBLIC_URL if the server has one, else the LAN IP. */
export function useJoinUrl(code: string | undefined) {
  const [base, setBase] = useState<string | null>(null);
  useEffect(() => {
    fetch('/api/info')
      .then((r) => r.json())
      .then((info: { lanIp: string; publicUrl: string | null }) => {
        if (info.publicUrl) return setBase(info.publicUrl.replace(/\/$/, ''));
        const host = ['localhost', '127.0.0.1'].includes(location.hostname)
          ? info.lanIp
          : location.hostname;
        setBase(`${location.protocol}//${host}${location.port ? `:${location.port}` : ''}`);
      })
      .catch(() => setBase(location.origin));
  }, []);
  return base && code ? `${base}/play/${code}` : null;
}
