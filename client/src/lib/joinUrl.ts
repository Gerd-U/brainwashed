declare const __LAN_IP__: string;

/**
 * Link the QR points to. VITE_PUBLIC_URL wins; on localhost (dev in class) the LAN IP is used
 * so phones on the same Wi-Fi can open it; otherwise (Vercel) the current domain.
 */
export function useJoinUrl(code: string | undefined) {
  if (!code) return null;
  const configured = import.meta.env.VITE_PUBLIC_URL as string | undefined;
  let base = configured?.replace(/\/$/, '');
  if (!base) {
    const local = ['localhost', '127.0.0.1'].includes(location.hostname);
    const host = local && __LAN_IP__ ? __LAN_IP__ : location.hostname;
    base = `${location.protocol}//${host}${location.port ? `:${location.port}` : ''}`;
  }
  return `${base}/play/${code}`;
}
