import createUserData from '@/utils/bot/createUserData';
import { send } from '@/elysia/routes/socket/utils';

export async function notifyStorageUpdate(userId: string, kv: Record<string, string>) {
  if (!global.ActiveSockets?.size) return;
  const sockets = [...ActiveSockets.values()]
    .filter(data => data.subscribed === 'ALL' || data.subscribed.includes(userId));
  if (!sockets.length) return;

  const userData = await createUserData(userId, kv);
  for (const socket of sockets) send(socket.instance, config.server.socket.opcodes.STORAGE_UPDATE, userData);
}
