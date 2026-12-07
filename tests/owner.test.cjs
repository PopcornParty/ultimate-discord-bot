const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { PERMANENT_OWNER_ID, isOwner } = require('../dist/constants.js');

describe('owner whitelist', () => {
  it('hard-codes the permanent owner id', () => {
    assert.equal(PERMANENT_OWNER_ID, '1438172505423478916');
  });

  it('grants owner to the permanent id', () => {
    assert.equal(isOwner('1438172505423478916'), true);
  });

  it('denies other users', () => {
    assert.equal(isOwner('0'), false);
    assert.equal(isOwner('123456789012345678'), false);
  });
});
