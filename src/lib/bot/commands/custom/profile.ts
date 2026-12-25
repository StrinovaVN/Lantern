import * as Discord from 'discord.js';
import { users } from '@/src/lib/database/users';
import { storages } from '@/src/lib/database/storage';
import type { CommandType } from '@/src/types';

export default {
  metadata: {
    global: true
  },
  json: new Discord.SlashCommandBuilder()
    .setName('custom')
    .setDescription('Custom your profile')
    .addSubcommand(subcommand => subcommand.setName('avatar').setDescription('Set your avatar URL.').addStringOption(option => option.setName('value').setDescription('The avatar URL.').setRequired(true)))
    .addSubcommand(subcommand => subcommand.setName('banner').setDescription('Set your banner URL.').addStringOption(option => option.setName('value').setDescription('The banner URL.').setRequired(true)))
    .addSubcommand(subcommand => subcommand.setName('displayname').setDescription('Set your display name.').addStringOption(option => option.setName('value').setDescription('The display name.').setMaxLength(12).setRequired(true))),
  data: {
    'custom avatar': {
      restrictions: {},
      execute: {
        command: async interaction => {
          await interaction.deferReply({ ephemeral: !!interaction.guild });

          const user = await users.get(interaction.user.id);
          if (user?.customProfileBanned) return interaction.error('You are not allowed to customize your profile.');

          const storage = await storages.get(interaction.user.id);
          if (!storage?.token) return interaction.error('Please create a token first with `/storage create token`.');

          const value = interaction.options.getString('value', true);

          const validationError = await storages.setValue(storage.userId, 'avatar', value);
          if (validationError) return interaction.error(validationError);

          return interaction.success(`Your avatar has been set to \`${value}\`.`);
        }
      }
    },
    'custom banner': {
      restrictions: {},
      execute: {
        command: async interaction => {
          await interaction.deferReply({ ephemeral: !!interaction.guild });

          const user = await users.get(interaction.user.id);
          if (user?.customProfileBanned) return interaction.error('You are not allowed to customize your profile.');

          const storage = await storages.get(interaction.user.id);
          if (!storage?.token) return interaction.error('Please create a token first with `/storage create token`.');

          const value = interaction.options.getString('value', true);

          const validationError = await storages.setValue(storage.userId, 'banner', value);
          if (validationError) return interaction.error(validationError);

          return interaction.success(`Your banner has been set to \`${value}\`.`);
        }
      }
    },
    'custom displayname': {
      restrictions: {},
      execute: {
        command: async interaction => {
          await interaction.deferReply({ ephemeral: !!interaction.guild });

          const user = await users.get(interaction.user.id);
          if (user?.customProfileBanned) return interaction.error('You are not allowed to customize your profile.');

          const storage = await storages.get(interaction.user.id);
          if (!storage?.token) return interaction.error('Please create a token first with `/storage create token`.');

          const value = interaction.options.getString('value', true);

          if (value.length > 12) return interaction.error('Display name must not exceed 12 characters.');

          const validationError = await storages.setValue(storage.userId, 'displayname', value);
          if (validationError) return interaction.error(validationError);

          return interaction.success(`Your display name has been set to \`${value}\`.`);
        }
      }
    }
  }
} satisfies CommandType;
