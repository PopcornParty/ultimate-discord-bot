"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const config_1 = require("../../systems/dashboard/config");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('addstaff')
        .setDescription('Set the server-wide Staff role used by Lighting Bot')
        .addRoleOption(o => o.setName('role').setDescription('The server Staff role').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        if (!interaction.guildId || !interaction.guild)
            return;
        const role = interaction.options.getRole('role', true);
        if (role.id === interaction.guild.roles.everyone.id || role.managed) {
            await interaction.reply({ content: 'Choose a normal server role, not @everyone or an integration-managed role.', ephemeral: true });
            return;
        }
        const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
        cfg.staffRoleId = role.id;
        await (0, config_1.saveDashboardConfig)(client, interaction.guildId, cfg);
        await client.prisma.guildSettings.upsert({
            where: { guildId: interaction.guildId },
            update: { staffRoleId: role.id },
            create: { guildId: interaction.guildId, staffRoleId: role.id },
        });
        await interaction.reply({ content: `Lighting Bot Staff role set to <@&${role.id}>. It is now used by ticket access and staff activity tools.`, ephemeral: true, allowedMentions: { parse: [] } });
    },
};
//# sourceMappingURL=addstaff.js.map