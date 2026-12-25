import { users } from '@/src/lib/database/users';
import { storages } from '@/src/lib/database/storage';
import createUserData from '@/utils/bot/createUserData';

export default async function findMonitoredUser(userId: string) {
  const guild = client.guilds.cache.get(config.base_guild_id);
  if (!guild) return { status: 503, error: 'Base guild is not available.' } as const;

  if (!guild.members.cache.has(userId) || !await users.get(userId)) {
    return { status: 404, error: `User ${userId} is not being monitored by Lantern.` } as const;
  }

  const storage = await storages.get(userId);
  return { data: await createUserData(userId, storage?.kv || {}) };
}
