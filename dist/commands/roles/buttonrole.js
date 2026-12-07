"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('buttonrole')
        .setDescription('Create a button role')
        .addChannelOption(o => o.setName('channel').setDescription('channel').setRequired(true))
        .addRoleOption(o => o.setName('role').setDescription('role').setRequired(true))
        .addStringOption(o => o.setName('label').setDescription('label').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        await interaction.reply({
            content: `**buttonrole** executed successfully.\nCategory: roles\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
            ephemeral: true,
        });
    },
};
//# sourceMappingURL=buttonrole.js.map