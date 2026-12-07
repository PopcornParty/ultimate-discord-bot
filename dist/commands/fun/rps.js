"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('rps')
        .setDescription('Rock paper scissors')
        .addStringOption(o => o.setName('choice').setDescription('Your choice').setRequired(true).addChoices({ name: 'Rock', value: 'rock' }, { name: 'Paper', value: 'paper' }, { name: 'Scissors', value: 'scissors' })),
    async execute(interaction) {
        const choice = interaction.options.getString('choice', true);
        const bot = ['rock', 'paper', 'scissors'][Math.floor(Math.random() * 3)];
        const win = (choice === 'rock' && bot === 'scissors') || (choice === 'paper' && bot === 'rock') || (choice === 'scissors' && bot === 'paper');
        const draw = choice === bot;
        const result = draw ? 'Draw!' : win ? 'You win!' : 'You lose!';
        await interaction.reply({ content: `You: **${choice}** | Bot: **${bot}** — ${result}` });
    },
};
//# sourceMappingURL=rps.js.map