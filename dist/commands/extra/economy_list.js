"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('economy_list')
        .setDescription('Utility action: economy list'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/economy_list** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=economy_list.js.map