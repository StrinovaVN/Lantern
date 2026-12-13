import { Elysia } from 'elysia';
import findMonitoredUser from '@/utils/bot/findMonitoredUser';
import { validateUserId } from '@/elysia/middlewares/validateRequest';

const userRoute = new Elysia({ name: 'user-route' })
  .get('/api/v1/users/:user_id', async ({ params, status }) => {
    const userIdValidation = validateUserId(params.user_id);
    if (!userIdValidation.success) return status(400, { errors: userIdValidation.error });

    const result = await findMonitoredUser(userIdValidation.data);
    if (result.status) return status(result.status, { error: result.error });
    return result.data;
  });

export default userRoute;
