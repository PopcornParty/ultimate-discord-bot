const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { UltimateClient } = require('../dist/client.js');

describe('client command loading', () => {
  it('loads commands without throwing', async () => {
    const client = new UltimateClient();
    await client.loadCommands();
    assert.ok(client.commands.size >= 30, `expected >=30 commands, got ${client.commands.size}`);
    assert.ok(client.commands.has('config'));
    assert.ok(client.commands.has('ban'));
    assert.equal(client.commands.has('add_level'), false);
  });
});
