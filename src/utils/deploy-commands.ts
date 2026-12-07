import { client } from '../client';
import * as dotenv from 'dotenv';

dotenv.config();

async function deploy() {
  await client.loadCommands();
  await client.deployCommands();
  process.exit(0);
}

deploy().catch(console.error);
