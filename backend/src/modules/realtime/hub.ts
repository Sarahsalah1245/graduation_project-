import type http from 'node:http';
import Redis from 'ioredis';
import { Server } from 'socket.io';
import { prisma } from '../../shared/prisma';
import { logger, securityEvent } from '../../shared/logger';
import { EVENTS_CHANNEL, type RealtimeEvent } from '../../shared/events';
import { verifyAccess } from '../auth/tokens';
import { isSessionRevoked } from '../auth/tokens';

/**
 * Socket.IO hub (S7 task 1, PRO-07): authenticated handshake with the mobile access token; each socket
 * joins only its own room "user:<id>". Events arrive from Redis (shared/events.ts), so the worker and
 * every API replica can notify any connected user. Clients cannot join other rooms.
 */
export function attachRealtime(server: http.Server): { close(): Promise<void> } {
  const io = new Server(server, { path: '/socket.io/', serveClient: false, cors: { origin: false } });

  io.use(async (socket, next) => {
    try {
      const token = String((socket.handshake.auth as { token?: unknown })?.token ?? '');
      const claims = verifyAccess(token, 'fenak-mobile');
      if (claims === 'wrong-audience') throw new Error('audience');
      if (await isSessionRevoked(claims.sid)) throw new Error('revoked');
      const u = await prisma.user.findUnique({ where: { id: claims.sub }, select: { accountStatus: true, tokenVersion: true } });
      if (!u || u.accountStatus !== 'ACTIVE' || u.tokenVersion !== claims.tv) throw new Error('inactive');
      socket.data.userId = claims.sub;
      next();
    } catch (e) {
      securityEvent('socket_auth_rejected', { ip: socket.handshake.address, reason: (e as Error).message });
      next(new Error('UNAUTHENTICATED'));
    }
  });

  io.on('connection', (socket) => {
    void socket.join(`user:${socket.data.userId as string}`);
    socket.emit('ready', { userId: socket.data.userId });
  });

  const sub = new Redis(process.env.REDIS_URL ?? '', { maxRetriesPerRequest: null });
  void sub.subscribe(EVENTS_CHANNEL);
  sub.on('message', (_channel, raw) => {
    try {
      const e = JSON.parse(raw) as RealtimeEvent;
      io.to(`user:${e.userId}`).emit(e.event, e.payload);
    } catch {
      logger.warn('malformed realtime event dropped');
    }
  });

  return {
    async close() {
      await new Promise<void>((r) => io.close(() => r()));
      await sub.quit();
    },
  };
}
