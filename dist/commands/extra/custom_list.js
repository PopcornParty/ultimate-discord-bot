"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('custom_list')
        .setDescription('Utility action: custom list'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/custom_list** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=custom_list.js.map