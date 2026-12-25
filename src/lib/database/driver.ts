export const databaseDriver = process.env.DATABASE_DRIVER ?? 'mongodb';

if (databaseDriver !== 'mongodb' && databaseDriver !== 'sqlite') {
  throw new Error('DATABASE_DRIVER must be mongodb or sqlite.');
}
