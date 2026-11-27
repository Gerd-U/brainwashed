import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents, SocketData } from '@brainwashed/shared';
import { getLanIp } from './net';
import { RoomManager } from './rooms';

// In dev (`--dev`) the API always lives on SERVER_PORT/3001 so a PORT meant for Vite does not clash.
const DEV = process.argv.includes('--dev');
const PORT = Number((DEV ? process.env.SERVER_PORT : process.env.PORT) ?? 3001);
const HOST = '0.0.0.0';
const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, '../../client/dist');

const app = express();
const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents, object, SocketData>(httpServer, {
  cors: { origin: true },
});

app.get('/api/info', (_req, res) => {
  res.json({ lanIp: getLanIp(), publicUrl: process.env.PUBLIC_URL ?? null });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// In production the same Express server serves the client build.
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api|socket\.io).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const rooms = new RoomManager(io);
io.on('connection', (socket) => rooms.attach(socket));

httpServer.listen(PORT, HOST, () => {
  console.log(`Brainfeed server on http://${HOST}:${PORT} (LAN: http://${getLanIp()}:${PORT})`);
});
