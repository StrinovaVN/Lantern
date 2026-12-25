import User, { type UserType } from '@/models/User';
import Storage from '@/models/Storage';
import { databaseDriver } from './driver';
import { sqlite } from './sqlite';

type UserRow = { id: string; customProfileBanned: number; lastSeenAt: number | null };

function fromRow(row: UserRow): UserType {
  return {
    id: row.id,
    customProfileBanned: Boolean(row.customProfileBanned),
    lastSeenAt: row.lastSeenAt === null ? null : new Date(row.lastSeenAt)
  };
}

export const users = databaseDriver === 'sqlite' ? {
  async get(id: string) {
    const row = sqlite().query<UserRow, [string]>('SELECT * FROM users WHERE id = ?').get(id);

    return row && fromRow(row);
  },
  async list(ids?: string[]) {
    const db = sqlite();
    const rows = ids === undefined ? db.query<UserRow, []>('SELECT * FROM users').all()
      : db.query<UserRow, [string]>('SELECT * FROM users WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(ids));

    return rows.map(fromRow);
  },
  async count() {
    return sqlite().query<{ count: number }, []>('SELECT COUNT(*) AS count FROM users').get()!.count;
  },
  async withLastSeen() {
    return sqlite().query<UserRow, []>('SELECT * FROM users WHERE lastSeenAt IS NOT NULL').all().map(fromRow);
  },
  async setLastSeen(id: string, date: Date | null) {
    sqlite().query(`INSERT INTO users (id, lastSeenAt) VALUES (?, ?)
      ON CONFLICT(id) DO UPDATE SET lastSeenAt = excluded.lastSeenAt`).run(id, date?.getTime() ?? null);
  },
  async banCustomProfile(id: string) {
    sqlite().query(`INSERT INTO users (id, customProfileBanned) VALUES (?, 1)
      ON CONFLICT(id) DO UPDATE SET customProfileBanned = 1`).run(id);
  },
  async add(ids: string[]) {
    sqlite().query('INSERT OR IGNORE INTO users (id) SELECT value FROM json_each(?)').run(JSON.stringify(ids));
  },
  async remove(ids: string[]) {
    sqlite().query('DELETE FROM users WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(ids));
  }
} : {
  get: (id: string) => User.findOne({ id }).lean().exec(),
  list: (ids?: string[]) => User.find(ids === undefined ? {} : { id: { $in: ids } }).lean().exec(),
  count: () => User.countDocuments().exec(),
  withLastSeen: () => User.find({ lastSeenAt: { $ne: null } }).select('id lastSeenAt').lean().exec(),
  setLastSeen: (id: string, lastSeenAt: Date | null) => User.updateOne({ id }, { lastSeenAt }, { upsert: true }).exec(),
  banCustomProfile: (id: string) => User.updateOne({ id }, { customProfileBanned: true }, { upsert: true }).exec(),
  add: (ids: string[]) => User.insertMany(ids.map(id => ({ id }))),
  async remove(ids: string[]) {
    await Storage.deleteMany({ userId: { $in: ids } });
    await User.deleteMany({ id: { $in: ids } });
  }
};
