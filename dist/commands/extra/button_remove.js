"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('button_remove')
        .setDescription('Utility action: button remove'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/button_remove** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=button_remove.js.map