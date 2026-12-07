"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('warn')
        .setDescription('Warn a user')
        .addUserOption(option => option.setName('user').setDescription('User to warn').setRequired(true))
        .addStringOption(option => option.setName('reason').setDescription('Reason').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ModerateMembers),
    async execute(interaction, client) {
        const user = interaction.options.getUser('user', true);
        const reason = interaction.options.getString('reason', true);
        const caseNumber = (await client.prisma.case.count({ where: { guildId: interaction.guildId } })) + 1;
        await client.prisma.warning.create({
            data: {
                guildId: interaction.guildId,
                userId: user.id,
                moderatorId: interaction.user.id,
                reason,
                caseId: caseNumber,
            },
        });
        await client.prisma.case.create({
            data: {
                guildId: interaction.guildId,
                caseNumber,
                type: 'warn',
                userId: user.id,
                moderatorId: interaction.user.id,
                reason,
            },
        });
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('User Warned')
            .setDescription(`**${user.tag}** has been warned.\n**Reason:** ${reason}\n**Case #${caseNumber}**`)
            .setColor(0xffcc00);
        await interaction.reply({ embeds: [embed] });
        try {
            await user.send({ embeds: [new discord_js_1.EmbedBuilder().setTitle('You have been warned').setDescription(`Server: ${interaction.guild?.name}\nReason: ${reason}`).setColor(0xffcc00)] });
        }
        catch { }
    },
};
//# sourceMappingURL=warn.js.map