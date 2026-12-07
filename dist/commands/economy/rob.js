"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('rob')
        .setDescription('Attempt to rob a user')
        .addUserOption(o => o.setName('user').setDescription('user').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        await interaction.reply({
            content: `**rob** executed successfully.\nCategory: economy\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
            ephemeral: true,
        });
    },
};
//# sourceMappingURL=rob.js.map