"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const permissions_1 = require("../../systems/staff/permissions");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder().setName('strike').setDescription('Issue a staff strike').addUserOption(o => o.setName('user').setDescription('Staff member').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(true).setMaxLength(500)),
    async execute(interaction, client) {
        const cfg = await (0, permissions_1.getStaffConfig)(interaction, client);
        if (!cfg)
            return;
        if (!cfg.staffRoleId)
            return interaction.reply({ content: 'Set the staff role in the dashboard first.', ephemeral: true });
        const target = await interaction.guild.members.fetch(interaction.options.getUser('user', true).id);
        if (!target.roles.cache.has(cfg.staffRoleId))
            return interaction.reply({ content: 'That member is not in the configured staff role.', ephemeral: true });
        const reason = interaction.options.getString('reason', true);
        await client.prisma.staffStrike.create({ data: { guildId: interaction.guildId, userId: target.id, moderatorId: interaction.user.id, reason } });
        const count = await client.prisma.staffStrike.count({ where: { guildId: interaction.guildId, userId: target.id, active: true } });
        let demoted = false;
        if (count >= 3) {
            await target.roles.remove(cfg.staffRoleId, 'Reached three active staff strikes');
            demoted = true;
            if (cfg.demotionRoleId)
                await target.roles.add(cfg.demotionRoleId, 'Automatic demotion after three staff strikes');
        }
        await (0, permissions_1.staffLog)(interaction, cfg.staffLogChannelId, `⚠️ <@${target.id}> received staff strike **${count}/3** from <@${interaction.user.id}>. Reason: ${reason}${demoted ? ' — **Automatically demoted (3 strikes).**' : ''}`);
        await interaction.reply({ content: `Strike recorded for <@${target.id}> (**${count}/3**).${demoted ? ' They have been automatically demoted.' : ''}`, ephemeral: true });
    }
};
//# sourceMappingURL=strike.js.map