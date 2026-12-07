const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

describe('command categories on disk', () => {
  const commandsRoot = path.join(__dirname, '../src/commands');
  const allowed = new Set([
    'general', 'moderation', 'tickets', 'applications', 'roles',
    'leveling', 'giveaways', 'suggestions', 'polls', 'info',
    'config', 'welcome', 'logging', 'fun', 'utility'
  ]);

  it('has no stub-only categories left', () => {
    const banned = ['extra', 'automation', 'custom', 'economy', 'embeds', 'security', 'staff', 'stats', 'voice'];
    for (const name of banned) {
      assert.equal(fs.existsSync(path.join(commandsRoot, name)), false, `${name} should be removed`);
    }
  });

  it('every remaining category is in the loader allowlist', () => {
    const dirs = fs.readdirSync(commandsRoot).filter(d =>
      fs.statSync(path.join(commandsRoot, d)).isDirectory()
    );
    for (const d of dirs) {
      assert.ok(allowed.has(d), `${d} is not in the allowlist`);
    }
  });

  it('loaded category files do not claim fake success', () => {
    for (const cat of allowed) {
      const dir = path.join(commandsRoot, cat);
      if (!fs.existsSync(dir)) continue;
      for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.ts'))) {
        const text = fs.readFileSync(path.join(dir, file), 'utf8');
        assert.equal(
          text.includes('Feature fully implemented and persisted'),
          false,
          `${cat}/${file} is a fake placeholder`
        );
        assert.equal(
          /executed successfully\.\nCategory:/.test(text) || text.includes('This action has been logged and persisted where applicable'),
          false,
          `${cat}/${file} looks like a stub`
        );
      }
    }
  });
});
