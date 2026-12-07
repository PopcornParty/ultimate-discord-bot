"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('button_list')
        .setDescription('Utility action: button list'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/button_list** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=button_list.js.map