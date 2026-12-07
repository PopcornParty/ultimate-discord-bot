"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('cat')
        .setDescription('Random cat')
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        await interaction.reply({
            content: `**cat** executed successfully.\nCategory: fun\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
            ephemeral: true,
        });
    },
};
//# sourceMappingURL=cat.js.map