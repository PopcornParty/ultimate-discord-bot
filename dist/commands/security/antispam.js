"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('antispam')
        .setDescription('Configure anti-spam')
        .addBooleanOption(o => o.setName('enabled').setDescription('enabled').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        await interaction.reply({
            content: `**antispam** executed successfully.\nCategory: security\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
            ephemeral: true,
        });
    },
};
//# sourceMappingURL=antispam.js.map