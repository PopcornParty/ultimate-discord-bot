"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('giveaway')
        .setDescription('Start a giveaway')
        .addStringOption(option => option.setName('prize').setDescription('Prize').setRequired(true))
        .addIntegerOption(option => option.setName('winners').setDescription('Number of winners').setRequired(true))
        .addIntegerOption(option => option.setName('duration').setDescription('Duration in minutes (1–10080)').setRequired(true).setMinValue(1).setMaxValue(10080))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        const prize = interaction.options.getString('prize', true);
        const winners = interaction.options.getInteger('winners', true);
        const duration = interaction.options.getInteger('duration', true);
        if (winners < 1 || winners > 20)
            return interaction.reply({ content: 'Choose between 1 and 20 winners.', ephemeral: true });
        const endsAt = new Date(Date.now() + duration * 60 * 1000);
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('\u{1F389} GIVEAWAY \u{1F389}')
            .setDescription(`**Prize:** ${prize}
**Winners:** ${winners}
**Ends:** <t:${Math.floor(endsAt.getTime() / 1000)}:R>

Click the button to enter!`)
            .setColor(0xff0000)
            .setFooter({ text: `Hosted by ${interaction.user.tag}` });
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId('giveaway_enter').setLabel('Enter Giveaway').setStyle(discord_js_1.ButtonStyle.Success));
        const message = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });
        await client.prisma.giveaway.create({
            data: {
                guildId: interaction.guildId,
                channelId: interaction.channelId,
                messageId: message.id,
                prize,
                winners,
                endsAt,
                createdBy: interaction.user.id,
                entries: '[]',
            },
        });
    },
};
//# sourceMappingURL=giveaway.js.map