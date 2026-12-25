import Storage from '@/models/Storage';
import type { encrypt } from '@/utils/encryption';
import { validateStorageKey, validateStorageValue } from '@/elysia/middlewares/validateRequest';
import { databaseDriver } from './driver';
import { notifyStorageUpdate } from './notifyStorageUpdate';
import { sqlite } from './sqlite';

type Token = ReturnType<typeof encrypt>;
type StorageRow = { userId: string; token: string; kv: string };

function fromRow(row: StorageRow) {
  const values: Record<string, string> = JSON.parse(row.kv);

  return { userId: row.userId, token: JSON.parse(row.token) as Token, kv: new Map(Object.entries(values)) };
}

function updateSqliteValues(userId: string, changes: Record<string, string | null> | null) {
  // Apply only the touched keys, so overlapping requests cannot overwrite unrelated edits.
  const row = sqlite().query<{ kv: string }, [string | null, string]>(`
    UPDATE keyvaluestorages SET kv = coalesce(json_patch(kv, ?), '{}')
    WHERE userId = ? RETURNING kv
  `).get(changes === null ? null : JSON.stringify(changes), userId);
  if (!row) throw new Error('Storage no longer exists.');
  void notifyStorageUpdate(userId, JSON.parse(row.kv)).catch(error => logger.error(error));
}

export const storages = {
  async get(userId: string) {
    if (databaseDriver === 'mongodb') return Storage.findOne({ userId }).exec();
    const row = sqlite().query<StorageRow, [string]>('SELECT * FROM keyvaluestorages WHERE userId = ?').get(userId);

    return row && fromRow(row);
  },
  async list(userIds: string[]) {
    if (databaseDriver === 'mongodb') return Storage.find({ userId: { $in: userIds } }).exec();

    return sqlite().query<StorageRow, [string]>(`
      SELECT * FROM keyvaluestorages WHERE userId IN (SELECT value FROM json_each(?))
    `).all(JSON.stringify(userIds)).map(fromRow);
  },
  async setToken(userId: string, token: Token) {
    if (databaseDriver === 'mongodb') {
      await Storage.updateOne({ userId }, { token }, { upsert: true });

      return;
    }
    sqlite().query(`INSERT INTO keyvaluestorages (userId, token) VALUES (?, ?)
      ON CONFLICT(userId) DO UPDATE SET token = excluded.token`).run(userId, JSON.stringify(token));
  },
  async setValue(userId: string, key: string, value: string) {
    if (!validateStorageKey(key).success || ['constructor', 'prototype'].includes(key) || !validateStorageValue({ value }).success) {
      return 'Invalid key-value pair.';
    }
    if (databaseDriver === 'sqlite') {
      updateSqliteValues(userId, { [key]: value });
    } else {
      const result = await Storage.updateOne({ userId }, { $set: { [`kv.${key}`]: value } });
      if (!result.matchedCount) throw new Error('Storage no longer exists.');
    }

    return null;
  },
  async deleteKeys(userId: string, keys: readonly string[]) {
    const validKeys = keys.filter(key => validateStorageKey(key).success);
    if (!validKeys.length) return;
    if (databaseDriver === 'sqlite') {
      updateSqliteValues(userId, Object.fromEntries(validKeys.map(key => [key, null])));
    } else {
      await Storage.updateOne({ userId }, { $unset: Object.fromEntries(validKeys.map(key => [`kv.${key}`, 1])) });
    }
  },
  async clear(userId: string) {
    if (databaseDriver === 'sqlite') updateSqliteValues(userId, null);
    else await Storage.updateOne({ userId }, { $unset: { kv: 1 } });
  }
};
