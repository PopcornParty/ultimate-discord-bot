"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('kick')
        .setDescription('Kick a user from the server')
        .addUserOption(option => option.setName('user').setDescription('User to kick').setRequired(true))
        .addStringOption(option => option.setName('reason').setDescription('Reason').setRequired(false))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.KickMembers),
    async execute(interaction, client) {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member || !member.kickable) {
            await interaction.reply({ content: 'Cannot kick this user.', ephemeral: true });
            return;
        }
        await member.kick(reason);
        const caseNumber = (await client.prisma.case.count({ where: { guildId: interaction.guildId } })) + 1;
        await client.prisma.case.create({
            data: {
                guildId: interaction.guildId,
                caseNumber,
                type: 'kick',
                userId: user.id,
                moderatorId: interaction.user.id,
                reason,
            },
        });
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('User Kicked')
            .addFields({ name: 'User', value: user.tag }, { name: 'Reason', value: reason }, { name: 'Case', value: `#${caseNumber}` })
            .setColor(0xffaa00);
        await interaction.reply({ embeds: [embed] });
    },
};
//# sourceMappingURL=kick.js.map