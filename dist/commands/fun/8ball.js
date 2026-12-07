"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('8ball')
        .setDescription('Ask the magic 8-ball a question')
        .addStringOption(opt => opt.setName('question').setDescription('Your question').setRequired(true)),
    async execute(interaction) {
        const answers = [
            'It is certain.', 'It is decidedly so.', 'Without a doubt.', 'Yes definitely.',
            'You may rely on it.', 'As I see it, yes.', 'Most likely.', 'Outlook good.',
            'Yes.', 'Signs point to yes.', 'Reply hazy, try again.', 'Ask again later.',
            'Better not tell you now.', 'Cannot predict now.', 'Concentrate and ask again.',
            "Don't count on it.", 'My reply is no.', 'My sources say no.', 'Outlook not so good.', 'Very doubtful.',
        ];
        const answer = answers[Math.floor(Math.random() * answers.length)];
        await interaction.reply({ content: `\u{1F3B1} **${answer}**` });
    },
};
//# sourceMappingURL=8ball.js.map