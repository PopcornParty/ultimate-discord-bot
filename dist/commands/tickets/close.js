"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const constants_1 = require("../../constants");
const config_1 = require("../../systems/dashboard/config");
function memberHasRole(interaction, roleId) {
    if (!roleId || !interaction.member || !('roles' in interaction.member))
        return false;
    const roles = interaction.member.roles;
    return Array.isArray(roles) ? roles.includes(roleId) : roles.cache.has(roleId);
}
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('close')
        .setDescription('Close the current ticket without deleting it'),
    async execute(interaction, client) {
        if (!interaction.guildId || !interaction.guild)
            return;
        const ticket = await client.prisma.ticket.findFirst({
            where: { guildId: interaction.guildId, channelId: interaction.channelId, status: { in: ['open', 'claimed'] } },
        });
        if (!ticket) {
            await interaction.reply({ content: 'This is not an open ticket channel.', ephemeral: true });
            return;
        }
        const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
        const staff = (0, constants_1.isOwner)(interaction.user.id)
            || memberHasRole(interaction, ticket.staffRoleId)
            || memberHasRole(interaction, cfg.staffRoleId)
            || memberHasRole(interaction, cfg.spawnerRoleId)
            || memberHasRole(interaction, cfg.ticketManagerRoleId)
            || (cfg.ticketCategories || []).some(category => category.id === ticket.type && memberHasRole(interaction, category.staffRoleId));
        if (!staff && ticket.userId !== interaction.user.id) {
            await interaction.reply({ content: 'Only the ticket creator or configured ticket staff can close this ticket.', ephemeral: true });
            return;
        }
        await client.prisma.ticket.update({
            where: { id: ticket.id },
            data: { status: 'closed', closedAt: new Date(), closedBy: interaction.user.id, claimedBy: null },
        });
        if (interaction.channel && 'permissionOverwrites' in interaction.channel) {
            await interaction.channel.permissionOverwrites.edit(ticket.userId, { SendMessages: false }).catch(() => { });
        }
        const controls = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`ticket_reopen_${ticket.id}`).setLabel('Reopen').setStyle(discord_js_1.ButtonStyle.Success), new discord_js_1.ButtonBuilder().setCustomId(`ticket_delete_${ticket.id}`).setLabel('Delete').setStyle(discord_js_1.ButtonStyle.Danger));
        await interaction.reply({ content: `Ticket closed by ${interaction.user}. It has not been deleted.`, components: [controls] });
        if (cfg.ticketLogChannelId) {
            const log = await interaction.guild.channels.fetch(cfg.ticketLogChannelId).catch(() => null);
            if (log?.isTextBased() && 'send' in log) {
                await log.send({ content: `🔒 Ticket <#${ticket.channelId}> closed by <@${interaction.user.id}>.`, allowedMentions: { parse: [] } }).catch(() => { });
            }
        }
    },
};
//# sourceMappingURL=close.js.map