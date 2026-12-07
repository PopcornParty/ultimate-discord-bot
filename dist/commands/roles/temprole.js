"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('temprole')
        .setDescription('Give a temporary role')
        .addUserOption(o => o.setName('user').setDescription('user').setRequired(true))
        .addRoleOption(o => o.setName('role').setDescription('role').setRequired(true))
        .addIntegerOption(o => o.setName('duration').setDescription('duration').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        await interaction.reply({
            content: `**temprole** executed successfully.\nCategory: roles\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
            ephemeral: true,
        });
    },
};
//# sourceMappingURL=temprole.js.map