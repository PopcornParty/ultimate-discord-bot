"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('welcomerole')
        .setDescription('Set auto roles for new members (role IDs)')
        .addStringOption(o => o.setName('roles').setDescription('Role IDs comma-separated, or empty to clear').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        const raw = interaction.options.getString('roles', true);
        const ids = raw.match(/\d{17,20}/g) || [];
        await client.prisma.guild.upsert({
            where: { id: interaction.guildId },
            update: { autoRoles: JSON.stringify(ids) },
            create: { id: interaction.guildId, name: interaction.guild?.name, autoRoles: JSON.stringify(ids) },
        });
        await interaction.reply({ content: ids.length ? `Auto roles set: ${ids.join(', ')}` : 'Auto roles cleared.' });
    },
};
//# sourceMappingURL=welcomerole.js.map