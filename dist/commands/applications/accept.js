"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('accept')
        .setDescription('Accept an application by ID')
        .addStringOption(o => o.setName('id').setDescription('Application ID').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        const id = interaction.options.getString('id', true);
        const app = await client.prisma.application.findFirst({ where: { id, guildId: interaction.guildId } });
        if (!app) {
            await interaction.reply({ content: 'Application not found.', ephemeral: true });
            return;
        }
        await client.prisma.application.update({ where: { id }, data: { status: 'accepted' } });
        await interaction.reply({ content: `Application \`${id}\` accepted.` });
    },
};
//# sourceMappingURL=accept.js.map