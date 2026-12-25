import mongoose from 'mongoose';
import { notifyStorageUpdate } from '../database/notifyStorageUpdate';

const Schema = mongoose.Schema;

const Storage = new Schema({
  userId: {
    type: String,
    required: true
  },
  token: {
    iv: {
      type: String,
      required: true
    },
    encryptedText: {
      type: String,
      required: true
    },
    tag: {
      type: String,
      required: true
    }
  },
  kv: {
    type: Map,
    of: String,
    validate: {
      validator(v: Map<string, string>) {
        // Ensure that each key is alphanumeric and doesn't exceed 255 characters
        for (const key of v.keys()) {
          if (!/^[a-zA-Z0-9]+$/.test(key) || key.length > 255) {
            return false;
          }
        }

        // Ensure that each value doesn't exceed 30,000 characters
        for (const value of v.values()) {
          if (value.length > 30000) {
            return false;
          }
        }

        return true;
      },
      message: () => 'Invalid key-value pair.'
    }
  }
}, {
  timestamps: true,
  versionKey: false
});

export type StorageType = mongoose.InferSchemaType<typeof Storage>;

const Model = mongoose.model('KeyValueStorages', Storage);

export function watchStorage() {
  Model.watch().on('change', async change => {
    if (!('documentKey' in change)) return;
    if (change.operationType === 'update' && change.updateDescription.updatedFields?.token) return;
    const storage = await Model.findById(change.documentKey._id).lean();
    if (storage) await notifyStorageUpdate(storage.userId, storage.kv || {});
  });
}

export default Model;
