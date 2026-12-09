"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const permissions_1 = require("../../systems/staff/permissions");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder().setName('promote').setDescription('Promote a staff member using this server\'s configured hierarchy').addUserOption(o => o.setName('user').setDescription('Staff member').setRequired(true)),
    async execute(interaction, client) {
        const cfg = await (0, permissions_1.getStaffConfig)(interaction, client);
        if (!cfg)
            return;
        const target = await interaction.guild.members.fetch(interaction.options.getUser('user', true).id);
        let ranks = [];
        try {
            ranks = JSON.parse(cfg.staffHierarchy || '[]');
        }
        catch { }
        ranks = ranks.filter(r => r.roleId).sort((a, b) => a.position - b.position);
        if (ranks.length < 2)
            return interaction.reply({ content: 'Configure at least two staff ranks in the dashboard first.', ephemeral: true });
        const currentIndex = ranks.findIndex(r => target.roles.cache.has(r.roleId));
        if (currentIndex < 0)
            return interaction.reply({ content: 'That member does not have a configured staff rank.', ephemeral: true });
        const nextIndex = currentIndex + 1;
        if (nextIndex >= ranks.length)
            return interaction.reply({ content: 'That member is already at the highest configured rank.', ephemeral: true });
        const current = ranks[currentIndex], next = ranks[nextIndex];
        await target.roles.add(next.roleId, 'Staff hierarchy promotion');
        await target.roles.remove(current.roleId, 'Staff hierarchy promotion');
        await (0, permissions_1.staffLog)(interaction, cfg.staffLogChannelId, `⬆️ <@${interaction.user.id}> promoted <@${target.id}>: **${current.name}** → **${next.name}**.`);
        await interaction.reply({ content: `Promoted <@${target.id}>: **${current.name}** → **${next.name}**.`, ephemeral: true });
    }
};
//# sourceMappingURL=promote.js.map