"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStaffConfig = getStaffConfig;
exports.getStaffRanks = getStaffRanks;
exports.staffLog = staffLog;
exports.moveStaffRank = moveStaffRank;
async function getStaffConfig(interaction, client) {
    if (!interaction.guildId || !interaction.guild) {
        await interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
        return null;
    }
    const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
    const member = await interaction.guild.members.fetch(interaction.user.id);
    if (!settings?.highStaffRoleId || !member.roles.cache.has(settings.highStaffRoleId)) {
        await interaction.reply({
            content: 'Only the configured High Staff role can manage staff ranks. Set it in the dashboard under Welcome & Staff Controls.',
            ephemeral: true,
        });
        return null;
    }
    return settings;
}
function getStaffRanks(raw) {
    try {
        const parsed = JSON.parse(raw || '[]');
        if (!Array.isArray(parsed))
            return [];
        const seen = new Set();
        return parsed
            .filter((rank) => Boolean(rank && typeof rank.name === 'string' && rank.name.trim()
            && typeof rank.roleId === 'string' && /^\d{17,20}$/.test(rank.roleId)
            && Number.isFinite(Number(rank.position))))
            .sort((a, b) => Number(a.position) - Number(b.position))
            .filter(rank => {
            if (seen.has(rank.roleId))
                return false;
            seen.add(rank.roleId);
            return true;
        });
    }
    catch {
        return [];
    }
}
async function staffLog(interaction, channelId, text) {
    if (!channelId || !interaction.guild)
        return;
    const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
    if (channel?.isTextBased() && 'send' in channel) {
        await channel.send({ content: text, allowedMentions: { parse: [] } }).catch(error => {
            console.error('Failed to send staff movement log:', error);
        });
    }
}
async function moveStaffRank(interaction, client, direction) {
    const settings = await getStaffConfig(interaction, client);
    if (!settings)
        return;
    const targetUser = interaction.options.getUser('user', true);
    if (targetUser.id === interaction.user.id) {
        await interaction.reply({ content: 'You cannot change your own staff rank.', ephemeral: true });
        return;
    }
    if (targetUser.bot) {
        await interaction.reply({ content: 'Bot accounts cannot be moved through the staff hierarchy.', ephemeral: true });
        return;
    }
    const guild = interaction.guild;
    const target = await guild.members.fetch(targetUser.id).catch(() => null);
    if (!target) {
        await interaction.reply({ content: 'That member is no longer in this server.', ephemeral: true });
        return;
    }
    if (!target.manageable) {
        await interaction.reply({ content: 'I cannot manage that member. Move the bot role above their highest role.', ephemeral: true });
        return;
    }
    const ranks = getStaffRanks(settings.staffHierarchy);
    if (ranks.length < 2) {
        await interaction.reply({ content: 'Configure at least two staff ranks in the dashboard under Welcome & Staff Controls first.', ephemeral: true });
        return;
    }
    const heldRanks = ranks.filter(rank => target.roles.cache.has(rank.roleId));
    if (!heldRanks.length) {
        await interaction.reply({ content: 'That member does not have a configured staff rank.', ephemeral: true });
        return;
    }
    const currentIndex = ranks.reduce((highest, rank, index) => target.roles.cache.has(rank.roleId) ? index : highest, -1);
    const actor = await guild.members.fetch(interaction.user.id);
    const actorIndex = ranks.reduce((highest, rank, index) => actor.roles.cache.has(rank.roleId) ? index : highest, -1);
    if (actorIndex >= 0 && actorIndex <= currentIndex) {
        await interaction.reply({ content: 'You can only change the rank of staff members below your own rank.', ephemeral: true });
        return;
    }
    const nextIndex = currentIndex + (direction === 'promote' ? 1 : -1);
    if (nextIndex < 0 || nextIndex >= ranks.length) {
        await interaction.reply({
            content: direction === 'promote'
                ? 'That member is already at the highest configured rank.'
                : 'That member is already at the lowest configured rank.',
            ephemeral: true,
        });
        return;
    }
    const current = ranks[currentIndex];
    const next = ranks[nextIndex];
    const currentRole = guild.roles.cache.get(current.roleId);
    const nextRole = guild.roles.cache.get(next.roleId);
    const botHighest = guild.members.me?.roles.highest;
    if (!currentRole || !nextRole) {
        await interaction.reply({ content: 'A configured staff role no longer exists. Update the hierarchy in the dashboard.', ephemeral: true });
        return;
    }
    if (!botHighest || botHighest.comparePositionTo(nextRole) <= 0 || botHighest.comparePositionTo(currentRole) <= 0) {
        await interaction.reply({ content: 'The bot role must be above every role in the configured staff hierarchy.', ephemeral: true });
        return;
    }
    const message = interaction.options.getString('message')?.trim();
    const alreadyHadNextRole = target.roles.cache.has(nextRole.id);
    try {
        await target.roles.add(nextRole, `Staff hierarchy ${direction} by ${interaction.user.tag}`);
        const removedRoleIds = [];
        try {
            for (const heldRank of heldRanks) {
                if (heldRank.roleId === nextRole.id)
                    continue;
                await target.roles.remove(heldRank.roleId, `Staff hierarchy ${direction} by ${interaction.user.tag}`);
                removedRoleIds.push(heldRank.roleId);
            }
        }
        catch (error) {
            if (!alreadyHadNextRole)
                await target.roles.remove(nextRole, 'Rolling back incomplete staff hierarchy change').catch(() => { });
            for (const roleId of removedRoleIds)
                await target.roles.add(roleId, 'Restoring previous staff hierarchy after failed change').catch(() => { });
            throw error;
        }
    }
    catch (error) {
        console.error(`Failed to ${direction} staff member:`, error);
        await interaction.reply({ content: 'The rank change failed. Check the bot role position and Manage Roles permission; no partial change was kept.', ephemeral: true });
        return;
    }
    const verb = direction === 'promote' ? 'promoted' : 'demoted';
    const emoji = direction === 'promote' ? '⬆️' : '⬇️';
    const movement = `${emoji} <@${interaction.user.id}> ${verb} <@${target.id}>: **${current.name}** → **${next.name}**.`;
    await staffLog(interaction, settings.staffLogChannelId, [movement, message ? `**Message:** ${message}` : ''].filter(Boolean).join('\n'));
    await interaction.reply({
        content: `${direction === 'promote' ? 'Promoted' : 'Demoted'} <@${target.id}>: **${current.name}** → **${next.name}**.${message ? `\n**Message:** ${message}` : ''}`,
        ephemeral: true,
        allowedMentions: { users: [target.id] },
    });
}
//# sourceMappingURL=permissions.js.map