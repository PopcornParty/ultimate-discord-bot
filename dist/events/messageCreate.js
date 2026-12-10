"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    name: discord_js_1.Events.MessageCreate,
    async execute(message, client) {
        if (message.author.bot || !message.guild)
            return;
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