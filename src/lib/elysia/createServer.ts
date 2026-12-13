import { Elysia, ParseError, ValidationError, status } from 'elysia';
import { openapi } from '@elysia/openapi';
import { cors } from '@elysia/cors';
import fs from 'node:fs';
import path from 'node:path';
import routes from '@/elysia/routes';
import { graphqlPath } from '@/elysia/routes/api/graphql';
import crons from '@/elysia/crons';
import { getClientIp } from '@/elysia/middlewares/addCustomMethods';
import handleErrors from '@/elysia/middlewares/handleErrors';
import createRateLimiter from '@/elysia/middlewares/rateLimit';
import {
  acquireRequestLock,
  releaseRequestLock
} from '@/elysia/middlewares/handleSimultaneousRequests';
import {
  finishRequestLog,
  startRequestLog
} from '@/elysia/middlewares/requestLogger';

// const docsPath = '/docs';
// const docsTheme = new HTMLRewriter().on('head', {
//   element(head) {
//     head.append('<style>html:has(body.dark-mode) { filter: grayscale(1); }</style>', { html: true });
//   }
// });

async function createServer() {
  const swaggerSpec = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'openapi.json'), 'utf-8')
  );

  const isRateLimited = createRateLimiter();
  const app = new Elysia()
    .onRequest(({ request, server, set }) => {
      startRequestLog(request, getClientIp(request, server));
      if (isRateLimited(request, server?.requestIP(request)?.address ?? null)) {
        set.headers['retry-after'] = '1';
        set.headers['cache-control'] = 'no-store';
        set.headers['access-control-allow-origin'] = '*';
        set.headers['access-control-expose-headers'] = 'Retry-After';
        return status(429, { error: 'Too many requests.' });
      }
    })
    .use(cors({
      origin: true,
      credentials: false
    }))
    .onBeforeHandle(async ({ request, body, server }) => {
      await acquireRequestLock(request, body, getClientIp(request, server));
    })
    .onAfterResponse(({ request, responseValue, set }) => {
      releaseRequestLock(request);
      const statusCode = responseValue instanceof Response ? responseValue.status : set.status;
      finishRequestLog(request, typeof statusCode === 'number' ? statusCode : 200);
    })
    .onError(({ error, request, path }) => {
      releaseRequestLock(request);

      if ((path === graphqlPath || path === `${graphqlPath}/`) &&
          (error instanceof ParseError || error instanceof ValidationError)) {
        finishRequestLog(request, 400);
        return status(400, { errors: [{ message: 'Expected a JSON object with a GraphQL query string.' }] });
      }

      const response = handleErrors(error);
      finishRequestLog(request, response.status);

      return response;
    })
    .use(crons)
    .use(routes)
    // .onAfterHandle(({ responseValue }) => {
    //   if (responseValue instanceof Response && responseValue.headers.get('content-type')?.startsWith('text/html')) {
    //     return docsTheme.transform(responseValue);
    //   }
    // })
    .use(openapi({
      path: '/docs',
      provider: 'scalar',
      openapiVersion: swaggerSpec.openapi,
      embedSpec: true,
      exclude: {
        paths: [
          '/',
          '/socket',
          graphqlPath,
          '/api/v1/users',
          '/api/v1/users/:user_id',
          '/api/v1/users/:user_id/storage',
          '/api/v1/users/:user_id/storage/:key',
          '/api/v2/bans',
          '/api/v2/timeouts'
        ]
      },
      documentation: swaggerSpec
    }))
    .listen(config.server.port, () => {
      logger.log('http', `Server is listening on port ${config.server.port}.`);
    });

  return app;
}

export default createServer;
