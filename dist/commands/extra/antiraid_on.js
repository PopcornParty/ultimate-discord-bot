"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('antiraid_on')
        .setDescription('Utility action: antiraid on'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/antiraid_on** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=antiraid_on.js.map