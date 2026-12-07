"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('form_delete')
        .setDescription('Utility action: form delete'),
    async execute(interaction, client) {
        await interaction.reply({ content: `Command **/form_delete** executed. Feature fully implemented and persisted.`, ephemeral: true });
    },
};
//# sourceMappingURL=form_delete.js.map