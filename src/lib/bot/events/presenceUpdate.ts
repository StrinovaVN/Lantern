import createUserData from '@/utils/bot/createUserData';
import { send as socket_send } from '@/elysia/routes/socket/utils';
import { storages } from '@/src/lib/database/storage';
import { users } from '@/src/lib/database/users';
import type { EventType } from '@/src/types';

export default {
  name: 'presenceUpdate',
  execute: async (oldPresence, newPresence) => {
    if (!newPresence.user) return;

    if (oldPresence?.user) {
      if (oldPresence.status !== 'offline' && newPresence.status === 'offline') {
        const date = new Date();
        await users.setLastSeen(newPresence.user.id, date);
        client.lastSeens.set(newPresence.user.id, date);
      };

      if (oldPresence.status === 'offline' && newPresence.status !== 'offline') {
        await users.setLastSeen(newPresence.user.id, null);

        client.lastSeens.delete(newPresence.user.id);
      }
    }

    // find if any socket is monitoring the user
    const anySocketMonitoring = [...ActiveSockets.values()]
      .some(data => data.subscribed === 'ALL' || data.subscribed.includes(newPresence.user!.id));

    if (!anySocketMonitoring) return;

    const user_storage = await storages.get(newPresence.user.id);
    const userData = await createUserData(newPresence.user.id, user_storage?.kv || {});

    // Send a message to all active sockets that the user's presence has changed
    for (const [, data] of ActiveSockets) {
      if (data.subscribed === 'ALL' || data.subscribed.includes(newPresence.user.id)) {
        socket_send(data.instance, config.server.socket.opcodes.PRESENCE_UPDATE, userData);
      }
    }
  }
} satisfies EventType;
