import User from '@/models/User';
import Storage from '@/models/Storage';
import createUserData from '@/utils/bot/createUserData';

export default async function findMonitoredUser(userId: string) {
  const guild = client.guilds.cache.get(config.base_guild_id);
  if (!guild) return { status: 503, error: 'Base guild is not available.' } as const;

  if (!guild.members.cache.has(userId) || !await User.exists({ id: userId })) {
    return { status: 404, error: `User ${userId} is not being monitored by Lantern.` } as const;
  }

  const storage = await Storage.findOne({ userId }).select('kv');
  return { data: await createUserData(userId, storage?.kv || {}) };
}
