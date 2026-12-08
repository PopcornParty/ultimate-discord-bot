"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const permissions_1 = require("../../systems/staff/permissions");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder().setName('demote').setDescription('Demote a staff member').addUserOption(o => o.setName('user').setDescription('Staff member').setRequired(true)),
    async execute(interaction, client) {
        const cfg = await (0, permissions_1.getStaffConfig)(interaction, client);
        if (!cfg)
            return;
        if (!cfg.staffRoleId)
            return interaction.reply({ content: 'Set the staff role in the dashboard first.', ephemeral: true });
        const target = await interaction.guild.members.fetch(interaction.options.getUser('user', true).id);
        if (!target.roles.cache.has(cfg.staffRoleId))
            return interaction.reply({ content: 'That member does not have the configured staff role.', ephemeral: true });
        await target.roles.remove(cfg.staffRoleId, 'Staff demotion');
        await (0, permissions_1.staffLog)(interaction, cfg.staffLogChannelId, `⬇️ <@${interaction.user.id}> demoted <@${target.id}>.`);
        await interaction.reply({ content: `Demoted <@${target.id}>.`, ephemeral: true });
    }
};
//# sourceMappingURL=demote.js.map