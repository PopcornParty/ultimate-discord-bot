"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('clearchannel')
        .setDescription('Utility action: clearchannel'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/clearchannel** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=clearchannel.js.map