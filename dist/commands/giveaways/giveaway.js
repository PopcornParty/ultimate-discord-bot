"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const constants_1 = require("../../constants");
const data_1 = require("../../systems/giveaways/data");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('giveaway')
        .setDescription('Create and manage giveaways')
        .addSubcommand(sub => sub.setName('start').setDescription('Start a giveaway')
        .addStringOption(option => option.setName('prize').setDescription('Prize').setRequired(true))
        .addIntegerOption(option => option.setName('winners').setDescription('Number of winners').setRequired(true))
        .addIntegerOption(option => option.setName('duration').setDescription('Duration in minutes (1–10080)').setRequired(true).setMinValue(1).setMaxValue(10080)))
        .addSubcommand(sub => sub.setName('setwinner').setDescription('Set the selected entrant for one giveaway')
        .addStringOption(option => option.setName('message_id').setDescription('Giveaway message ID').setRequired(true))
        .addUserOption(option => option.setName('user').setDescription('Entrant to select as a winner').setRequired(true)))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator),
    async execute(interaction, client) {
        const subcommand = interaction.options.getSubcommand();
        if (subcommand === 'setwinner') {
            if (!(0, constants_1.isOwner)(interaction.user.id))
                return interaction.reply({ content: 'Only the bot owner can use this control.', ephemeral: true });
            if (!interaction.guildId)
                return interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
            const messageId = interaction.options.getString('message_id', true);
            const user = interaction.options.getUser('user', true);
            const giveaway = await client.prisma.giveaway.findFirst({ where: { messageId, guildId: interaction.guildId } });
            if (!giveaway)
                return interaction.reply({ content: 'I could not find that giveaway in this server. Check the message ID.', ephemeral: true });
            if (giveaway.ended || giveaway.endsAt.getTime() <= Date.now())
                return interaction.reply({ content: 'That giveaway has already ended.', ephemeral: true });
            const data = (0, data_1.parseGiveawayData)(giveaway.entries);
            if (!data.entrants.includes(user.id))
                return interaction.reply({ content: 'That person has not entered this giveaway, so they cannot be selected.', ephemeral: true });
            await client.prisma.giveaway.update({
                where: { id: giveaway.id },
                data: { entries: (0, data_1.serializeGiveawayData)({ ...data, winnerOverride: user.id, winnerOverrideBy: interaction.user.id, winnerOverrideAt: new Date().toISOString() }) },
            });
            return interaction.reply({ content: 'Private winner selection saved for ' + giveaway.prize + '. Selected entrant: ' + user.tag + '.', ephemeral: true });
        }
        const prize = interaction.options.getString('prize', true);
        const winners = interaction.options.getInteger('winners', true);
        const duration = interaction.options.getInteger('duration', true);
        if (winners < 1 || winners > 20)
            return interaction.reply({ content: 'Choose between 1 and 20 winners.', ephemeral: true });
        const endsAt = new Date(Date.now() + duration * 60 * 1000);
        const embed = new discord_js_1.EmbedBuilder().setTitle('🎉 GIVEAWAY 🎉').setDescription('**Prize:** ' + prize + '\n**Winners:** ' + winners + '\n**Ends:** <t:' + Math.floor(endsAt.getTime() / 1000) + ':R>\n\nClick the button to enter!').setColor(0xff0000).setFooter({ text: 'Hosted by ' + interaction.user.tag });
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId('giveaway_enter').setLabel('Enter Giveaway').setStyle(discord_js_1.ButtonStyle.Success));
        const message = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });
        await client.prisma.giveaway.create({ data: { guildId: interaction.guildId, channelId: interaction.channelId, messageId: message.id, prize, winners, endsAt, createdBy: interaction.user.id, entries: '[]' } });
    },
};
//# sourceMappingURL=giveaway.js.map