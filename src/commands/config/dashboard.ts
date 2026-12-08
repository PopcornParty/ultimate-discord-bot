import { SlashCommandBuilder } from 'discord.js';
import configCommand from './config';

export default {
  data: new SlashCommandBuilder()
    .setName('dashboard')
    .setDescription('Open the interactive settings dashboard for this server'),
  execute: configCommand.execute,
};
