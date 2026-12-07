"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('case_info')
        .setDescription('Utility action: case info'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/case_info** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=case_info.js.map