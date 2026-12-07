import { client } from './client';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  try {
    await client.loadCommands();
    await client.loadEvents();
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
