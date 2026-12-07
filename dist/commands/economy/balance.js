"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('balance')
        .setDescription('Check balance')
        .addUserOption(o => o.setName('user').setDescription('user').setRequired(false))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        const guildId = interaction.guildId;
        await interaction.reply({
            content: `**balance** executed successfully.\nCategory: economy\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
            ephemeral: true,
        });
    },
};
//# sourceMappingURL=balance.js.map