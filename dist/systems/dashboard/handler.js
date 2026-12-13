"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleDashboardButton = handleDashboardButton;
exports.handleDashboardSelect = handleDashboardSelect;
exports.handleDashboardRoleSelect = handleDashboardRoleSelect;
exports.handleDashboardChannelSelect = handleDashboardChannelSelect;
exports.handleDashboardModal = handleDashboardModal;
const discord_js_1 = require("discord.js");
const constants_1 = require("../../constants");
const config_1 = require("./config");
const DASH_RED = 0xe34b4b;
function dashboardSectionMenu() {
    return new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.StringSelectMenuBuilder().setCustomId('dash_section').setPlaceholder('⚙️ All dashboard sections').addOptions({ label: 'Welcome & Goodbye', value: 'welcome', emoji: '👋' }, { label: 'Moderation', value: 'moderation', emoji: '🛡️' }, { label: 'Staff Management', value: 'staff', emoji: '👥' }, { label: 'Staff Rank Hierarchy', value: 'staff_hierarchy', emoji: '🏅' }, { label: 'Ticket Categories', value: 'categories', emoji: '🎟️' }, { label: 'Application Form Builder', value: 'forms', emoji: '📝' }, { label: 'Spawner Team Access', value: 'spawner', emoji: '🧰' }, { label: 'Application Review Roles', value: 'appreview', emoji: '🔎' }));
}
function canManageDashboard(interaction) {
    return (0, constants_1.isOwner)(interaction.user.id) || Boolean(interaction.memberPermissions?.has(discord_js_1.PermissionFlagsBits.ManageGuild));
}
function dashboardNav() {
    return new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId('dash_tickets').setLabel('Tickets').setEmoji('🎫').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_roles').setLabel('Roles').setEmoji('🛡️').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_apps').setLabel('Applications').setEmoji('📝').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_logs').setLabel('Logs').setEmoji('📁').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_overview').setLabel('Overview').setEmoji('📊').setStyle(discord_js_1.ButtonStyle.Primary));
}
function deny(interaction) {
    return interaction.reply({ content: 'You need Manage Server permission to change this server’s dashboard settings.', ephemeral: true });
}
async function handleDashboardButton(interaction, client) {
    if (!canManageDashboard(interaction))
        return deny(interaction);
    const action = interaction.customId.replace('dash_', '');
    const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
    if (action === 'overview') {
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(DASH_RED)
            .setTitle('📊 Server setup overview')
            .setDescription('A live snapshot of the configuration saved for this server. Anything marked **Not set** still needs attention.')
            .addFields({ name: 'Staff', value: cfg.staffRoleId ? `<@&${cfg.staffRoleId}>` : 'Not set', inline: true }, { name: 'Spawner Team', value: cfg.spawnerRoleId ? `<@&${cfg.spawnerRoleId}>` : 'Not set', inline: true }, { name: 'Ticket Manager', value: cfg.ticketManagerRoleId ? `<@&${cfg.ticketManagerRoleId}>` : 'Not set', inline: true }, { name: 'App Review Channel', value: cfg.appReviewChannelId ? `<#${cfg.appReviewChannelId}>` : 'Not set', inline: true }, { name: 'Ticket Log', value: cfg.ticketLogChannelId ? `<#${cfg.ticketLogChannelId}>` : 'Not set', inline: true }, { name: 'Ticket categories', value: String(cfg.ticketCategories?.length || 0), inline: true }, { name: 'Enabled application forms', value: String(Object.values(cfg.appForms || {}).filter(form => form.enabled).length), inline: true })
            .setFooter({ text: 'Configuration is saved per server' })
            .setTimestamp();
        await interaction.reply({ embeds: [embed], components: [dashboardNav(), dashboardSectionMenu()], ephemeral: true });
        return;
    }
    if (action === 'roles' || action === 'staffroles') {
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId('dash_set_staff').setPlaceholder('Select Staff role').setMinValues(1).setMaxValues(1));
        const row2 = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId('dash_set_spawner').setPlaceholder('Select Spawner Team role').setMinValues(1).setMaxValues(1));
        const row3 = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId('dash_set_ticketmgr').setPlaceholder('Select Ticket Manager role').setMinValues(1).setMaxValues(1));
        const embed = new discord_js_1.EmbedBuilder().setColor(DASH_RED).setTitle('🛡️ Role management').setDescription('Choose the roles that control staff access across the bot. Category-specific roles can be configured in **Tickets → Categories**.').addFields({ name: 'Staff', value: cfg.staffRoleId ? `<@&${cfg.staffRoleId}>` : 'Not configured', inline: true }, { name: 'Spawner Team', value: cfg.spawnerRoleId ? `<@&${cfg.spawnerRoleId}>` : 'Not configured', inline: true }, { name: 'Ticket Manager', value: cfg.ticketManagerRoleId ? `<@&${cfg.ticketManagerRoleId}>` : 'Not configured', inline: true });
        await interaction.reply({ embeds: [embed], components: [row, row2, row3, dashboardNav()], ephemeral: true });
        return;
    }
    if (action === 'refresh') {
        const [guild, settings] = await Promise.all([
            client.prisma.guild.findUnique({ where: { id: interaction.guildId } }),
            client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } }),
        ]);
        const embed = new discord_js_1.EmbedBuilder().setColor(DASH_RED).setTitle('🔄 Dashboard refreshed')
            .setDescription('Latest saved configuration for this server.')
            .addFields({ name: 'Staff role', value: cfg.staffRoleId || settings?.staffRoleId ? `<@&${cfg.staffRoleId || settings?.staffRoleId}>` : 'Not set', inline: true }, { name: 'Spawner Team', value: cfg.spawnerRoleId ? `<@&${cfg.spawnerRoleId}>` : 'Not set', inline: true }, { name: 'Ticket Manager', value: cfg.ticketManagerRoleId ? `<@&${cfg.ticketManagerRoleId}>` : 'Not set', inline: true }, { name: 'Welcome channel', value: guild?.welcomeChannelId ? `<#${guild.welcomeChannelId}>` : 'Not set', inline: true }, { name: 'Moderation log', value: guild?.modLogChannelId ? `<#${guild.modLogChannelId}>` : 'Not set', inline: true }, { name: 'Staff log', value: settings?.staffLogChannelId ? `<#${settings.staffLogChannelId}>` : 'Not set', inline: true }, { name: 'Ticket categories', value: String(cfg.ticketCategories?.length || 0), inline: true }, { name: 'Enabled application forms', value: String(Object.values(cfg.appForms || {}).filter(form => form.enabled).length), inline: true }).setFooter({ text: 'Saved separately for this Discord server' }).setTimestamp();
        await interaction.update({ embeds: [embed], components: [dashboardNav(), dashboardSectionMenu()] });
        return;
    }
    if (action === 'welcome') {
        const [guild, settings] = await Promise.all([
            client.prisma.guild.findUnique({ where: { id: interaction.guildId } }),
            client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } }),
        ]);
        const channelRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder().setCustomId('dash_set_welcomechannel').setPlaceholder('Choose welcome channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setMinValues(1).setMaxValues(1));
        const goodbyeRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder().setCustomId('dash_set_goodbyechannel').setPlaceholder('Choose goodbye channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setMinValues(1).setMaxValues(1));
        const controls = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId('dash_welcome_message').setLabel('Edit welcome / goodbye messages').setStyle(discord_js_1.ButtonStyle.Primary));
        const embed = new discord_js_1.EmbedBuilder().setColor(DASH_RED).setTitle('👋 Welcome & goodbye')
            .setDescription('Choose where member join messages are sent, then customise the messages. Settings are saved for this server only.')
            .addFields({ name: 'Welcome channel', value: guild?.welcomeChannelId ? `<#${guild.welcomeChannelId}>` : 'Not configured', inline: true }, { name: 'Goodbye channel', value: guild?.goodbyeChannelId ? `<#${guild.goodbyeChannelId}>` : 'Not configured', inline: true }, { name: 'Welcome message', value: settings?.welcomeMessage ? 'Custom message saved' : 'Default message', inline: true }, { name: 'Goodbye message', value: settings?.goodbyeMessage ? 'Custom message saved' : 'Default message', inline: true });
        await interaction.reply({ embeds: [embed], components: [channelRow, goodbyeRow, controls, dashboardNav()], ephemeral: true });
        return;
    }
    if (interaction.customId === 'dash_rank_add') {
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId('dash_rank_role').setPlaceholder('Choose the Discord role for this rank').setMinValues(1).setMaxValues(1));
        await interaction.reply({ content: 'Select the Discord role to add to the staff hierarchy:', components: [row], ephemeral: true });
        return;
    }
    if (action === 'welcome_message') {
        const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
        const modal = new discord_js_1.ModalBuilder().setCustomId('dash_welcome_message_modal').setTitle('Welcome & Goodbye Messages');
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('welcome_message').setLabel('Welcome message (use {user} / {server})').setStyle(discord_js_1.TextInputStyle.Paragraph).setRequired(false).setMaxLength(1000).setValue(settings?.welcomeMessage || '')), new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('goodbye_message').setLabel('Goodbye message (use {user} / {server})').setStyle(discord_js_1.TextInputStyle.Paragraph).setRequired(false).setMaxLength(1000).setValue(settings?.goodbyeMessage || '')));
        await interaction.showModal(modal);
        return;
    }
    if (action === 'moderation') {
        const guild = await client.prisma.guild.findUnique({ where: { id: interaction.guildId } });
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder().setCustomId('dash_set_modlog').setPlaceholder('Choose moderation log channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setMinValues(1).setMaxValues(1));
        const embed = new discord_js_1.EmbedBuilder().setColor(DASH_RED).setTitle('🛡️ Moderation settings')
            .setDescription('Set the channel used by moderation actions for this server.')
            .addFields({ name: 'Moderation log channel', value: guild?.modLogChannelId ? `<#${guild.modLogChannelId}>` : 'Not configured' });
        await interaction.reply({ embeds: [embed], components: [row, dashboardNav()], ephemeral: true });
        return;
    }
    if (action === 'staff') {
        const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
        const staffRole = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId('dash_set_staffrole').setPlaceholder('Select main Staff role').setMinValues(1).setMaxValues(1));
        const highRole = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId('dash_set_highstaff').setPlaceholder('Select High Staff role').setMinValues(1).setMaxValues(1));
        const staffLog = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder().setCustomId('dash_set_stafflog').setPlaceholder('Select Staff Movements log').addChannelTypes(discord_js_1.ChannelType.GuildText).setMinValues(1).setMaxValues(1));
        const checkLog = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder().setCustomId('dash_set_staffcheck').setPlaceholder('Select Staff Check channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setMinValues(1).setMaxValues(1));
        const embed = new discord_js_1.EmbedBuilder().setColor(DASH_RED).setTitle('👥 Staff management')
            .setDescription('Configure the roles and channels used by staff management, promotions and staff check-ins.')
            .addFields({ name: 'Staff role', value: settings?.staffRoleId ? `<@&${settings.staffRoleId}>` : (cfg.staffRoleId ? `<@&${cfg.staffRoleId}>` : 'Not configured'), inline: true }, { name: 'High Staff role', value: settings?.highStaffRoleId ? `<@&${settings.highStaffRoleId}>` : 'Not configured', inline: true }, { name: 'Staff Movements', value: settings?.staffLogChannelId ? `<#${settings.staffLogChannelId}>` : 'Not configured', inline: true }, { name: 'Staff Checks', value: settings?.staffCheckChannelId ? `<#${settings.staffCheckChannelId}>` : 'Not configured', inline: true });
        await interaction.reply({ embeds: [embed], components: [staffRole, highRole, staffLog, checkLog, dashboardNav()], ephemeral: true });
        return;
    }
    if (action === 'staff_hierarchy') {
        const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
        let ranks = [];
        try {
            ranks = JSON.parse(settings?.staffHierarchy || '[]');
        }
        catch {
            ranks = [];
        }
        ranks = ranks.filter(rank => rank && typeof rank.name === 'string' && typeof rank.roleId === 'string').sort((a, b) => a.position - b.position);
        const embed = new discord_js_1.EmbedBuilder().setColor(DASH_RED).setTitle('🏅 Staff rank hierarchy')
            .setDescription('Manage the ordered staff ranks used by /promote and /demote. Higher entries are higher in the hierarchy.')
            .addFields({ name: `Configured ranks • ${ranks.length}`, value: ranks.map((rank, index) => `**${index + 1}. ${rank.name}** — <@&${rank.roleId}>`).join('\n') || 'No ranks configured yet. Add your first rank below.' });
        const add = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId('dash_rank_add').setLabel('Add rank').setEmoji('➕').setStyle(discord_js_1.ButtonStyle.Success));
        const rows = [add];
        if (ranks.length)
            rows.push(new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.StringSelectMenuBuilder().setCustomId('dash_rank_select').setPlaceholder('Select a rank to move or remove')
                .addOptions(ranks.slice(0, 25).map(rank => ({ label: rank.name.slice(0, 100), value: rank.roleId })))));
        rows.push(dashboardNav());
        await interaction.reply({ embeds: [embed], components: rows, ephemeral: true });
        return;
    }
    if (action === 'spawner') {
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId('dash_set_spawner').setPlaceholder('Select the Spawner Team role').setMinValues(1).setMaxValues(1));
        const embed = new discord_js_1.EmbedBuilder().setColor(DASH_RED).setTitle('🧰 Spawner Team access').setDescription('Spawner Team tickets are accessible to the ticket creator, Staff, Spawner Team and Ticket Manager roles. These teams are all added to the channel permissions and notified when a ticket opens.').addFields({ name: 'Current role', value: cfg.spawnerRoleId ? `<@&${cfg.spawnerRoleId}>` : 'Not configured' });
        await interaction.reply({ embeds: [embed], components: [row, dashboardNav()], ephemeral: true });
        return;
    }
    if (action === 'apps' || action === 'appreview') {
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId('dash_set_builder_rev').setPlaceholder('Builder reviewer role').setMinValues(1).setMaxValues(1));
        const row2 = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId('dash_set_staff_rev').setPlaceholder('Staff reviewer role').setMinValues(1).setMaxValues(1));
        const row3 = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId('dash_set_partner_rev').setPlaceholder('Partner Manager reviewer role').setMinValues(1).setMaxValues(1));
        const row4 = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder().setCustomId('dash_set_appchannel').setPlaceholder('Application review channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setMinValues(1).setMaxValues(1));
        const embed = new discord_js_1.EmbedBuilder().setColor(DASH_RED).setTitle('📝 Application review settings').setDescription('Assign a reviewer role for each application type and choose where new submissions are sent.').addFields({ name: 'Builder reviewers', value: cfg.builderReviewerRoleId ? `<@&${cfg.builderReviewerRoleId}>` : 'Not configured', inline: true }, { name: 'Staff reviewers', value: cfg.staffReviewerRoleId ? `<@&${cfg.staffReviewerRoleId}>` : 'Not configured', inline: true }, { name: 'Partner Manager reviewers', value: cfg.partnerReviewerRoleId ? `<@&${cfg.partnerReviewerRoleId}>` : 'Not configured', inline: true }, { name: 'Review channel', value: cfg.appReviewChannelId ? `<#${cfg.appReviewChannelId}>` : 'Not configured' });
        await interaction.reply({ embeds: [embed], components: [row, row2, row3, row4, dashboardNav()], ephemeral: true });
        return;
    }
    if (action === 'logs') {
        const [guild, settings] = await Promise.all([
            client.prisma.guild.findUnique({ where: { id: interaction.guildId } }),
            client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } }),
        ]);
        const ticketRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder().setCustomId('dash_set_ticketlog').setPlaceholder('Ticket transcript log channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setMinValues(1).setMaxValues(1));
        const modRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder().setCustomId('dash_set_modlog').setPlaceholder('Moderation log channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setMinValues(1).setMaxValues(1));
        const staffRow = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder().setCustomId('dash_set_stafflog').setPlaceholder('Staff movements log channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setMinValues(1).setMaxValues(1));
        const embed = new discord_js_1.EmbedBuilder().setColor(DASH_RED).setTitle('📁 Logging & transcripts')
            .setDescription('Select separate channels for ticket transcripts, moderation events and staff movements.')
            .addFields({ name: 'Ticket logs', value: cfg.ticketLogChannelId ? `<#${cfg.ticketLogChannelId}>` : 'Not configured', inline: true }, { name: 'Moderation logs', value: guild?.modLogChannelId ? `<#${guild.modLogChannelId}>` : 'Not configured', inline: true }, { name: 'Staff movements', value: settings?.staffLogChannelId ? `<#${settings.staffLogChannelId}>` : 'Not configured', inline: true });
        await interaction.reply({ embeds: [embed], components: [ticketRow, modRow, staffRow, dashboardNav()], ephemeral: true });
        return;
    }
    if (action.startsWith('rank_up_') || action.startsWith('rank_down_') || action.startsWith('rank_remove_')) {
        const [operation, roleId] = action.startsWith('rank_up_') ? ['up', action.slice('rank_up_'.length)] : action.startsWith('rank_down_') ? ['down', action.slice('rank_down_'.length)] : ['remove', action.slice('rank_remove_'.length)];
        const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
        let ranks = [];
        try {
            ranks = JSON.parse(settings?.staffHierarchy || '[]');
        }
        catch {
            ranks = [];
        }
        ranks.sort((a, b) => a.position - b.position);
        const index = ranks.findIndex(rank => rank.roleId === roleId);
        if (index < 0) {
            await interaction.reply({ content: 'That rank no longer exists. Refresh the hierarchy.', ephemeral: true });
            return;
        }
        if (operation === 'remove')
            ranks.splice(index, 1);
        else {
            const target = operation === 'up' ? index - 1 : index + 1;
            if (target < 0 || target >= ranks.length) {
                await interaction.reply({ content: 'That rank is already at the end of the hierarchy.', ephemeral: true });
                return;
            }
            [ranks[index], ranks[target]] = [ranks[target], ranks[index]];
        }
        ranks = ranks.map((rank, position) => ({ ...rank, position }));
        await client.prisma.guildSettings.upsert({ where: { guildId: interaction.guildId }, update: { staffHierarchy: JSON.stringify(ranks) }, create: { guildId: interaction.guildId, staffHierarchy: JSON.stringify(ranks) } });
        await interaction.reply({ content: operation === 'remove' ? 'Staff rank removed.' : `Rank moved ${operation === 'up' ? 'up' : 'down'}.`, ephemeral: true });
        return;
    }
    if (['form_builder', 'form_staff', 'form_partner'].includes(action)) {
        const type = action.slice('form_'.length);
        const form = cfg.appForms?.[type];
        if (!form) {
            await interaction.reply({ content: 'Application form not found.', ephemeral: true });
            return;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(DASH_RED)
            .setTitle(`📝 ${form.title}`)
            .setDescription(`${form.description || 'No description yet.'}\n\n**Status:** ${form.enabled ? '🟢 Accepting applications' : '⚪ Disabled'}  •  **Questions:** ${form.questions.length}/25`)
            .addFields({
            name: 'Form questions',
            value: form.questions.map((q, i) => `**${i + 1}.** ${q.label}\n${q.style} • ${q.required ? 'Required' : 'Optional'}`).join('\n\n').slice(0, 3900) || 'No questions yet — add your first question below.',
        })
            .setFooter({ text: 'Select a question below to edit, reorder or remove it' });
        const controls = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`dash_form_add_${type}`).setLabel('Add Question').setStyle(discord_js_1.ButtonStyle.Success), new discord_js_1.ButtonBuilder().setCustomId(`dash_form_edit_${type}`).setLabel('Edit Last Question').setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder().setCustomId(`dash_form_remove_${type}`).setLabel('Remove Last').setStyle(discord_js_1.ButtonStyle.Danger), new discord_js_1.ButtonBuilder().setCustomId(`dash_form_toggle_${type}`).setLabel(form.enabled ? 'Disable' : 'Enable').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId(`dash_form_details_${type}`).setLabel('Edit Title / Description').setStyle(discord_js_1.ButtonStyle.Secondary));
        const reorder = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`dash_form_moveup_${type}`).setLabel('Move Last Question Up').setStyle(discord_js_1.ButtonStyle.Secondary).setDisabled(form.questions.length < 2));
        const questionPicker = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.StringSelectMenuBuilder().setCustomId(`dash_form_question_${type}`).setPlaceholder('Select any question to edit, move or remove')
            .setDisabled(form.questions.length === 0)
            .addOptions(form.questions.slice(0, 25).map((q, i) => ({ label: `${i + 1}. ${q.label}`.slice(0, 100), value: String(i) }))));
        await interaction.reply({ embeds: [embed], components: [controls, reorder, questionPicker, dashboardNav()], ephemeral: true });
        return;
    }
    if (action === 'forms') {
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.StringSelectMenuBuilder().setCustomId('dash_form_type').setPlaceholder('Choose an application form').addOptions({ label: 'Builder', value: 'builder' }, { label: 'Staff', value: 'staff' }, { label: 'Partner Manager', value: 'partner' }));
        await interaction.reply({ content: 'Choose the form you want to manage:', components: [row], ephemeral: true });
        return;
    }
    if (action === 'add_category') {
        const modal = new discord_js_1.ModalBuilder().setCustomId('dash_add_category_modal').setTitle('Add Ticket Category');
        const name = new discord_js_1.TextInputBuilder().setCustomId('name').setLabel('Category name').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true).setMaxLength(80);
        const description = new discord_js_1.TextInputBuilder().setCustomId('description').setLabel('Description').setStyle(discord_js_1.TextInputStyle.Paragraph).setRequired(false).setMaxLength(300);
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(name), new discord_js_1.ActionRowBuilder().addComponents(description));
        await interaction.showModal(modal);
        return;
    }
    if (action.startsWith('form_q')) {
        const match = action.match(/^form_q(edit|up|down|remove)_([a-z]+)_(\d+)$/);
        if (!match) {
            await interaction.reply({ content: 'Invalid question action.', ephemeral: true });
            return;
        }
        const [, operation, type, rawIndex] = match;
        const index = Number(rawIndex);
        const form = cfg.appForms?.[type];
        if (!form || !Number.isInteger(index) || index < 0 || index >= form.questions.length) {
            await interaction.reply({ content: 'That question no longer exists. Reopen the form builder.', ephemeral: true });
            return;
        }
        if (operation === 'edit') {
            const q = form.questions[index];
            const modal = new discord_js_1.ModalBuilder().setCustomId(`dash_form_modal_edit_${type}_${index}`).setTitle('Edit Question');
            modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('label').setLabel('Question').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true).setMaxLength(45).setValue(q.label)), new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('style').setLabel('Answer style: short or paragraph').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true).setMaxLength(10).setValue(q.style)), new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('required').setLabel('Required? Enter yes or no').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true).setMaxLength(3).setValue(q.required ? 'yes' : 'no')));
            await interaction.showModal(modal);
            return;
        }
        if (operation === 'remove')
            form.questions.splice(index, 1);
        else {
            const target = operation === 'up' ? index - 1 : index + 1;
            if (target < 0 || target >= form.questions.length) {
                await interaction.reply({ content: 'That question cannot move further.', ephemeral: true });
                return;
            }
            [form.questions[index], form.questions[target]] = [form.questions[target], form.questions[index]];
        }
        await (0, config_1.saveDashboardConfig)(client, interaction.guildId, cfg);
        await interaction.reply({ content: operation === 'remove' ? 'Question removed.' : `Question moved ${operation === 'up' ? 'up' : 'down'}.`, ephemeral: true });
        return;
    }
    if (action.startsWith('form_add_') || action.startsWith('form_edit_') || action.startsWith('form_details_')) {
        const [, , type] = action.split('_');
        const form = cfg.appForms?.[type];
        if (!form) {
            await interaction.reply({ content: 'Application form not found.', ephemeral: true });
            return;
        }
        const editing = action.startsWith('form_edit_');
        const details = action.startsWith('form_details_');
        if (editing && !form.questions.length) {
            await interaction.reply({ content: 'There is no question to edit yet. Add one first.', ephemeral: true });
            return;
        }
        const modal = new discord_js_1.ModalBuilder()
            .setCustomId(`dash_form_modal_${details ? 'details' : editing ? 'edit' : 'add'}_${type}`)
            .setTitle(details ? 'Edit Form Details' : editing ? 'Edit Last Question' : 'Add Question');
        if (details) {
            modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('title').setLabel('Form title').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true).setMaxLength(45).setValue(form.title.slice(0, 45))), new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('description').setLabel('Form description').setStyle(discord_js_1.TextInputStyle.Paragraph).setRequired(false).setMaxLength(300).setValue(form.description.slice(0, 300))));
        }
        else {
            const q = editing ? form.questions[form.questions.length - 1] : undefined;
            modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('label').setLabel('Question').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true).setMaxLength(45).setValue(q?.label || '')), new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('style').setLabel('Answer style: short or paragraph').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true).setMaxLength(10).setValue(q?.style || 'short')), new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('required').setLabel('Required? Enter yes or no').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true).setMaxLength(3).setValue(q ? (q.required ? 'yes' : 'no') : 'yes')));
        }
        await interaction.showModal(modal);
        return;
    }
    if (action.startsWith('form_toggle_') || action.startsWith('form_remove_') || action.startsWith('form_moveup_')) {
        const type = action.split('_')[2];
        const form = cfg.appForms?.[type];
        if (!form) {
            await interaction.reply({ content: 'Application form not found.', ephemeral: true });
            return;
        }
        if (action.startsWith('form_toggle_'))
            form.enabled = !form.enabled;
        else if (action.startsWith('form_moveup_')) {
            if (form.questions.length > 1) {
                const last = form.questions.pop();
                form.questions.splice(form.questions.length - 1, 0, last);
            }
        }
        else if (form.questions.length)
            form.questions.pop();
        await (0, config_1.saveDashboardConfig)(client, interaction.guildId, cfg);
        await interaction.reply({ content: action.startsWith('form_toggle_') ? `${form.title} is now ${form.enabled ? 'enabled' : 'disabled'}.` : action.startsWith('form_moveup_') ? 'Last question moved up one position.' : 'Last question removed.', ephemeral: true });
        return;
    }
    if (action === 'tickets' || action === 'categories') {
        const cats = [...(cfg.ticketCategories || [])].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(DASH_RED)
            .setTitle('🎫 Ticket categories')
            .setDescription('Each ticket type gets its own Discord channel category automatically. Category staff, global staff and ticket managers are added and pinged when a ticket opens.')
            .addFields({
            name: `Configured categories • ${cats.length}`,
            value: cats.map(c => `**${c.name}**\n${c.description || 'No description'}\n${c.special === 'spawner' ? '👥 Staff + Spawner Team + Ticket Managers' : c.staffRoleId ? `👥 <@&${c.staffRoleId}> + global staff` : '👥 Global staff + ticket managers'}${c.categoryChannelId ? `\n📁 <#${c.categoryChannelId}>` : '\n📁 Created when first ticket opens'}`).join('\n\n').slice(0, 3900) || 'No categories yet.',
        });
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId('dash_add_category').setLabel('Add Category').setStyle(discord_js_1.ButtonStyle.Success));
        const selectable = cats.filter(c => c.special !== 'spawner').slice(0, 25);
        const components = [row];
        if (selectable.length)
            components.push(new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.StringSelectMenuBuilder().setCustomId('dash_category_staff').setPlaceholder('Choose a category to assign a staff role')
                .addOptions(selectable.map(c => ({ label: c.name.slice(0, 100), value: c.id })))));
        components.push(dashboardNav());
        await interaction.reply({ embeds: [embed], components, ephemeral: true });
        return;
    }
    await interaction.reply({ content: `Section: ${action}`, ephemeral: true });
}
async function handleDashboardSelect(interaction, client) {
    if (!canManageDashboard(interaction))
        return deny(interaction);
    const value = interaction.values[0];
    if (interaction.customId === 'dash_rank_select') {
        const roleId = value;
        const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
        let ranks = [];
        try {
            ranks = JSON.parse(settings?.staffHierarchy || '[]');
        }
        catch {
            ranks = [];
        }
        ranks.sort((a, b) => a.position - b.position);
        const index = ranks.findIndex(rank => rank.roleId === roleId);
        if (index < 0) {
            await interaction.reply({ content: 'That rank no longer exists. Refresh the hierarchy.', ephemeral: true });
            return;
        }
        const controls = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`dash_rank_up_${roleId}`).setLabel('Move up').setStyle(discord_js_1.ButtonStyle.Secondary).setDisabled(index === 0), new discord_js_1.ButtonBuilder().setCustomId(`dash_rank_down_${roleId}`).setLabel('Move down').setStyle(discord_js_1.ButtonStyle.Secondary).setDisabled(index === ranks.length - 1), new discord_js_1.ButtonBuilder().setCustomId(`dash_rank_remove_${roleId}`).setLabel('Remove').setStyle(discord_js_1.ButtonStyle.Danger));
        await interaction.reply({ content: `Selected **${ranks[index].name}** — <@&${roleId}>`, components: [controls], ephemeral: true });
        return;
    }
    if (interaction.customId.startsWith('dash_form_question_')) {
        const type = interaction.customId.slice('dash_form_question_'.length);
        const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
        const form = cfg.appForms?.[type];
        const index = Number(value);
        if (!form || !Number.isInteger(index) || index < 0 || index >= form.questions.length) {
            await interaction.reply({ content: 'That question no longer exists. Reopen the form builder.', ephemeral: true });
            return;
        }
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`dash_form_qedit_${type}_${index}`).setLabel('Edit').setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder().setCustomId(`dash_form_qup_${type}_${index}`).setLabel('Move Up').setStyle(discord_js_1.ButtonStyle.Secondary).setDisabled(index === 0), new discord_js_1.ButtonBuilder().setCustomId(`dash_form_qdown_${type}_${index}`).setLabel('Move Down').setStyle(discord_js_1.ButtonStyle.Secondary).setDisabled(index === form.questions.length - 1), new discord_js_1.ButtonBuilder().setCustomId(`dash_form_qremove_${type}_${index}`).setLabel('Remove').setStyle(discord_js_1.ButtonStyle.Danger));
        await interaction.reply({ content: `Selected question ${index + 1}: **${form.questions[index].label}**`, components: [row], ephemeral: true });
        return;
    }
    if (interaction.customId === 'dash_category_staff') {
        const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
        const category = cfg.ticketCategories?.find(c => c.id === value);
        if (!category || category.special === 'spawner') {
            await interaction.reply({ content: 'That category cannot be configured here.', ephemeral: true });
            return;
        }
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.RoleSelectMenuBuilder().setCustomId(`dash_set_category_role_${value}`).setPlaceholder('Select this category’s staff role').setMinValues(1).setMaxValues(1));
        await interaction.reply({ content: `Choose the staff role for **${category.name}**:`, components: [row], ephemeral: true });
        return;
    }
    if (interaction.customId === 'dash_form_type') {
        interaction.customId = `dash_form_${value}`;
        await handleDashboardButton(interaction, client);
        return;
    }
    interaction.customId = `dash_${value}`;
    await handleDashboardButton(interaction, client);
}
async function handleDashboardRoleSelect(interaction, client) {
    if (!canManageDashboard(interaction))
        return deny(interaction);
    const roleId = interaction.values[0];
    const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
    const id = interaction.customId;
    if (id === 'dash_set_staff') {
        cfg.staffRoleId = roleId;
        await client.prisma.guildSettings.upsert({ where: { guildId: interaction.guildId }, update: { staffRoleId: roleId }, create: { guildId: interaction.guildId, staffRoleId: roleId } });
    }
    else if (id === 'dash_set_spawner')
        cfg.spawnerRoleId = roleId;
    else if (id === 'dash_set_ticketmgr')
        cfg.ticketManagerRoleId = roleId;
    else if (id.startsWith('dash_set_category_role_')) {
        const categoryId = id.slice('dash_set_category_role_'.length);
        const category = cfg.ticketCategories?.find(c => c.id === categoryId);
        if (!category || category.special === 'spawner') {
            await interaction.reply({ content: 'That category cannot be configured here.', ephemeral: true });
            return;
        }
        category.staffRoleId = roleId;
    }
    else if (id === 'dash_rank_role') {
        let ranks = [];
        const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
        try {
            ranks = JSON.parse(settings?.staffHierarchy || '[]');
        }
        catch {
            ranks = [];
        }
        if (ranks.some(rank => rank.roleId === roleId)) {
            await interaction.reply({ content: 'That role is already in the staff hierarchy.', ephemeral: true });
            return;
        }
        const modal = new discord_js_1.ModalBuilder().setCustomId(`dash_rank_name_${roleId}`).setTitle('Name this staff rank');
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.TextInputBuilder().setCustomId('rank_name').setLabel('Rank name').setStyle(discord_js_1.TextInputStyle.Short).setRequired(true).setMaxLength(40)));
        await interaction.showModal(modal);
        return;
    }
    else if (id === 'dash_set_staffrole') {
        cfg.staffRoleId = roleId;
        await client.prisma.guildSettings.upsert({ where: { guildId: interaction.guildId }, update: { staffRoleId: roleId }, create: { guildId: interaction.guildId, staffRoleId: roleId } });
    }
    else if (id === 'dash_set_highstaff') {
        await client.prisma.guildSettings.upsert({ where: { guildId: interaction.guildId }, update: { highStaffRoleId: roleId }, create: { guildId: interaction.guildId, highStaffRoleId: roleId } });
    }
    else if (id === 'dash_set_builder_rev')
        cfg.builderReviewerRoleId = roleId;
    else if (id === 'dash_set_staff_rev')
        cfg.staffReviewerRoleId = roleId;
    else if (id === 'dash_set_partner_rev')
        cfg.partnerReviewerRoleId = roleId;
    await (0, config_1.saveDashboardConfig)(client, interaction.guildId, cfg);
    await interaction.reply({ content: `Role updated: <@&${roleId}>`, ephemeral: true });
}
async function handleDashboardChannelSelect(interaction, client) {
    if (!canManageDashboard(interaction))
        return deny(interaction);
    const channelId = interaction.values[0];
    const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
    const id = interaction.customId;
    if (id === 'dash_set_appchannel')
        cfg.appReviewChannelId = channelId;
    else if (id === 'dash_set_ticketlog')
        cfg.ticketLogChannelId = channelId;
    else if (id === 'dash_set_welcomechannel') {
        await client.prisma.guild.upsert({ where: { id: interaction.guildId }, update: { welcomeChannelId: channelId }, create: { id: interaction.guildId, name: interaction.guild?.name, welcomeChannelId: channelId } });
    }
    else if (id === 'dash_set_goodbyechannel') {
        await client.prisma.guild.upsert({ where: { id: interaction.guildId }, update: { goodbyeChannelId: channelId }, create: { id: interaction.guildId, name: interaction.guild?.name, goodbyeChannelId: channelId } });
    }
    else if (id === 'dash_set_modlog') {
        await client.prisma.guild.upsert({ where: { id: interaction.guildId }, update: { modLogChannelId: channelId }, create: { id: interaction.guildId, name: interaction.guild?.name, modLogChannelId: channelId } });
    }
    else if (id === 'dash_set_stafflog') {
        await client.prisma.guildSettings.upsert({ where: { guildId: interaction.guildId }, update: { staffLogChannelId: channelId }, create: { guildId: interaction.guildId, staffLogChannelId: channelId } });
    }
    else if (id === 'dash_set_staffcheck') {
        await client.prisma.guildSettings.upsert({ where: { guildId: interaction.guildId }, update: { staffCheckChannelId: channelId }, create: { guildId: interaction.guildId, staffCheckChannelId: channelId } });
    }
    await (0, config_1.saveDashboardConfig)(client, interaction.guildId, cfg);
    await interaction.reply({ content: `Channel updated: <#${channelId}>`, ephemeral: true });
}
async function handleDashboardModal(interaction, client) {
    if (!canManageDashboard(interaction))
        return deny(interaction);
    if (interaction.customId.startsWith('dash_rank_name_')) {
        const roleId = interaction.customId.slice('dash_rank_name_'.length);
        const name = interaction.fields.getTextInputValue('rank_name').trim();
        if (!name) {
            await interaction.reply({ content: 'Enter a rank name.', ephemeral: true });
            return;
        }
        const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
        let ranks = [];
        try {
            ranks = JSON.parse(settings?.staffHierarchy || '[]');
        }
        catch {
            ranks = [];
        }
        if (ranks.some(rank => rank.roleId === roleId)) {
            await interaction.reply({ content: 'That role is already in the hierarchy.', ephemeral: true });
            return;
        }
        if (ranks.length >= 25) {
            await interaction.reply({ content: 'The hierarchy is limited to 25 ranks.', ephemeral: true });
            return;
        }
        ranks.push({ name, roleId, position: ranks.length });
        await client.prisma.guildSettings.upsert({ where: { guildId: interaction.guildId }, update: { staffHierarchy: JSON.stringify(ranks) }, create: { guildId: interaction.guildId, staffHierarchy: JSON.stringify(ranks) } });
        await interaction.reply({ content: `Added **${name}** to the staff hierarchy.`, ephemeral: true });
        return;
    }
    if (interaction.customId === 'dash_welcome_message_modal') {
        const welcomeMessage = interaction.fields.getTextInputValue('welcome_message').trim() || null;
        const goodbyeMessage = interaction.fields.getTextInputValue('goodbye_message').trim() || null;
        await client.prisma.guildSettings.upsert({
            where: { guildId: interaction.guildId },
            update: { welcomeMessage, goodbyeMessage },
            create: { guildId: interaction.guildId, welcomeMessage, goodbyeMessage },
        });
        await interaction.reply({ content: 'Welcome and goodbye messages saved for this server.', ephemeral: true });
        return;
    }
    if (interaction.customId.startsWith('dash_form_modal_')) {
        const [, , , mode, type, rawIndex] = interaction.customId.split('_');
        const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
        const form = cfg.appForms?.[type];
        if (!form) {
            await interaction.reply({ content: 'Application form not found.', ephemeral: true });
            return;
        }
        if (mode === 'details') {
            form.title = interaction.fields.getTextInputValue('title').trim().slice(0, 45);
            form.description = interaction.fields.getTextInputValue('description').trim().slice(0, 300);
        }
        else {
            const label = interaction.fields.getTextInputValue('label').trim();
            const style = interaction.fields.getTextInputValue('style').trim().toLowerCase();
            const required = interaction.fields.getTextInputValue('required').trim().toLowerCase();
            if (!label || !['short', 'paragraph'].includes(style) || !['yes', 'no'].includes(required)) {
                await interaction.reply({ content: 'Invalid values. Style must be short or paragraph, and required must be yes or no.', ephemeral: true });
                return;
            }
            const question = { label, style: style, required: required === 'yes' };
            if (mode === 'edit') {
                if (!form.questions.length) {
                    await interaction.reply({ content: 'There is no question to edit.', ephemeral: true });
                    return;
                }
                const index = rawIndex === undefined ? form.questions.length - 1 : Number(rawIndex);
                if (!Number.isInteger(index) || index < 0 || index >= form.questions.length) {
                    await interaction.reply({ content: 'That question no longer exists. Reopen the form builder.', ephemeral: true });
                    return;
                }
                form.questions[index] = question;
            }
            else {
                if (form.questions.length >= 25) {
                    await interaction.reply({ content: 'Discord application forms are limited to 25 questions.', ephemeral: true });
                    return;
                }
                form.questions.push(question);
            }
        }
        await (0, config_1.saveDashboardConfig)(client, interaction.guildId, cfg);
        await interaction.reply({ content: 'Application form saved. Reopen /dashboard → Application Form Builder to see the changes.', ephemeral: true });
        return;
    }
    if (interaction.customId === 'dash_add_category_modal') {
        const name = interaction.fields.getTextInputValue('name').trim();
        const description = interaction.fields.getTextInputValue('description').trim();
        const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
        cfg.ticketCategories = cfg.ticketCategories || [];
        if (cfg.ticketCategories.length >= 25) {
            await interaction.reply({ content: 'Discord ticket panels support a maximum of 25 categories. Remove an unused category before adding another.', ephemeral: true });
            return;
        }
        if (cfg.ticketCategories.some(category => category.name.toLowerCase() === name.toLowerCase())) {
            await interaction.reply({ content: 'A ticket category with that name already exists.', ephemeral: true });
            return;
        }
        const baseId = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16) || 'category';
        let id = baseId;
        let suffix = 2;
        while (cfg.ticketCategories.some(category => category.id === id)) {
            id = `${baseId.slice(0, 16 - String(suffix).length)}${suffix++}`;
        }
        cfg.ticketCategories.push({ id, name, description });
        await (0, config_1.saveDashboardConfig)(client, interaction.guildId, cfg);
        await interaction.reply({ content: `Category "${name}" added.`, ephemeral: true });
        return;
    }
    await interaction.reply({ content: 'Saved.', ephemeral: true });
}
//# sourceMappingURL=handler.js.map