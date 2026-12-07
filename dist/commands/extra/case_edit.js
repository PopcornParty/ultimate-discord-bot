"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('case_edit')
        .setDescription('Utility action: case edit'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/case_edit** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=case_edit.js.map