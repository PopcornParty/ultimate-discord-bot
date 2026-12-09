"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleApplicationButton = handleApplicationButton;
exports.handleApplicationModal = handleApplicationModal;
exports.handleApplicationReview = handleApplicationReview;
const discord_js_1 = require("discord.js");
async function handleApplicationButton(interaction, client) {
    const formId = interaction.customId.slice('app_apply_'.length);
    const form = await client.prisma.applicationForm.findUnique({ where: { id: formId } });
    if (!form || !form.enabled || form.guildId !== interaction.guildId)
        return interaction.reply({ content: 'This application form is unavailable.', ephemeral: true });
    const questions = JSON.parse(form.questions || '[]');
    if (!questions.length || questions.length > 5)
        return interaction.reply({ content: 'This form is not configured correctly. Ask an administrator to check it.', ephemeral: true });
    const modal = new discord_js_1.ModalBuilder().setCustomId(`app_modal_${formId}`).setTitle(form.name.slice(0, 45));
    questions.forEach((q, i) => {
        const input = new discord_js_1.TextInputBuilder().setCustomId(`q${i}`).setLabel(String(q.label || `Question ${i + 1}`).slice(0, 45)).setStyle(q.style === 'SHORT' ? discord_js_1.TextInputStyle.Short : discord_js_1.TextInputStyle.Paragraph).setRequired(q.required !== false).setMaxLength(600);
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(input));
    });
    await interaction.showModal(modal);
}
async function handleApplicationModal(interaction, client) {
    const formId = interaction.customId.slice('app_modal_'.length);
    const form = await client.prisma.applicationForm.findUnique({ where: { id: formId } });
    if (!form || !form.enabled || form.guildId !== interaction.guildId)
        return interaction.reply({ content: 'This form is no longer available.', ephemeral: true });
    const questions = JSON.parse(form.questions || '[]');
    const answers = {};
    questions.forEach((q, i) => { answers[q.label || `Question ${i + 1}`] = interaction.fields.getTextInputValue(`q${i}`) || '(not answered)'; });
    if (!form.reviewChannelId)
        return interaction.reply({ content: 'This application has no review channel configured. Please contact a server administrator.', ephemeral: true });
    const channel = await interaction.guild.channels.fetch(form.reviewChannelId).catch(() => null);
    if (!channel?.isTextBased() || !('send' in channel))
        return interaction.reply({ content: 'The configured application review channel is unavailable. Please contact a server administrator.', ephemeral: true });
    const application = await client.prisma.application.create({ data: { guildId: interaction.guildId, formId, userId: interaction.user.id, answers: JSON.stringify(answers), status: 'pending' } });
    const embed = new discord_js_1.EmbedBuilder().setTitle(`Application: ${form.name}`).setDescription(`Applicant: <@${interaction.user.id}> (\`${interaction.user.id}\`)\nApplication ID: \`${application.id}\`\n\n${Object.entries(answers).map(([q, a]) => `**${q}**\n${a}`).join('\n\n')}`).setColor(0xe53935).setTimestamp();
    const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`app_review_accept_${application.id}`).setLabel('Accept').setStyle(discord_js_1.ButtonStyle.Success), new discord_js_1.ButtonBuilder().setCustomId(`app_review_deny_${application.id}`).setLabel('Deny').setStyle(discord_js_1.ButtonStyle.Danger));
    await channel.send({ embeds: [embed], components: [row] });
    await interaction.reply({ content: 'Your application has been submitted and sent to the review team.', ephemeral: true });
}
async function handleApplicationReview(interaction, client) {
    const [, , decision, applicationId] = interaction.customId.split('_');
    const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
    const reviewer = await interaction.guild.members.fetch(interaction.user.id);
    if (!settings?.highStaffRoleId || !reviewer.roles.cache.has(settings.highStaffRoleId))
        return interaction.reply({ content: 'Only configured High Staff can review applications.', ephemeral: true });
    const app = await client.prisma.application.findUnique({ where: { id: applicationId }, include: { form: true } });
    if (!app || app.guildId !== interaction.guildId || app.status !== 'pending')
        return interaction.reply({ content: 'This application has already been reviewed or no longer exists.', ephemeral: true });
    if (decision !== 'accept' && decision !== 'deny')
        return interaction.reply({ content: 'Invalid review action.', ephemeral: true });
    let roleId = null;
    if (decision === 'accept') {
        let hierarchy = [];
        try {
            hierarchy = JSON.parse(settings.staffHierarchy || '[]');
        }
        catch { }
        hierarchy = hierarchy.filter(r => r.roleId).sort((a, b) => a.position - b.position);
        roleId = hierarchy[0]?.roleId || settings.staffRoleId;
        if (!roleId)
            return interaction.reply({ content: 'No lowest staff rank is configured. Set up the staff hierarchy first.', ephemeral: true });
        const role = await interaction.guild.roles.fetch(roleId).catch(() => null);
        const botMember = await interaction.guild.members.fetchMe();
        if (!role || !botMember.permissions.has('ManageRoles') || role.position >= botMember.roles.highest.position)
            return interaction.reply({ content: 'The bot cannot assign the configured starting role. Check Manage Roles and move the bot role above the staff role.', ephemeral: true });
        const member = await interaction.guild.members.fetch(app.userId).catch(() => null);
        if (!member)
            return interaction.reply({ content: 'The applicant is no longer in this server. No role was assigned.', ephemeral: true });
    }
    const nextStatus = decision === 'accept' ? 'accepted' : 'denied';
    const claimed = await client.prisma.application.updateMany({ where: { id: app.id, status: 'pending' }, data: { status: nextStatus, reviewerId: interaction.user.id } });
    if (claimed.count !== 1)
        return interaction.reply({ content: 'Another reviewer has already processed this application.', ephemeral: true });
    if (decision === 'accept' && roleId) {
        try {
            const member = await interaction.guild.members.fetch(app.userId);
            await member.roles.add(roleId, `Application accepted by ${interaction.user.tag}`);
        }
        catch (error) {
            await client.prisma.application.update({ where: { id: app.id }, data: { status: 'pending', reviewerId: null } });
            console.error('Failed to assign staff role after application acceptance:', error);
            return interaction.reply({ content: 'Could not assign the staff role, so the application was returned to pending. Check bot role permissions.', ephemeral: true });
        }
    }
    await interaction.update({ content: `Reviewed by <@${interaction.user.id}> — **${decision === 'accept' ? 'ACCEPTED' : 'DENIED'}**`, embeds: interaction.message.embeds, components: [] });
    const applicant = await client.users.fetch(app.userId).catch(() => null);
    if (applicant)
        await applicant.send(`Your ${app.form.name} application in **${interaction.guild.name}** was ${decision === 'accept' ? 'accepted' : 'not accepted'}.`).catch(() => { });
}
//# sourceMappingURL=handler.js.map