"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleApplicationButton = handleApplicationButton;
exports.handleApplicationModal = handleApplicationModal;
exports.handleApplicationSelect = handleApplicationSelect;
const discord_js_1 = require("discord.js");
const constants_1 = require("../../constants");
const config_1 = require("../dashboard/config");
const drafts = new Map();
const VALID_TYPES = ['builder', 'staff', 'partner'];
function reviewerRoleFor(type, cfg) {
    if (type === 'builder')
        return cfg.builderReviewerRoleId;
    if (type === 'staff')
        return cfg.staffReviewerRoleId;
    if (type === 'partner')
        return cfg.partnerReviewerRoleId;
    return undefined;
}
function reviewerHasAccess(interaction, roleId) {
    if ((0, constants_1.isOwner)(interaction.user.id))
        return true;
    if (!roleId || !interaction.member || !('roles' in interaction.member))
        return false;
    const roles = interaction.member.roles;
    return Array.isArray(roles) ? roles.includes(roleId) : roles.cache.has(roleId);
}
async function showQuestionBatch(interaction, draft, token) {
    const start = draft.nextIndex;
    const questions = draft.form.questions.slice(start, start + 5);
    if (!questions.length) {
        await interaction.reply({ content: 'This form has no questions configured.', ephemeral: true });
        return;
    }
    const modal = new discord_js_1.ModalBuilder()
        .setCustomId(`app_modal_${token}_${start}`)
        .setTitle(draft.form.title.slice(0, 45));
    questions.forEach((question, offset) => {
        const index = start + offset;
        const input = new discord_js_1.TextInputBuilder()
            .setCustomId(`q${index}`)
            .setLabel(question.label.slice(0, 45))
            .setStyle(question.style === 'paragraph' ? discord_js_1.TextInputStyle.Paragraph : discord_js_1.TextInputStyle.Short)
            .setRequired(question.required);
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(input));
    });
    await interaction.showModal(modal);
}
async function publishApplication(interaction, client, draft) {
    const app = await client.prisma.application.update({
        where: { id: draft.appId },
        data: { answers: JSON.stringify(draft.answers), status: 'pending', reviewNotes: null },
    });
    const cfg = await (0, config_1.getDashboardConfig)(client, draft.guildId);
    let reviewPosted = false;
    if (cfg.appReviewChannelId) {
        const channel = await interaction.guild?.channels.fetch(cfg.appReviewChannelId).catch(() => null);
        if (channel && channel.isTextBased() && 'send' in channel) {
            const roleId = reviewerRoleFor(draft.type, cfg);
            const fields = Object.entries(draft.answers).slice(0, 25).map(([question, answer]) => ({
                name: question.slice(0, 256),
                value: (answer || '(No answer)').slice(0, 1024),
            }));
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle(`${draft.form.title} — ${app.id}`.slice(0, 256))
                .setDescription(`Applicant: <@${draft.userId}>\nType: ${draft.type}\nSubmitted: <t:${Math.floor(Date.now() / 1000)}:f>`)
                .addFields(fields)
                .setColor(0xff0000)
                .setFooter({ text: `Application ID: ${app.id}` });
            const controls = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`app_approve_${app.id}`).setLabel('Approve').setStyle(discord_js_1.ButtonStyle.Success), new discord_js_1.ButtonBuilder().setCustomId(`app_reject_${app.id}`).setLabel('Reject').setStyle(discord_js_1.ButtonStyle.Danger), new discord_js_1.ButtonBuilder().setCustomId(`app_info_${app.id}`).setLabel('Request Info').setStyle(discord_js_1.ButtonStyle.Secondary));
            await channel.send({
                content: roleId ? `<@&${roleId}>` : 'New application submitted — no reviewer role is configured.',
                embeds: [embed],
                components: [controls],
                allowedMentions: { roles: roleId ? [roleId] : [] },
            });
            reviewPosted = true;
        }
    }
    await interaction.reply({
        content: reviewPosted
            ? `Application submitted successfully! Your application ID is ${app.id}.`
            : `Your application was saved (ID: ${app.id}), but the review channel is not configured or unavailable. Please contact the server team.`,
        ephemeral: true,
    });
}
async function handleApplicationButton(interaction, client) {
    const parts = interaction.customId.split('_');
    const action = parts[1] === 'review' ? parts[2] : parts[1];
    if (action === 'continue') {
        const token = parts[2];
        let draft = drafts.get(token);
        if (!draft) {
            const saved = await client.prisma.application.findUnique({ where: { id: token } });
            if (saved && saved.status === 'draft' && saved.userId === interaction.user.id && saved.guildId === interaction.guildId) {
                try {
                    const meta = JSON.parse(saved.reviewNotes || '{}');
                    const form = meta.form;
                    if (form?.questions && Number.isInteger(meta.nextIndex)) {
                        draft = { appId: saved.id, guildId: saved.guildId, userId: saved.userId, type: saved.type, form, answers: JSON.parse(saved.answers || '{}'), nextIndex: meta.nextIndex, createdAt: meta.createdAt || Date.now() };
                        drafts.set(token, draft);
                    }
                }
                catch { }
            }
        }
        if (!draft || draft.userId !== interaction.user.id || draft.guildId !== interaction.guildId) {
            await interaction.reply({ content: 'This application session has expired. Please start again.', ephemeral: true });
            return;
        }
        if (Date.now() - draft.createdAt > 30 * 60 * 1000) {
            drafts.delete(token);
            await interaction.reply({ content: 'This application session has expired. Please start again.', ephemeral: true });
            return;
        }
        await showQuestionBatch(interaction, draft, token);
        return;
    }
    if (action === 'start') {
        const type = parts[2];
        if (!VALID_TYPES.includes(type)) {
            await interaction.reply({ content: 'Unknown application type.', ephemeral: true });
            return;
        }
        const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
        const form = cfg.appForms?.[type];
        if (!form || !form.enabled) {
            await interaction.reply({ content: 'This application type is currently disabled.', ephemeral: true });
            return;
        }
        const pending = await client.prisma.application.findFirst({
            where: { guildId: interaction.guildId, userId: interaction.user.id, type, status: { in: ['pending', 'reviewing'] } },
        });
        if (pending) {
            await interaction.reply({ content: 'You already have an application awaiting review for this type.', ephemeral: true });
            return;
        }
        if (!form.questions.length) {
            await interaction.reply({ content: 'This application form has no questions configured yet. Please contact the server owner.', ephemeral: true });
            return;
        }
        const createdAt = Date.now();
        const savedDraft = await client.prisma.application.create({
            data: {
                guildId: interaction.guildId,
                formId: `${interaction.guildId}_${type}`,
                userId: interaction.user.id,
                answers: '{}',
                status: 'draft',
                type,
                reviewNotes: JSON.stringify({ form, nextIndex: 0, createdAt }),
            },
        });
        const draft = {
            appId: savedDraft.id,
            guildId: interaction.guildId,
            userId: interaction.user.id,
            type,
            form,
            answers: {},
            nextIndex: 0,
            createdAt,
        };
        drafts.set(savedDraft.id, draft);
        await showQuestionBatch(interaction, draft, savedDraft.id);
        return;
    }
    if (action === 'approve' || action === 'reject' || action === 'info') {
        const appId = (parts[1] === 'review' ? parts.slice(3) : parts.slice(2)).join('_');
        const app = await client.prisma.application.findUnique({ where: { id: appId } });
        if (!app) {
            await interaction.reply({ content: 'Application not found.', ephemeral: true });
            return;
        }
        if (interaction.guildId !== app.guildId) {
            await interaction.reply({ content: 'This application belongs to a different server.', ephemeral: true });
            return;
        }
        const cfg = await (0, config_1.getDashboardConfig)(client, app.guildId);
        if (!(reviewerHasAccess(interaction, reviewerRoleFor(app.type, cfg)))) {
            await interaction.reply({ content: 'You are not authorised to review this application.', ephemeral: true });
            return;
        }
        if (app.status !== 'pending' && app.status !== 'reviewing') {
            await interaction.reply({ content: 'This application has already been decided.', ephemeral: true });
            return;
        }
        if (action === 'info') {
            const modal = new discord_js_1.ModalBuilder().setCustomId(`app_info_modal_${appId}`).setTitle('Request More Information');
            const input = new discord_js_1.TextInputBuilder().setCustomId('note').setLabel('What information is needed?').setStyle(discord_js_1.TextInputStyle.Paragraph).setRequired(true).setMaxLength(1000);
            modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(input));
            await interaction.showModal(modal);
            return;
        }
        const newStatus = action === 'approve' ? 'accepted' : 'rejected';
        const decision = await client.prisma.application.updateMany({
            where: { id: appId, guildId: app.guildId, status: { in: ['pending', 'reviewing'] } },
            data: { status: newStatus, reviewedBy: interaction.user.id, reviewedAt: new Date() },
        });
        if (!decision.count) {
            await interaction.reply({ content: 'This application has already been decided.', ephemeral: true });
            return;
        }
        await interaction.update({ content: `Application ${newStatus} by <@${interaction.user.id}>.`, components: [], embeds: interaction.message.embeds });
        try {
            const user = await client.users.fetch(app.userId);
            await user.send(`Your ${app.type} application in **${interaction.guild?.name || 'the server'}** was ${newStatus}.`).catch(() => { });
        }
        catch { }
        return;
    }
}
async function handleApplicationModal(interaction, client) {
    if (interaction.customId.startsWith('app_info_modal_')) {
        const appId = interaction.customId.slice('app_info_modal_'.length);
        const note = interaction.fields.getTextInputValue('note').trim();
        const app = await client.prisma.application.findUnique({ where: { id: appId } });
        if (!app) {
            await interaction.reply({ content: 'Application not found.', ephemeral: true });
            return;
        }
        if (interaction.guildId !== app.guildId) {
            await interaction.reply({ content: 'This application belongs to a different server.', ephemeral: true });
            return;
        }
        const cfg = await (0, config_1.getDashboardConfig)(client, app.guildId);
        const roleId = reviewerRoleFor(app.type, cfg);
        const authorised = reviewerHasAccess(interaction, roleId);
        if (!authorised || (app.status !== 'pending' && app.status !== 'reviewing')) {
            await interaction.reply({ content: 'You cannot update this application.', ephemeral: true });
            return;
        }
        const changed = await client.prisma.application.updateMany({
            where: { id: appId, guildId: app.guildId, status: { in: ['pending', 'reviewing'] } },
            data: { moreInfo: note, status: 'reviewing', reviewedBy: interaction.user.id },
        });
        if (!changed.count) {
            await interaction.reply({ content: 'This application has already been decided.', ephemeral: true });
            return;
        }
        await interaction.reply({ content: 'More information requested and sent to the applicant.', ephemeral: true });
        try {
            const user = await client.users.fetch(app.userId);
            await user.send(`A reviewer requested more information for your ${app.type} application:\n\n${note}`).catch(() => { });
        }
        catch { }
        return;
    }
    if (interaction.customId.startsWith('app_modal_')) {
        const parts = interaction.customId.split('_');
        const token = parts[2];
        const startIndex = Number(parts[3] || 0);
        let draft = drafts.get(token);
        if (!draft) {
            const saved = await client.prisma.application.findUnique({ where: { id: token } });
            if (saved && saved.status === 'draft' && saved.userId === interaction.user.id && saved.guildId === interaction.guildId) {
                try {
                    const meta = JSON.parse(saved.reviewNotes || '{}');
                    const form = meta.form;
                    if (form?.questions && Number.isInteger(meta.nextIndex)) {
                        draft = { appId: saved.id, guildId: saved.guildId, userId: saved.userId, type: saved.type, form, answers: JSON.parse(saved.answers || '{}'), nextIndex: meta.nextIndex, createdAt: meta.createdAt || Date.now() };
                        drafts.set(token, draft);
                    }
                }
                catch { }
            }
        }
        if (!draft || draft.userId !== interaction.user.id || draft.guildId !== interaction.guildId || !Number.isInteger(startIndex)) {
            await interaction.reply({ content: 'This application session has expired. Please start again.', ephemeral: true });
            return;
        }
        if (Date.now() - draft.createdAt > 30 * 60 * 1000 || startIndex !== draft.nextIndex) {
            drafts.delete(token);
            await interaction.reply({ content: 'This application session has expired. Please start again.', ephemeral: true });
            return;
        }
        const batchEnd = Math.min(startIndex + 5, draft.form.questions.length);
        for (let i = startIndex; i < batchEnd; i++) {
            const question = draft.form.questions[i];
            let answer = '';
            try {
                answer = interaction.fields.getTextInputValue(`q${i}`).trim();
            }
            catch { }
            if (question.required && !answer) {
                await interaction.reply({ content: `Please answer the required question: **${question.label}**. Restart the application to try again.`, ephemeral: true });
                drafts.delete(token);
                return;
            }
            draft.answers[`${i + 1}. ${question.label}`] = answer;
        }
        draft.nextIndex = batchEnd;
        await client.prisma.application.update({
            where: { id: draft.appId },
            data: { answers: JSON.stringify(draft.answers), reviewNotes: JSON.stringify({ form: draft.form, nextIndex: draft.nextIndex, createdAt: draft.createdAt }) },
        });
        if (batchEnd < draft.form.questions.length) {
            const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`app_continue_${token}`).setLabel(`Continue (${batchEnd + 1}/${draft.form.questions.length})`).setStyle(discord_js_1.ButtonStyle.Primary));
            await interaction.reply({
                content: `Your answers have been saved. Continue to the next section (${batchEnd + 1}–${Math.min(batchEnd + 5, draft.form.questions.length)} of ${draft.form.questions.length}).`,
                components: [row],
                ephemeral: true,
            });
            return;
        }
        drafts.delete(token);
        await publishApplication(interaction, client, draft);
        return;
    }
    await interaction.reply({ content: 'Unknown application form action.', ephemeral: true });
}
async function handleApplicationSelect(interaction, client) {
    const type = interaction.values[0];
    if (!VALID_TYPES.includes(type)) {
        await interaction.reply({ content: 'Unknown application type.', ephemeral: true });
        return;
    }
    const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
    const form = cfg.appForms?.[type];
    if (!form || !form.enabled) {
        await interaction.reply({ content: 'This application type is currently disabled.', ephemeral: true });
        return;
    }
    const pending = await client.prisma.application.findFirst({
        where: { guildId: interaction.guildId, userId: interaction.user.id, type, status: { in: ['pending', 'reviewing'] } },
    });
    if (pending) {
        await interaction.reply({ content: 'You already have an application awaiting review for this type.', ephemeral: true });
        return;
    }
    if (!form.questions.length) {
        await interaction.reply({ content: 'This application form has no questions configured yet.', ephemeral: true });
        return;
    }
    const createdAt = Date.now();
    const savedDraft = await client.prisma.application.create({
        data: { guildId: interaction.guildId, formId: `${interaction.guildId}_${type}`, userId: interaction.user.id, answers: '{}', status: 'draft', type, reviewNotes: JSON.stringify({ form, nextIndex: 0, createdAt }) },
    });
    const draft = { appId: savedDraft.id, guildId: interaction.guildId, userId: interaction.user.id, type: type, form, answers: {}, nextIndex: 0, createdAt };
    drafts.set(savedDraft.id, draft);
    await showQuestionBatch(interaction, draft, savedDraft.id);
}
//# sourceMappingURL=handler.js.map