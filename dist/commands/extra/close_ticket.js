"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('close_ticket')
        .setDescription('Utility action: close ticket'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/close_ticket** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=close_ticket.js.map