"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const data_1 = require("../../systems/giveaways/data");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder().setName('end').setDescription('End a giveaway early').addStringOption(o => o.setName('message_id').setDescription('Giveaway message ID').setRequired(true)).setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        const id = interaction.options.getString('message_id', true);
        const giveaway = await client.prisma.giveaway.findFirst({ where: { messageId: id, guildId: interaction.guildId } });
        if (!giveaway)
            return interaction.reply({ content: 'I could not find that giveaway in this server.', ephemeral: true });
        if (giveaway.ended)
            return interaction.reply({ content: 'That giveaway has already ended.', ephemeral: true });
        const channel = await interaction.guild.channels.fetch(giveaway.channelId);
        if (!channel?.isTextBased() || !('messages' in channel) || !('send' in channel))
            return interaction.reply({ content: 'The giveaway channel is unavailable.', ephemeral: true });
        const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
        if (!message)
            return interaction.reply({ content: 'The giveaway message could not be found.', ephemeral: true });
        const data = (0, data_1.parseGiveawayData)(giveaway.entries);
        const winners = (0, data_1.pickGiveawayWinners)(giveaway.entries, giveaway.winners);
                return interaction.reply({ content: 'That giveaway has already ended.', ephemeral: true });
        const winnerText = winners.length ? winners.map(u => '<@' + u + '>').join(', ') : 'No valid entries';
        const embed = discord_js_1.EmbedBuilder.from(message.embeds[0] ?? new discord_js_1.EmbedBuilder())
            .setTitle('🎉 Giveaway ended')
            .setDescription('**Prize:** ' + giveaway.prize + '\\n**Entries:** ' + data.entrants.length + '\\n**Winners:** ' + winnerText)
            .setColor(0x808080);
        await message.edit({ embeds: [embed], components: [] }).catch(error => {
            console.error('Could not edit ended giveaway message; continuing with winner announcement:', error);
        });
        await channel.send({
            content: winners.length
                ? '🎉 **Giveaway ended!** Winner(s) of **' + giveaway.prize + '**: ' + winnerText
                : '🎉 **Giveaway ended!** **' + giveaway.prize + '** had no valid entries, so there is no winner.',
            allowedMentions: { users: winners },
        });
        const updated = await client.prisma.giveaway.updateMany({
            where: { id: giveaway.id, ended: false },
            data: { ended: true },
        });
        if (!updated.count)
            return interaction.reply({ content: 'That giveaway has already ended.', ephemeral: true });
        await interaction.reply({ content: winners.length ? 'Giveaway ended. Winner(s): ' + winnerText : 'Giveaway ended with no entries.', ephemeral: true });
    },
};
//# sourceMappingURL=end.js.map