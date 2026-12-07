"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('close')
        .setDescription('Close the current ticket')
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageChannels),
    async execute(interaction, client) {
        const ticket = await client.prisma.ticket.findFirst({
            where: { channelId: interaction.channelId, status: { in: ['open', 'claimed'] } },
        });
        if (!ticket) {
            await interaction.reply({ content: 'This is not an open ticket channel.', ephemeral: true });
            return;
        }
        await client.prisma.ticket.update({
            where: { id: ticket.id },
            data: { status: 'closed', closedAt: new Date() },
        });
        await interaction.reply({ content: 'Ticket closed. Channel will be deleted in 5 seconds.' });
        setTimeout(() => {
            interaction.channel?.delete().catch(() => { });
        }, 5000);
    },
};
//# sourceMappingURL=close.js.map