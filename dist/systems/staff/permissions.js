"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStaffConfig = getStaffConfig;
exports.staffLog = staffLog;
async function getStaffConfig(interaction, client) {
    const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
    const member = await interaction.guild.members.fetch(interaction.user.id);
    if (!settings?.highStaffRoleId || !member.roles.cache.has(settings.highStaffRoleId)) {
        await interaction.reply({ content: 'Only members with the configured High Staff role can use this command.', ephemeral: true });
        return null;
    }
    return settings;
}
async function staffLog(interaction, channelId, text) {
    if (!channelId)
        return;
    const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
    if (channel?.isTextBased())
        await channel.send({ content: text });
}
//# sourceMappingURL=permissions.js.map