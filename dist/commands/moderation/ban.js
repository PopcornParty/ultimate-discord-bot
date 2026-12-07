"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('ban')
        .setDescription('Ban a user from the server')
        .addUserOption(option => option.setName('user').setDescription('User to ban').setRequired(true))
        .addStringOption(option => option.setName('reason').setDescription('Reason for the ban').setRequired(false))
        .addIntegerOption(option => option.setName('delete_days').setDescription('Days of messages to delete (0-7)').setMinValue(0).setMaxValue(7).setRequired(false))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.BanMembers),
    async execute(interaction, client) {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const deleteDays = interaction.options.getInteger('delete_days') || 0;
        if (!interaction.guild)
            return;
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (member && !member.bannable) {
            await interaction.reply({ content: 'I cannot ban this user. Check role hierarchy.', ephemeral: true });
            return;
        }
        await interaction.guild.members.ban(user, { deleteMessageSeconds: deleteDays * 86400, reason });
        const caseNumber = (await client.prisma.case.count({ where: { guildId: interaction.guildId } })) + 1;
        await client.prisma.case.create({
            data: {
                guildId: interaction.guildId,
                caseNumber,
                type: 'ban',
                userId: user.id,
                moderatorId: interaction.user.id,
                reason,
            },
        });
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('User Banned')
            .setDescription(`**User:** ${user.tag}\n**Reason:** ${reason}\n**Case #${caseNumber}**`)
            .setColor(0xff0000)
            .setTimestamp();
        await interaction.reply({ embeds: [embed] });
    },
};
//# sourceMappingURL=ban.js.map