"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('dice')
        .setDescription('Roll dice')
        .addIntegerOption(o => o.setName('sides').setDescription('Number of sides').setMinValue(2).setMaxValue(1000))
        .addIntegerOption(o => o.setName('count').setDescription('Number of dice').setMinValue(1).setMaxValue(10)),
    async execute(interaction) {
        const sides = interaction.options.getInteger('sides') || 6;
        const count = interaction.options.getInteger('count') || 1;
        const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));
        await interaction.reply({ content: `Rolled ${count}d${sides}: **${rolls.join(', ')}** (total ${rolls.reduce((a, b) => a + b, 0)})` });
    },
};
//# sourceMappingURL=dice.js.map