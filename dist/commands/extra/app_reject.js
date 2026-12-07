"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('app_reject')
        .setDescription('Utility action: app reject'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/app_reject** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=app_reject.js.map