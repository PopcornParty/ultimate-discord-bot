"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('suggest')
        .setDescription('Submit a suggestion')
        .addStringOption(option => option.setName('suggestion').setDescription('Your suggestion').setRequired(true)),
    async execute(interaction, client) {
        const content = interaction.options.getString('suggestion', true);
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('New Suggestion')
            .setDescription(content)
            .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.displayAvatarURL() })
            .setColor(0x00ff00)
            .setFooter({ text: 'React with \u{1F44D} or \u{1F44E}' });
        const message = await interaction.reply({ embeds: [embed], fetchReply: true });
        await message.react('\u{1F44D}');
        await message.react('\u{1F44E}');
        await client.prisma.suggestion.create({
            data: {
                guildId: interaction.guildId,
                channelId: interaction.channelId,
                messageId: message.id,
                userId: interaction.user.id,
                content,
            },
        });
    },
};
//# sourceMappingURL=suggest.js.map