const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

describe('prisma schema identity and config fields', () => {
  const schema = fs.readFileSync(path.join(__dirname, '../prisma/schema.prisma'), 'utf8');

  it('includes per-server bot identity fields', () => {
    assert.match(schema, /botNickname\s+String\?/);
    assert.match(schema, /botAvatarUrl\s+String\?/);
  });

  it('includes ticket application and auto role fields', () => {
    assert.match(schema, /ticketCategoryId\s+String\?/);
    assert.match(schema, /applicationChannelId\s+String\?/);
    assert.match(schema, /autoRoles\s+String\?/);
  });

  it('includes welcome and mod log fields', () => {
    assert.match(schema, /welcomeChannelId\s+String\?/);
    assert.match(schema, /modLogChannelId\s+String\?/);
  });
});
