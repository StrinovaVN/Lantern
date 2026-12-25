import { apollo } from '@elysia/apollo';
import { GraphQLError } from 'graphql';
import { validateUserId } from '@/elysia/middlewares/validateRequest';
import { users } from '@/src/lib/database/users';
import type { SpotifyActivity, UserData } from '@/src/types';
import findMonitoredUser from '@/utils/bot/findMonitoredUser';
import { typeDefs } from './schema';

export const graphqlPath = '/graphql';

const graphqlRoute = await apollo({
  path: graphqlPath,
  enablePlayground: true,
  introspection: true,
  typeDefs,
  resolvers: {
    Query: {
      monitoredUserCount: () => users.count(),
      async user(_: unknown, { id }: { id: string }) {
        const validation = validateUserId(id);
        if (!validation.success) {
          throw new GraphQLError(validation.error, { extensions: { code: 'BAD_USER_INPUT' } });
        }

        const result = await findMonitoredUser(validation.data);
        if (result.status === 404) return null;
        if (result.status === 503) {
          throw new GraphQLError(result.error, { extensions: { code: 'SERVICE_UNAVAILABLE' } });
        }
        return result.data;
      }
    },
    User: {
      storage({ storage }: UserData) {
        const entries = storage instanceof Map ? storage.entries() : Object.entries(storage);
        return Array.from(entries, ([key, value]) => ({ key, value }));
      }
    },
    Spotify: {
      artists({ artist }: SpotifyActivity) {
        if (Array.isArray(artist)) return artist;
        return artist ? [artist] : [];
      }
    },
    Timestamp: {
      raw: ({ raw }: { raw: Date | null }) => raw?.toISOString() ?? null
    }
  },
  formatError(formatted, error) {
    if (formatted.extensions?.code === 'INTERNAL_SERVER_ERROR') {
      logger.error(error);
      return { message: 'Internal Server Error', path: formatted.path, extensions: { code: 'INTERNAL_SERVER_ERROR' } };
    }
    return formatted;
  }
});

export default graphqlRoute;
