const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');

describe('database guild identity isolation', () => {
  const prisma = new PrismaClient();
  const g1 = 'test-guild-1';
  const g2 = 'test-guild-2';

  before(async () => {
    await prisma.guild.deleteMany({ where: { id: { in: [g1, g2] } } }).catch(() => {});
  });

  after(async () => {
    await prisma.guild.deleteMany({ where: { id: { in: [g1, g2] } } }).catch(() => {});
    await prisma.$disconnect();
  });

  it('stores independent nicknames per guild', async () => {
    await prisma.guild.create({ data: { id: g1, name: 'One', botNickname: 'AlphaBot' } });
    await prisma.guild.create({ data: { id: g2, name: 'Two', botNickname: 'BetaBot' } });

    const a = await prisma.guild.findUnique({ where: { id: g1 } });
    const b = await prisma.guild.findUnique({ where: { id: g2 } });
    assert.equal(a.botNickname, 'AlphaBot');
    assert.equal(b.botNickname, 'BetaBot');
  });

  it('reset on one guild does not clear the other', async () => {
    await prisma.guild.update({ where: { id: g1 }, data: { botNickname: null } });
    const a = await prisma.guild.findUnique({ where: { id: g1 } });
    const b = await prisma.guild.findUnique({ where: { id: g2 } });
    assert.equal(a.botNickname, null);
    assert.equal(b.botNickname, 'BetaBot');
  });

  it('upserts ticket and auto role settings', async () => {
    await prisma.guild.upsert({
      where: { id: g1 },
      update: { ticketCategoryId: 'cat123', autoRoles: JSON.stringify(['role1', 'role2']) },
      create: { id: g1, name: 'One', ticketCategoryId: 'cat123', autoRoles: '["role1","role2"]' },
    });
    const g = await prisma.guild.findUnique({ where: { id: g1 } });
    assert.equal(g.ticketCategoryId, 'cat123');
    assert.deepEqual(JSON.parse(g.autoRoles), ['role1', 'role2']);
  });
});
