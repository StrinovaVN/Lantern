import { users } from '@/src/lib/database/users';

/**
 * Synchronizes the users between the Discord guild and the database.
 *
 * @throws {Error} If the base guild is not found.
 * @returns {Promise<void>} A promise that resolves when the synchronization is complete.
 */
async function syncUsers() {
  const guild = client.guilds.cache.get(config.base_guild_id);
  if (!guild) throw new Error('Base guild not found.');

  const members = await guild.members.fetch();

  const allUsers = await users.list();
  const usersToCreate = members.filter(member => !allUsers.some(user => user.id === member.user.id)).map(member => member);

  if (usersToCreate.length > 0) {
    await users.add(usersToCreate.map(member => member.user.id))
      .then(() => logger.log('database', `${usersToCreate.length} users have been added to the database.`))
      .catch(error => logger.error(error));
  }

  const usersToDelete = allUsers.filter(user => !members.some(member => user.id === member.user.id));

  if (usersToDelete.length > 0) {
    await users.remove(usersToDelete.map(user => user.id))
      .then(() => logger.log('database', `${usersToDelete.length} users have been removed from the database.`))
      .catch(error => logger.error(error));
  }
}

export default syncUsers;
