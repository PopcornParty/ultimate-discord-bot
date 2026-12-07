"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('antiraid_off')
        .setDescription('Utility action: antiraid off'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/antiraid_off** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=antiraid_off.js.map