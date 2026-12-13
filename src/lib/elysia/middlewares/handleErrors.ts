import { NotFound } from 'elysia';
import notFoundHandler from '@/elysia/middlewares/notFoundHandler';
import { sendError } from '@/elysia/middlewares/addCustomMethods';

function handleErrors(error: unknown) {
  if (error instanceof NotFound) return notFoundHandler();

  logger.error(error);

  return sendError('Internal Server Error', 500);
}

export default handleErrors;
