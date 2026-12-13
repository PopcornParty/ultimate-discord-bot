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
        .setName('claim')
        .setDescription('Claim the current ticket channel'),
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
        const allowed = (0, constants_1.isOwner)(interaction.user.id)
            || memberHasRole(interaction, ticket.staffRoleId)
            || memberHasRole(interaction, cfg.staffRoleId)
            || memberHasRole(interaction, cfg.spawnerRoleId)
            || memberHasRole(interaction, cfg.ticketManagerRoleId)
            || (cfg.ticketCategories || []).some(category => category.id === ticket.type && memberHasRole(interaction, category.staffRoleId));
        if (!allowed) {
            await interaction.reply({ content: 'Only configured ticket staff can claim tickets.', ephemeral: true });
            return;
        }
        if (ticket.status === 'closed') {
            await interaction.reply({ content: 'Reopen this ticket before claiming it.', ephemeral: true });
            return;
        }
        if (ticket.claimedBy) {
            await interaction.reply({ content: ticket.claimedBy === interaction.user.id ? 'You have already claimed this ticket.' : `This ticket is already claimed by <@${ticket.claimedBy}>.`, ephemeral: true });
            return;
        }
        await client.prisma.ticket.update({
            where: { id: ticket.id },
            data: { status: 'claimed', claimedBy: interaction.user.id },
        });
        await interaction.reply({ content: `Ticket claimed by ${interaction.user}.` });
    },
};
//# sourceMappingURL=claim.js.map