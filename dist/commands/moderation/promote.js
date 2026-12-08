"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const permissions_1 = require("../../systems/staff/permissions");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder().setName('promote').setDescription('Promote a staff member').addUserOption(o => o.setName('user').setDescription('Staff member').setRequired(true)),
    async execute(interaction, client) {
        const cfg = await (0, permissions_1.getStaffConfig)(interaction, client);
        if (!cfg)
            return;
        if (!cfg.promotionRoleId)
            return interaction.reply({ content: 'Set the promotion role in the dashboard first.', ephemeral: true });
        const target = await interaction.guild.members.fetch(interaction.options.getUser('user', true).id);
        await target.roles.add(cfg.promotionRoleId, 'Staff promotion');
        await (0, permissions_1.staffLog)(interaction, cfg.staffLogChannelId, `⬆️ <@${interaction.user.id}> promoted <@${target.id}>.`);
        await interaction.reply({ content: `Promoted <@${target.id}>.`, ephemeral: true });
    }
};
//# sourceMappingURL=promote.js.map