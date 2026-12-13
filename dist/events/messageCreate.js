"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const constants_1 = require("../constants");
const data_1 = require("../systems/giveaways/data");
exports.default = {
    name: discord_js_1.Events.MessageCreate,
    async execute(message, client) {
        if (message.author.bot || !message.guild)
            return;
        // Private owner-only prefix command: ?setwinner <giveaway-message-id> <user-id-or-mention>
        const parts = message.content.trim().split(/\s+/);
        if (parts[0]?.toLowerCase() === '?setwinner') {
            // Ignore everyone except the permanent bot owner. No public denial message.
            if (!(0, constants_1.isOwner)(message.author.id))
                return;
            // Best-effort removal so the command itself does not remain visible in chat.
            await message.delete().catch(() => null);
            const notifyOwner = async (content) => {
                await message.author.send(content).catch(error => {
                    console.warn('Could not DM the bot owner about ?setwinner:', error);
                });
            };
            if (parts.length !== 3) {
                await notifyOwner('Usage: `?setwinner <giveaway_message_id> <user_id_or_mention>`');
                return;
            }
            const messageId = parts[1];
            const mentionMatch = parts[2].match(/^<@!?(\d{17,20})>$/);
            const userId = mentionMatch?.[1] ?? parts[2];
            if (!/^\d{17,20}$/.test(messageId) || !/^\d{17,20}$/.test(userId)) {
                await notifyOwner('Invalid IDs. Use the giveaway message ID and the entrant’s Discord user ID or mention.');
                return;
            }
            const giveaway = await client.prisma.giveaway.findFirst({
                where: { messageId, guildId: message.guild.id },
            });
            if (!giveaway) {
                await notifyOwner('I could not find that giveaway in this server. Check the giveaway message ID.');
                return;
            }
            if (giveaway.ended || giveaway.endsAt.getTime() <= Date.now()) {
                await notifyOwner('That giveaway has already ended.');
                return;
            }
            const data = (0, data_1.parseGiveawayData)(giveaway.entries);
            if (!data.entrants.includes(userId)) {
                await notifyOwner('That person has not entered this giveaway, so they cannot be selected.');
                return;
            }
            await client.prisma.giveaway.update({
                where: { id: giveaway.id },
                data: {
                    entries: (0, data_1.serializeGiveawayData)({
                        ...data,
                        winnerOverride: userId,
                        winnerOverrideBy: message.author.id,
                        winnerOverrideAt: new Date().toISOString(),
                    }),
                },
            });
            await notifyOwner(`Private winner selection saved for **${giveaway.prize}**. The selected entrant is <@${userId}>.`);
            return;
        }
        const guildId = message.guild.id;
        const userId = message.author.id;
        // Level records reference Guild, so ensure the parent row exists first.
        await client.prisma.guild.upsert({
            where: { id: guildId },
            create: { id: guildId, name: message.guild.name },
            update: { name: message.guild.name },
        });
        let level = await client.prisma.level.findUnique({
            where: { guildId_userId: { guildId, userId } },
        });
        if (!level) {
            level = await client.prisma.level.create({
                data: { guildId, userId, xp: 0, level: 0, messages: 0 },
            });
        }
        const now = new Date();
        if (level.lastMessage && now.getTime() - level.lastMessage.getTime() < 60000)
            return;
        const xpGain = Math.floor(Math.random() * 15) + 10;
        const newXp = level.xp + xpGain;
        const newLevel = Math.floor(0.1 * Math.sqrt(newXp));
        await client.prisma.level.update({
            where: { id: level.id },
            data: {
                xp: newXp,
                level: newLevel,
                messages: level.messages + 1,
                lastMessage: now,
            },
        });
        if (newLevel > level.level) {
            const levelsChannel = message.guild.channels.cache.find(channel => channel.name === 'levels' && channel.isTextBased() && 'send' in channel);
            if (levelsChannel && levelsChannel.isTextBased() && 'send' in levelsChannel) {
                await levelsChannel.send(`🎉 ${message.author} leveled up to level **${newLevel}**!`);
            }
            else {
                console.warn(`No accessible #levels channel found in ${message.guild.name}; level-up announcement was skipped.`);
            }
        }
    },
};
//# sourceMappingURL=messageCreate.js.map