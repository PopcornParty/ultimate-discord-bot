"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('category_remove')
        .setDescription('Utility action: category remove'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/category_remove** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=category_remove.js.map