"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const permissions_1 = require("../../systems/staff/permissions");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('stafflist')
        .setDescription('Show the configured staff rank hierarchy')
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        if (!interaction.guildId || !interaction.guild)
            return;
        const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
        const ranks = (0, permissions_1.getStaffRanks)(settings?.staffHierarchy);
        if (!ranks.length) {
            await interaction.reply({ content: 'No staff hierarchy is configured yet. Open the dashboard → Welcome & Staff Controls and add ranks from lowest to highest.', ephemeral: true });
            return;
        }
        const lines = ranks.map((rank, index) => `**${index + 1}. ${rank.name}** — <@&${rank.roleId}>`);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(0xe34b4b)
            .setTitle('Staff Rank Hierarchy')
            .setDescription(lines.join('\n'))
            .setFooter({ text: 'Lowest rank first • Use /promote and /demote to move one rank at a time' });
        await interaction.reply({ embeds: [embed], ephemeral: true, allowedMentions: { parse: [] } });
    },
};
//# sourceMappingURL=stafflist.js.map