import { client } from './client';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  if (!process.env.DISCORD_TOKEN) {
    console.error('Missing DISCORD_TOKEN in environment. Copy .env.example to .env and fill in your values.');
    process.exit(1);
  }
  if (!process.env.CLIENT_ID) {
    console.error('Missing CLIENT_ID in environment.');
    process.exit(1);
  }
  try {
    await client.loadCommands();
    await client.loadEvents();
    console.log(`Loaded ${client.commands.size} commands.`);

    // Publish slash commands automatically so hosts without an interactive shell
    // can deploy them whenever the bot starts.
    await client.deployCommands();

    await client.login(process.env.DISCORD_TOKEN);
    console.log('Bot is ready!');
  } catch (error) {
    console.error('Failed to start bot:', error);
    process.exit(1);
  }
}

main();

process.on('unhandledRejection', (error) => {
  console.error('Unhandled promise rejection:', error);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
});
