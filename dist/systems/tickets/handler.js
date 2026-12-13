"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleTicketSelect = handleTicketSelect;
exports.handleTicketButton = handleTicketButton;
exports.handleTicketModal = handleTicketModal;
const discord_js_1 = require("discord.js");
const constants_1 = require("../../constants");
const config_1 = require("../dashboard/config");
function ticketControls(ticketId) {
    const primary = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`ticket_claim_${ticketId}`).setLabel('Claim').setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder().setCustomId(`ticket_close_${ticketId}`).setLabel('Close').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId(`ticket_info_${ticketId}`).setLabel('Info').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId(`ticket_rename_${ticketId}`).setLabel('Rename').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId(`ticket_add_${ticketId}`).setLabel('Add User').setStyle(discord_js_1.ButtonStyle.Success));
    const secondary = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`ticket_remove_${ticketId}`).setLabel('Remove User').setStyle(discord_js_1.ButtonStyle.Danger));
    return [primary, secondary];
}
function hasTicketStaffAccess(interaction, ticket, cfg) {
    if ((0, constants_1.isOwner)(interaction.user.id))
        return true;
    const member = interaction.member;
    if (!member || !('roles' in member))
        return false;
    const roles = member.roles;
    const hasRole = (roleId) => {
        if (!roleId)
            return false;
        return Array.isArray(roles) ? roles.includes(roleId) : roles.cache.has(roleId);
    };
    // Both core teams can access every ticket type, including spawner tickets.
    return hasRole(ticket.staffRoleId)
        || hasRole(cfg.staffRoleId)
        || hasRole(cfg.spawnerRoleId)
        || hasRole(cfg.ticketManagerRoleId);
}
function closedControls(ticketId) {
    return new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`ticket_reopen_${ticketId}`).setLabel('Reopen').setStyle(discord_js_1.ButtonStyle.Success), new discord_js_1.ButtonBuilder().setCustomId(`ticket_delete_${ticketId}`).setLabel('Delete').setStyle(discord_js_1.ButtonStyle.Danger));
}
async function handleTicketSelect(interaction, client) {
    await interaction.deferReply({ ephemeral: true });
    const categoryId = interaction.values[0];
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const cfg = await (0, config_1.getDashboardConfig)(client, guildId);
    const category = (cfg.ticketCategories || []).find(c => c.id === categoryId);
    if (!category) {
        await interaction.editReply({ content: 'This ticket category is no longer available. Please use the latest ticket panel.' });
        return;
    }
    const guild = interaction.guild;
    const botMember = guild.members.me;
    if (!botMember?.permissions.has(discord_js_1.PermissionFlagsBits.ManageChannels)) {
        await interaction.editReply({ content: 'The bot needs **Manage Channels** to create ticket channels. Ask a server administrator to enable it.' });
        return;
    }
    const existing = await client.prisma.ticket.findFirst({
        where: { guildId, userId, type: categoryId, status: { in: ['open', 'claimed'] } },
    });
    if (existing) {
        await interaction.editReply({ content: `You already have an open ticket of this type: <#${existing.channelId}>` });
        return;
    }
    // Always grant both core teams and the configured ticket managers access.
    // Missing/deleted role IDs are ignored, but a ticket must never be created with no staff access.
    const configuredStaffRoleIds = [...new Set([
            cfg.staffRoleId,
            cfg.spawnerRoleId,
            cfg.ticketManagerRoleId,
            category.staffRoleId,
        ])].filter((id) => Boolean(id));
    const staffRoleIds = configuredStaffRoleIds.filter(id => {
        const role = guild.roles.cache.get(id);
        if (!role)
            console.warn(`Ticket setup: configured staff role ${id} no longer exists in guild ${guildId}.`);
        return Boolean(role);
    });
    if (!staffRoleIds.length) {
        await interaction.editReply({ content: 'Ticket staff roles are not configured. Open **/dashboard → Roles** and set the Staff, Spawner Team or Ticket Manager role, then try again.' });
        return;
    }
    const staffRoleId = category.staffRoleId && staffRoleIds.includes(category.staffRoleId)
        ? category.staffRoleId
        : staffRoleIds[0];
    // The legacy guild.ticketCategoryId setting is retained for existing servers; new ticket types now use their own saved categoryChannelId.
    let parentId = category.categoryChannelId || null;
    if (parentId) {
        const existingCategory = await guild.channels.fetch(parentId).catch(() => null);
        if (!existingCategory || existingCategory.type !== discord_js_1.ChannelType.GuildCategory)
            parentId = null;
    }
    // Keep each ticket type in its own Discord category.
    if (!parentId) {
        const categorySlug = category.name.toLowerCase().normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 85) || categoryId;
        const createdCategory = await guild.channels.create({
            name: `tickets-${categorySlug}`.slice(0, 100),
            type: discord_js_1.ChannelType.GuildCategory,
        });
        parentId = createdCategory.id;
        category.categoryChannelId = parentId;
        await (0, config_1.saveDashboardConfig)(client, guildId, cfg);
    }
    const overwrites = [
        { id: guild.roles.everyone.id, deny: [discord_js_1.PermissionFlagsBits.ViewChannel] },
        { id: userId, allow: [discord_js_1.PermissionFlagsBits.ViewChannel, discord_js_1.PermissionFlagsBits.SendMessages, discord_js_1.PermissionFlagsBits.ReadMessageHistory] },
        { id: client.user.id, allow: [discord_js_1.PermissionFlagsBits.ViewChannel, discord_js_1.PermissionFlagsBits.SendMessages, discord_js_1.PermissionFlagsBits.ReadMessageHistory, discord_js_1.PermissionFlagsBits.ManageChannels] },
        ...staffRoleIds.map(id => ({
            id,
            allow: [discord_js_1.PermissionFlagsBits.ViewChannel, discord_js_1.PermissionFlagsBits.SendMessages, discord_js_1.PermissionFlagsBits.ReadMessageHistory],
        })),
    ];
    const safeUsername = interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 70) || 'user';
    const channelName = `ticket-${safeUsername}-${Date.now().toString().slice(-4)}`;
    const channel = await guild.channels.create({
        name: channelName,
        type: discord_js_1.ChannelType.GuildText,
        parent: parentId,
        permissionOverwrites: overwrites,
    });
    const ticket = await client.prisma.ticket.create({
        data: { guildId, channelId: channel.id, userId, category: category.name, type: categoryId, status: 'open', staffRoleId },
    });
    const embed = new discord_js_1.EmbedBuilder()
        .setTitle(`Ticket: ${category.name}`)
        .setDescription(`${interaction.user} opened a ticket.\n\n**Type:** ${category.name}\n**ID:** ${ticket.id}\n${category.description || ''}`)
        .setColor(0xff0000)
        .setTimestamp();
    const canPingNonMentionableRoles = botMember.permissions.has(discord_js_1.PermissionFlagsBits.MentionEveryone);
    const pingRoleIds = staffRoleIds.filter(id => {
        const role = guild.roles.cache.get(id);
        return Boolean(role && (role.mentionable || canPingNonMentionableRoles));
    });
    const staffPings = pingRoleIds.map(id => `<@&${id}>`).join(' ');
    await channel.send({
        content: [interaction.user.toString(), staffPings].filter(Boolean).join(' '),
        embeds: [embed],
        components: ticketControls(ticket.id),
        allowedMentions: { users: [userId], roles: pingRoleIds },
    });
    await interaction.editReply({
        content: `Ticket created: ${channel}${staffRoleIds.length && !pingRoleIds.length ? '\n\nStaff roles can see this ticket, but no role notification was sent. Make the staff roles mentionable or give the bot Mention Everyone.' : ''}`,
    });
    if (cfg.ticketLogChannelId) {
        const log = await guild.channels.fetch(cfg.ticketLogChannelId).catch(() => null);
        if (log?.isTextBased() && 'send' in log) {
            await log.send({ content: `🎫 Ticket opened by <@${userId}> — **${category.name}** — ${channel}`, allowedMentions: { parse: [] } }).catch(() => { });
        }
    }
}
async function handleTicketButton(interaction, client) {
    const match = interaction.customId.match(/^ticket_([a-z]+)_(.+)$/);
    if (!match) {
        await interaction.reply({ content: 'Invalid ticket button.', ephemeral: true });
        return;
    }
    const action = match[1];
    const requestedTicketId = match[2];
    let ticket = await client.prisma.ticket.findUnique({ where: { id: requestedTicketId } });
    // Prefer the ticket belonging to the channel if an old panel/button has a stale ID.
    if ((!ticket || ticket.channelId !== interaction.channelId) && interaction.guildId && interaction.channelId) {
        const channelTicket = await client.prisma.ticket.findFirst({
            where: { guildId: interaction.guildId, channelId: interaction.channelId },
        });
        if (channelTicket)
            ticket = channelTicket;
    }
    if (!ticket || ticket.guildId !== interaction.guildId || ticket.channelId !== interaction.channelId) {
        await interaction.reply({ content: 'Ticket record not found for this channel. The bot must be connected to the database that contains this ticket.', ephemeral: true });
        return;
    }
    const ticketId = ticket.id;
    const cfg = await (0, config_1.getDashboardConfig)(client, ticket.guildId);
    const isStaff = hasTicketStaffAccess(interaction, ticket, cfg);
    if (action === 'info') {
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('Ticket Info')
            .addFields({ name: 'ID', value: ticket.id }, { name: 'Type', value: ticket.type }, { name: 'Status', value: ticket.status }, { name: 'Creator', value: `<@${ticket.userId}>` }, { name: 'Claimed by', value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : 'Unclaimed' })
            .setColor(0xff0000);
        await interaction.reply({ embeds: [embed], ephemeral: true });
        return;
    }
    const isCreator = interaction.user.id === ticket.userId;
    const staffOnly = ['claim', 'reopen', 'delete', 'confirmdelete', 'add', 'remove', 'rename'];
    if (staffOnly.includes(action) && !isStaff) {
        await interaction.reply({ content: 'Only configured ticket staff can do that.', ephemeral: true });
        return;
    }
    if (action === 'close' && !isStaff && !isCreator) {
        await interaction.reply({ content: 'Only the ticket creator or ticket staff can close this ticket.', ephemeral: true });
        return;
    }
    if (action === 'close' && ticket.status === 'closed') {
        await interaction.reply({ content: 'This ticket is already closed.', ephemeral: true });
        return;
    }
    if (action === 'reopen' && ticket.status !== 'closed') {
        await interaction.reply({ content: 'This ticket is not closed.', ephemeral: true });
        return;
    }
    if (action === 'claim' && ticket.status === 'closed') {
        await interaction.reply({ content: 'Reopen this ticket before claiming it.', ephemeral: true });
        return;
    }
    if (action === 'claim') {
        if (ticket.claimedBy) {
            await interaction.reply({ content: 'Already claimed.', ephemeral: true });
            return;
        }
        const claimed = await client.prisma.ticket.updateMany({
            where: { id: ticketId, status: { in: ['open', 'claimed'] }, claimedBy: null },
            data: { claimedBy: interaction.user.id, status: 'claimed' },
        });
        if (!claimed.count) {
            await interaction.reply({ content: 'Another staff member has already claimed this ticket.', ephemeral: true });
            return;
        }
        await interaction.reply({ content: `Claimed by ${interaction.user}.` });
        if (cfg.ticketLogChannelId && interaction.guild) {
            const log = await interaction.guild.channels.fetch(cfg.ticketLogChannelId).catch(() => null);
            if (log?.isTextBased() && 'send' in log)
                await log.send({ content: `🧑‍💻 Ticket <#${ticket.channelId}> claimed by <@${interaction.user.id}>.`, allowedMentions: { parse: [] } }).catch(() => { });
        }
        return;
    }
    if (action === 'close') {
        await client.prisma.ticket.update({ where: { id: ticketId }, data: { status: 'closed', closedAt: new Date(), closedBy: interaction.user.id, claimedBy: null } });
        const channel = interaction.channel;
        if (channel && 'permissionOverwrites' in channel) {
            await channel.permissionOverwrites.edit(ticket.userId, { SendMessages: false }).catch(() => { });
        }
        await interaction.reply({ content: `Ticket closed by ${interaction.user}. It has not been deleted.`, components: [closedControls(ticketId)] });
        if (cfg.ticketLogChannelId && interaction.guild) {
            const log = await interaction.guild.channels.fetch(cfg.ticketLogChannelId).catch(() => null);
            if (log?.isTextBased() && 'send' in log)
                await log.send({ content: `🔒 Ticket <#${ticket.channelId}> closed by <@${interaction.user.id}>.`, allowedMentions: { parse: [] } }).catch(() => { });
        }
        return;
    }
    if (action === 'reopen') {
        await client.prisma.ticket.update({ where: { id: ticketId }, data: { status: 'open', reopenedBy: interaction.user.id, closedAt: null, claimedBy: null } });
        const channel = interaction.channel;
        if (channel && 'permissionOverwrites' in channel) {
            await channel.permissionOverwrites.edit(ticket.userId, { SendMessages: true }).catch(() => { });
        }
        await interaction.reply({ content: `Ticket reopened by ${interaction.user}.`, components: ticketControls(ticketId) });
        if (cfg.ticketLogChannelId && interaction.guild) {
            const log = await interaction.guild.channels.fetch(cfg.ticketLogChannelId).catch(() => null);
            if (log?.isTextBased() && 'send' in log)
                await log.send({ content: `🔓 Ticket <#${ticket.channelId}> reopened by <@${interaction.user.id}>.`, allowedMentions: { parse: [] } }).catch(() => { });
        }
        return;
    }
    if (action === 'delete') {
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`ticket_confirmdelete_${ticketId}`).setLabel('Confirm Delete').setStyle(discord_js_1.ButtonStyle.Danger), new discord_js_1.ButtonBuilder().setCustomId(`ticket_canceldelete_${ticketId}`).setLabel('Cancel').setStyle(discord_js_1.ButtonStyle.Secondary));
        await interaction.reply({ content: 'Are you sure you want to delete this ticket?', components: [row], ephemeral: true });
        return;
    }
    if (action === 'confirmdelete') {
        await client.prisma.ticket.update({ where: { id: ticketId }, data: { status: 'deleted', deletedBy: interaction.user.id } });
        await interaction.reply({ content: 'Deleting ticket channel...' });
        if (cfg.ticketLogChannelId && interaction.guild) {
            const log = await interaction.guild.channels.fetch(cfg.ticketLogChannelId).catch(() => null);
            if (log?.isTextBased() && 'send' in log)
                await log.send({ content: `🗑️ Ticket <#${ticket.channelId}> deleted by <@${interaction.user.id}>.`, allowedMentions: { parse: [] } }).catch(() => { });
        }
        setTimeout(() => interaction.channel?.delete().catch(() => { }), 2000);
        return;
    }
    if (action === 'canceldelete') {
        await interaction.reply({ content: 'Delete cancelled.', ephemeral: true });
        return;
    }
    if (action === 'rename') {
        const modal = new discord_js_1.ModalBuilder().setCustomId(`ticket_rename_${ticketId}`).setTitle('Rename Ticket');
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('name').setLabel('New channel name').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true).setMaxLength(90)));
        await interaction.showModal(modal);
        return;
    }
    if (action === 'add' || action === 'remove') {
        const modal = new discord_js_1.ModalBuilder()
            .setCustomId(`ticket_user_${action}_${ticketId}`)
            .setTitle(action === 'add' ? 'Add User' : 'Remove User');
        const input = new discord_js_1.TextInputBuilder().setCustomId('userid').setLabel('User ID').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true);
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(input));
        await interaction.showModal(modal);
        return;
    }
}
async function handleTicketModal(interaction, client) {
    if (interaction.customId.startsWith('ticket_rename_')) {
        const requestedTicketId = interaction.customId.slice('ticket_rename_'.length);
        let ticket = await client.prisma.ticket.findUnique({ where: { id: requestedTicketId } });
        if ((!ticket || ticket.channelId !== interaction.channelId) && interaction.guildId && interaction.channelId) {
            const channelTicket = await client.prisma.ticket.findFirst({
                where: { guildId: interaction.guildId, channelId: interaction.channelId },
            });
            if (channelTicket)
                ticket = channelTicket;
        }
        const cfg = ticket ? await (0, config_1.getDashboardConfig)(client, ticket.guildId) : null;
        const allowed = Boolean(ticket && cfg && interaction.guildId === ticket.guildId && await hasTicketStaffAccess(interaction, ticket, cfg));
        if (!ticket || !allowed || !interaction.channel || !('setName' in interaction.channel)) {
            await interaction.reply({ content: 'You are not authorised to rename this ticket.', ephemeral: true });
            return;
        }
        const name = interaction.fields.getTextInputValue('name').trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').slice(0, 90);
        if (!name) {
            await interaction.reply({ content: 'Enter a valid channel name.', ephemeral: true });
            return;
        }
        await interaction.channel.setName(name);
        await interaction.reply({ content: `Ticket renamed to **${name}**.`, ephemeral: true });
        return;
    }
    if (interaction.customId.startsWith('ticket_user_')) {
        const match = interaction.customId.match(/^ticket_user_(add|remove)_(.+)$/);
        if (!match) {
            await interaction.reply({ content: 'Invalid ticket action.', ephemeral: true });
            return;
        }
        const action = match[1];
        const requestedTicketId = match[2];
        const userId = interaction.fields.getTextInputValue('userid').trim();
        let ticket = requestedTicketId
            ? await client.prisma.ticket.findUnique({ where: { id: requestedTicketId } })
            : null;
        if ((!ticket || ticket.channelId !== interaction.channelId) && interaction.guildId && interaction.channelId) {
            const channelTicket = await client.prisma.ticket.findFirst({
                where: { guildId: interaction.guildId, channelId: interaction.channelId },
            });
            if (channelTicket)
                ticket = channelTicket;
        }
        if (!ticket || ticket.guildId !== interaction.guildId || ticket.channelId !== interaction.channelId || !interaction.channel || !('permissionOverwrites' in interaction.channel)) {
            await interaction.reply({ content: 'Ticket not found.', ephemeral: true });
            return;
        }
        const cfg = await (0, config_1.getDashboardConfig)(client, ticket.guildId);
        const allowed = interaction.guildId === ticket.guildId && await hasTicketStaffAccess(interaction, ticket, cfg);
        if (!allowed) {
            await interaction.reply({ content: 'Only ticket staff can change ticket access.', ephemeral: true });
            return;
        }
        if (!/^\d{17,20}$/.test(userId) || userId === ticket.userId || userId === client.user?.id) {
            await interaction.reply({ content: 'Enter a valid user ID other than the ticket creator or bot.', ephemeral: true });
            return;
        }
        try {
            if (action === 'add') {
                await interaction.channel.permissionOverwrites.edit(userId, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true });
                await interaction.reply({ content: `Added <@${userId}> to the ticket.` });
            }
            else {
                await interaction.channel.permissionOverwrites.delete(userId);
                await interaction.reply({ content: `Removed <@${userId}> from the ticket.` });
            }
        }
        catch {
            await interaction.reply({ content: 'Could not update that user’s ticket permissions. Check the ID and bot permissions.', ephemeral: true });
        }
        return;
    }
    await interaction.reply({ content: 'Ticket modal received.', ephemeral: true });
}
//# sourceMappingURL=handler.js.map