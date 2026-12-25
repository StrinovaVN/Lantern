import { Elysia } from 'elysia';
import { users } from '@/src/lib/database/users';
import usersRoute from '@/elysia/routes/api/v1/users';
import userRoute from '@/elysia/routes/api/v1/users/[user_id]';
import storageRoute from '@/elysia/routes/api/v1/users/[user_id]/storage';
import storageKeyRoute from '@/elysia/routes/api/v1/users/[user_id]/storage/[key]';
import moderationRoute from '@/elysia/routes/api/v2/moderation';
import graphqlRoute from '@/elysia/routes/api/graphql';
import socketRoute from '@/elysia/routes/socket';

const routes = new Elysia({ name: 'routes' })
  .get('/', async () => {
    const currentlyMonitoringUsers = await users.count();

    return {
      data: {
        info: `Hello! Navigator my name is ${client.user?.tag}`,
        discord: 'https://discord.gg/pfGHWWwcPT',
        currently_monitoring_users: currentlyMonitoringUsers
      }
    };
  })
  .use(usersRoute)
  .use(userRoute)
  .use(storageRoute)
  .use(storageKeyRoute)
  .use(moderationRoute)
  .use(graphqlRoute)
  .use(socketRoute);

export default routes;
