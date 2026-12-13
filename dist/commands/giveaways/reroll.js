"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const data_1 = require("../../systems/giveaways/data");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder().setName('reroll').setDescription('Choose a new giveaway winner').addStringOption(o => o.setName('message_id').setDescription('Giveaway message ID').setRequired(true)).setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        const id = interaction.options.getString('message_id', true);
        const giveaway = await client.prisma.giveaway.findFirst({ where: { messageId: id, guildId: interaction.guildId } });
        if (!giveaway || !giveaway.ended)
            return interaction.reply({ content: 'That ended giveaway could not be found.', ephemeral: true });
        const { entrants } = (0, data_1.parseGiveawayData)(giveaway.entries);
        if (!entrants.length)
            return interaction.reply({ content: 'There are no entries to reroll.', ephemeral: true });
        const winners = [...entrants].sort(() => Math.random() - 0.5).slice(0, Math.min(giveaway.winners, entrants.length));
        const channel = await interaction.guild.channels.fetch(giveaway.channelId);
        if (channel?.isTextBased())
            await channel.send({ content: '🔁 **Giveaway reroll — ' + giveaway.prize + '**\nNew winner(s): ' + winners.map(u => '<@' + u + '>').join(', '), allowedMentions: { users: winners } });
        await interaction.reply({ content: 'Rerolled successfully: ' + winners.map(u => '<@' + u + '>').join(', '), ephemeral: true });
    },
};
//# sourceMappingURL=reroll.js.map