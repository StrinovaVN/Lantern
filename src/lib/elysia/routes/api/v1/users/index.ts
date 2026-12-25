import { Elysia } from 'elysia';
import { users } from '@/src/lib/database/users';
import createUserData from '@/utils/bot/createUserData';
import { storages } from '@/src/lib/database/storage';
import { validateBulkUserIds } from '@/elysia/middlewares/validateRequest';

const usersRoute = new Elysia({ name: 'users-route' })
  .get('/api/v1/users', async ({ request, status }) => {
    const validation = validateBulkUserIds(request);
    if (!validation.success) return status(400, { errors: validation.error });

    const userIds = validation.data;

    if (userIds.length === config.max_bulk_get_users_size) {
      return status(400, {
        error: `You can only request up to ${config.max_bulk_get_users_size} users at once.`
      });
    }

    const monitored = await users.list(userIds);

    const notMonitoredUsers = userIds.filter(id => !monitored.some(({ id: userId }) => userId === id));
    if (notMonitoredUsers.length === userIds.length) {
      return status(404, { error: 'Users you requested are not monitored by Lantern.' });
    }

    const usersStorages = await storages.list(userIds);

    return Promise.all(monitored.map(user => {
      const userStorage = usersStorages.find(({ userId }) => userId === user.id);

      return createUserData(user.id, userStorage?.kv || {});
    }));
  });

export default usersRoute;
