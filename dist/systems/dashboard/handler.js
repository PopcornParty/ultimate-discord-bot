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
function dashboardNav() {
    return new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId('dash_tickets').setLabel('Tickets').setEmoji('🎫').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_roles').setLabel('Roles').setEmoji('🛡️').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_apps').setLabel('Applications').setEmoji('📝').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_logs').setLabel('Logs').setEmoji('📁').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_overview').setLabel('Overview').setEmoji('📊').setStyle(discord_js_1.ButtonStyle.Primary));
}
function deny(interaction) {
    return interaction.reply({ content: 'Only the bot owner can use dashboard controls.', ephemeral: true });
}
async function handleDashboardButton(interaction, client) {
    if (!(0, constants_1.isOwner)(interaction.user.id))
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
        await interaction.reply({ embeds: [embed], components: [dashboardNav()], ephemeral: true });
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
        const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ChannelSelectMenuBuilder().setCustomId('dash_set_ticketlog').setPlaceholder('Ticket log / transcript channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setMinValues(1).setMaxValues(1));
        const embed = new discord_js_1.EmbedBuilder().setColor(DASH_RED).setTitle('📁 Ticket logs & transcripts').setDescription('Choose the private staff channel where ticket activity and transcript records should be sent.').addFields({ name: 'Current channel', value: cfg.ticketLogChannelId ? `<#${cfg.ticketLogChannelId}>` : 'Not configured' });
        await interaction.reply({ embeds: [embed], components: [row, dashboardNav()], ephemeral: true });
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
    if (!(0, constants_1.isOwner)(interaction.user.id))
        return deny(interaction);
    const value = interaction.values[0];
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
    if (!(0, constants_1.isOwner)(interaction.user.id))
        return deny(interaction);
    const roleId = interaction.values[0];
    const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
    const id = interaction.customId;
    if (id === 'dash_set_staff')
        cfg.staffRoleId = roleId;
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
    if (!(0, constants_1.isOwner)(interaction.user.id))
        return deny(interaction);
    const channelId = interaction.values[0];
    const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
    const id = interaction.customId;
    if (id === 'dash_set_appchannel')
        cfg.appReviewChannelId = channelId;
    else if (id === 'dash_set_ticketlog')
        cfg.ticketLogChannelId = channelId;
    await (0, config_1.saveDashboardConfig)(client, interaction.guildId, cfg);
    await interaction.reply({ content: `Channel updated: <#${channelId}>`, ephemeral: true });
}
async function handleDashboardModal(interaction, client) {
    if (!(0, constants_1.isOwner)(interaction.user.id))
        return deny(interaction);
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