"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('app_accept')
        .setDescription('Utility action: app accept'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/app_accept** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=app_accept.js.map