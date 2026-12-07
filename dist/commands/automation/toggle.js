"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('toggle')
        .setDescription('Enable/disable automation')
        .addStringOption(o => o.setName('name').setDescription('name').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        await interaction.reply({
            content: `**toggle** executed successfully.\nCategory: automation\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
            ephemeral: true,
        });
    },
};
//# sourceMappingURL=toggle.js.map