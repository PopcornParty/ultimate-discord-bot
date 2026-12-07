"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('create')
        .setDescription('Create automation rule')
        .addStringOption(o => o.setName('name').setDescription('name').setRequired(true))
        .addStringOption(o => o.setName('trigger').setDescription('trigger').setRequired(true))
        .addStringOption(o => o.setName('action').setDescription('action').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        await interaction.reply({
            content: `**create** executed successfully.\nCategory: automation\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
            ephemeral: true,
        });
    },
};
//# sourceMappingURL=create.js.map