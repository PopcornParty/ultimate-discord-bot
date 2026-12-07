"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('timeout')
        .setDescription('Timeout a user')
        .addUserOption(option => option.setName('user').setDescription('User to timeout').setRequired(true))
        .addIntegerOption(option => option.setName('minutes').setDescription('Duration in minutes').setRequired(true).setMinValue(1).setMaxValue(40320))
        .addStringOption(option => option.setName('reason').setDescription('Reason').setRequired(false))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ModerateMembers),
    async execute(interaction, client) {
        const user = interaction.options.getUser('user', true);
        const minutes = interaction.options.getInteger('minutes', true);
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member || !member.moderatable) {
            await interaction.reply({ content: 'Cannot timeout this user.', ephemeral: true });
            return;
        }
        await member.timeout(minutes * 60 * 1000, reason);
        const caseNumber = (await client.prisma.case.count({ where: { guildId: interaction.guildId } })) + 1;
        await client.prisma.case.create({
            data: {
                guildId: interaction.guildId,
                caseNumber,
                type: 'timeout',
                userId: user.id,
                moderatorId: interaction.user.id,
                reason: `${reason} (${minutes} minutes)`,
            },
        });
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('User Timed Out')
            .setDescription(`**${user.tag}** timed out for ${minutes} minutes.\n**Reason:** ${reason}`)
            .setColor(0x5555ff);
        await interaction.reply({ embeds: [embed] });
    },
};
//# sourceMappingURL=timeout.js.map