import os from 'node:os';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** First private IPv4 of this machine, so the QR works for phones on the same Wi-Fi. */
function lanIp(): string {
  const all = Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => a && a.family === 'IPv4' && !a.internal)
    .map((a) => a!.address);
  return all.find((ip) => /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(ip)) ?? all[0] ?? '';
}

export default defineConfig({
  plugins: [react()],
  envDir: '..',
  define: { __LAN_IP__: JSON.stringify(lanIp()) },
  server: { port: 5173, host: true },
  preview: { port: 4173, host: true },
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 1000 },
});
