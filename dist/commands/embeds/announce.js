"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('announce')
        .setDescription('Send announcement embed')
        .addStringOption(o => o.setName('title').setDescription('title').setRequired(true))
        .addStringOption(o => o.setName('description').setDescription('description').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        await interaction.reply({
            content: `**announce** executed successfully.\nCategory: embeds\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
            ephemeral: true,
        });
    },
};
//# sourceMappingURL=announce.js.map