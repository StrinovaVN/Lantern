import * as Discord from 'discord.js';
import type { CommandType } from '@/src/types';
import { users } from '@/src/lib/database/users';
import { storages } from '@/src/lib/database/storage';

const PROFILE_KEYS = ['avatar', 'banner', 'displayname'] as const;

export default {
  metadata: {
    global: false
  },
  json: new Discord.SlashCommandBuilder()
    .setName('banned')
    .setDescription('Ban a user from custom profile.')
    .addUserOption(option => option.setName('user').setDescription('The user to ban from custom profile.').setRequired(true)),
  data: {
    'banned': {
      restrictions: {
        baseGuildOnly: true,
        permissions: {
          allow: [Discord.PermissionFlagsBits.Administrator]
        }
      },
      execute: {
        command: async interaction => {
          await interaction.deferReply({ ephemeral: true });

          const user = interaction.options.getUser('user', true);

          const storage = await storages.get(user.id);
          if (storage?.kv) {
            await storages.deleteKeys(user.id, PROFILE_KEYS);
          }

          await users.banCustomProfile(user.id);

          return interaction.success(`\`${user.tag}\` can no longer customize their profile, and their custom values were reset.`);
        }
      }
    }
  }
} satisfies CommandType;
