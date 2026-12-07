"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('poll')
        .setDescription('Create a poll')
        .addStringOption(option => option.setName('question').setDescription('Poll question').setRequired(true))
        .addStringOption(option => option.setName('option1').setDescription('Option 1').setRequired(true))
        .addStringOption(option => option.setName('option2').setDescription('Option 2').setRequired(true))
        .addStringOption(option => option.setName('option3').setDescription('Option 3').setRequired(false))
        .addStringOption(option => option.setName('option4').setDescription('Option 4').setRequired(false)),
    async execute(interaction) {
        const question = interaction.options.getString('question', true);
        const options = [
            interaction.options.getString('option1'),
            interaction.options.getString('option2'),
            interaction.options.getString('option3'),
            interaction.options.getString('option4'),
        ].filter(Boolean);
        const emojis = ['1\ufe0f\u20e3', '2\ufe0f\u20e3', '3\ufe0f\u20e3', '4\ufe0f\u20e3'];
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('\u{1F4CA} Poll')
            .setDescription(question + '\n\n' + options.map((opt, i) => `${emojis[i]} ${opt}`).join('\n'))
            .setColor(0xff0000)
            .setFooter({ text: `Poll by ${interaction.user.tag}` });
        const message = await interaction.reply({ embeds: [embed], fetchReply: true });
        for (let i = 0; i < options.length; i++) {
            await message.react(emojis[i]);
        }
    },
};
//# sourceMappingURL=poll.js.map