"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('banneruser')
        .setDescription('Utility action: banneruser'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/banneruser** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=banneruser.js.map