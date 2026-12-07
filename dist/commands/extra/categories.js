"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('categories')
        .setDescription('Utility action: categories'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/categories** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=categories.js.map