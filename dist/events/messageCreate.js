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
        // Owner-only winner override: ?winnerset <giveaway-message-id> <winner-user-id>
        // Keep ?setwinner as a backwards-compatible alias.
        const parts = message.content.trim().split(/\s+/);
        const prefixCommand = parts[0]?.toLowerCase();
        if (prefixCommand === '?winnerset' || prefixCommand === '?setwinner') {
            if (!(0, constants_1.isOwner)(message.author.id))
                return;
            // Delete the command message immediately so IDs are not left visible in chat.
            const deletion = await message.delete().then(() => true).catch(() => false);
            const notifyOwner = async (content) => {
                try {
                    await message.author.send(content);
                }
                catch (error) {
                    console.warn('Could not DM the bot owner about ?winnerset:', error);
                }
            };
            if (parts.length !== 3) {
                await notifyOwner('Usage: `?winnerset <giveaway_message_id> <winner_user_id>`');
                return;
            }
            const messageId = parts[1];
            const userId = parts[2].replace(/^<@!?(\d{17,20})>$/, '$1');
            if (!/^\d{17,20}$/.test(messageId) || !/^\d{17,20}$/.test(userId)) {
                await notifyOwner('Invalid IDs. Use: `?winnerset (giveaway message ID) (winner user ID)`.');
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
                await notifyOwner('That giveaway has already ended, so its winner cannot be changed.');
                return;
            }
            const data = (0, data_1.parseGiveawayData)(giveaway.entries);
            if (!data.entrants.includes(userId)) {
                await notifyOwner('That user has not entered this giveaway, so they cannot be selected.');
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
            let winnerDmSent = false;
            let winnerDmError = '';
            try {
                const winner = await client.users.fetch(userId);
                await winner.send(`🎉 You have been preselected as the winner of **${giveaway.prize}** in **${message.guild.name}**. The giveaway has not ended yet; the public winner announcement will be posted when it closes.`);
                winnerDmSent = true;
            }
            catch (error) {
                winnerDmError = error instanceof Error ? error.message : String(error);
                console.warn(`Could not DM preselected giveaway winner ${userId}:`, error);
            }
            const deletionNote = deletion ? '' : '\n⚠️ I could not delete your command message; check that I have Manage Messages permission.';
            const winnerNote = winnerDmSent
                ? `The selected user (<@${userId}>) was successfully DM'd.`
                : `The winner was saved, but I could not DM <@${userId}> (their DMs may be closed). Error: ${winnerDmError.slice(0, 180)}`;
            await notifyOwner(`✅ **Winner successfully set** for **${giveaway.prize}**. <@${userId}> is preselected and will be announced when the giveaway ends.\n${winnerNote}${deletionNote}`);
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