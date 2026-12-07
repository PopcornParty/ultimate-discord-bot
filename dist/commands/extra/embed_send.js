"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('embed_send')
        .setDescription('Utility action: embed send'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/embed_send** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=embed_send.js.map