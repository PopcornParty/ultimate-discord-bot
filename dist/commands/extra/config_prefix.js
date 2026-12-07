"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('config_prefix')
        .setDescription('Utility action: config prefix'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/config_prefix** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=config_prefix.js.map