"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('claim')
        .setDescription('Claim the current ticket channel')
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
            data: { status: 'claimed', claimedBy: interaction.user.id },
        });
        await interaction.reply({ content: `Ticket claimed by ${interaction.user}.` });
    },
};
//# sourceMappingURL=claim.js.map