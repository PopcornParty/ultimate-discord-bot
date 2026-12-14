"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const identity_1 = require("../utils/identity");
const data_1 = require("../systems/giveaways/data");
exports.default = {
    name: discord_js_1.Events.ClientReady,
    once: true,
    async execute(client) {
        console.log(`Logged in as ${client.user?.tag}!`);
        console.log(`Serving ${client.guilds.cache.size} guilds`);
        const runStaffChecks = async () => {
            for (const guild of client.guilds.cache.values()) {
                try {
                    const cfg = await client.prisma.guildSettings.findUnique({ where: { guildId: guild.id } });
                    if (!cfg?.staffChecksEnabled || !cfg.staffRoleId || !cfg.staffCheckChannelId)
                        continue;
                    const channel = await guild.channels.fetch(cfg.staffCheckChannelId);
                    if (!channel?.isTextBased() || !('send' in channel))
                        continue;
                    const pending = await client.prisma.staffCheck.findFirst({
                        where: { guildId: guild.id, resolved: false }, orderBy: { createdAt: 'desc' },
                    });
                    if (pending && pending.dueAt.getTime() <= Date.now()) {
                        const acked = JSON.parse(pending.completed || '[]');
                        const members = await guild.members.fetch();
                        for (const member of members.values()) {
                            if (member.user.bot || !member.roles.cache.has(cfg.staffRoleId) || acked.includes(member.id))
                                continue;
                            await client.prisma.staffStrike.create({
                                data: { guildId: guild.id, userId: member.id, moderatorId: client.user.id, reason: 'Missed the staff activity check' },
                            });
                            const count = await client.prisma.staffStrike.count({
                                where: { guildId: guild.id, userId: member.id, active: true },
                            });
                            if (count >= 3) {
                                await member.roles.remove(cfg.staffRoleId, 'Three staff strikes');
                                if (cfg.demotionRoleId)
                                    await member.roles.add(cfg.demotionRoleId, 'Three staff strikes').catch(() => null);
                            }
                            if (cfg.staffLogChannelId) {
                                const log = await guild.channels.fetch(cfg.staffLogChannelId);
                                if (log?.isTextBased() && 'send' in log)
                                    await log.send({
                                        content: `⚠️ <@${member.id}> missed a staff check and received strike **${count}/3**.${count >= 3 ? ' Automatically demoted.' : ''}`,
                                    });
                            }
                        }
                        await client.prisma.staffCheck.update({ where: { id: pending.id }, data: { resolved: true } });
                    }
                    const last = await client.prisma.staffCheck.findFirst({
                        where: { guildId: guild.id }, orderBy: { createdAt: 'desc' },
                    });
                    const intervalMs = Math.max(1, cfg.staffCheckIntervalHours) * 60 * 60 * 1000;
                    if (!last || Date.now() - last.createdAt.getTime() >= intervalMs) {
                        const responseMinutes = Math.max(5, cfg.staffCheckResponseMinutes);
                        const dueAt = new Date(Date.now() + responseMinutes * 60 * 1000);
                        const check = await client.prisma.staffCheck.create({
                            data: { guildId: guild.id, channelId: channel.id, dueAt },
                        });
                        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId('staff_ack_' + check.id).setLabel('I am active').setStyle(discord_js_1.ButtonStyle.Success));
                        const msg = await channel.send({
                            content: `<@&${cfg.staffRoleId}> 📋 **Staff activity check**\nPlease acknowledge within ${responseMinutes} minutes. Missing the check may result in a strike.`,
                            allowedMentions: { roles: [cfg.staffRoleId] },
                            components: [row],
                        });
                        await client.prisma.staffCheck.update({ where: { id: check.id }, data: { messageId: msg.id } });
                    }
                }
                catch (error) {
                    console.error('Staff activity check failed for ' + guild.id, error);
                }
            }
        };
        const processGiveaways = async () => {
            const due = await client.prisma.giveaway.findMany({
                where: { ended: false, endsAt: { lte: new Date() } },
            });
            for (const giveaway of due) {
                try {
                    const { entrants } = (0, data_1.parseGiveawayData)(giveaway.entries);
                    const winners = (0, data_1.pickGiveawayWinners)(giveaway.entries, giveaway.winners);
                    const channel = await client.channels.fetch(giveaway.channelId);
                    if (!channel?.isTextBased() || !('send' in channel)) {
                        throw new Error(`Giveaway channel ${giveaway.channelId} is unavailable or cannot send messages; will retry.`);
                    }
                    if ('messages' in channel) {
                        const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
                        if (message) {
                            const embed = discord_js_1.EmbedBuilder.from(message.embeds[0] ?? new discord_js_1.EmbedBuilder())
                                .setTitle('🎉 Giveaway ended')
                                .setDescription(`**Prize:** ${giveaway.prize}\n**Entries:** ${entrants.length}\n**Winners:** ${winners.length ? winners.map(u => '<@' + u + '>').join(', ') : 'No valid entries'}`)
                                .setColor(0x808080);
                            await message.edit({ embeds: [embed], components: [] }).catch(error => {
                                console.error(`Could not edit ended giveaway message ${giveaway.messageId}; continuing with public announcement:`, error);
                            });
                        }
                    }
                    await channel.send({
                        content: winners.length
                            ? `🎉 **Giveaway ended!** Winner(s) of **${giveaway.prize}**: ${winners.map(u => '<@' + u + '>').join(', ')}`
                            : `🎉 **Giveaway ended!** **${giveaway.prize}** had no valid entries, so there is no winner.`,
                        allowedMentions: { users: winners },
                    });
                    // Only mark ended after the public announcement succeeds. Failed sends are retried next cycle.
                    const updated = await client.prisma.giveaway.updateMany({
                        where: { id: giveaway.id, ended: false }, data: { ended: true },
                    });
                    if (!updated.count)
                        continue;
                }
                catch (error) {
                    console.error(`Failed to finish giveaway ${giveaway.id}:`, error);
                }
            }
        };
        for (const guild of client.guilds.cache.values()) {
            await client.prisma.guild.upsert({
                where: { id: guild.id }, create: { id: guild.id, name: guild.name }, update: { name: guild.name },
            });
            try {
                await (0, identity_1.applyGuildIdentity)(client, guild.id, guild.members.me);
            }
            catch (error) {
                console.error(`Failed to restore bot identity in ${guild.name}:`, error);
            }
        }
        await runStaffChecks();
        await processGiveaways();
        setInterval(() => void runStaffChecks(), 60_000);
        setInterval(() => void processGiveaways(), 30_000);
    },
};
//# sourceMappingURL=ready.js.map