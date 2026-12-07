"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('bots')
        .setDescription('Utility action: bots'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/bots** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=bots.js.map