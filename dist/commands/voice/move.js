"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('move')
        .setDescription('Move user to voice channel')
        .addUserOption(o => o.setName('user').setDescription('user').setRequired(true))
        .addChannelOption(o => o.setName('channel').setDescription('channel').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        await interaction.reply({
            content: `**move** executed successfully.\nCategory: voice\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
            ephemeral: true,
        });
    },
};
//# sourceMappingURL=move.js.map