import {
  ButtonInteraction,
  ModalSubmitInteraction,
  StringSelectMenuInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';
import { randomUUID } from 'crypto';
import { UltimateClient } from '../../client';
import { isOwner } from '../../constants';
import { getDashboardConfig, AppFormConfig } from '../dashboard/config';

type AppType = 'builder' | 'staff' | 'partner';
interface ApplicationDraft {
  appId: string;
  guildId: string;
  userId: string;
  type: AppType;
  form: AppFormConfig;
  answers: Record<string, string>;
  nextIndex: number;
  createdAt: number;
}
const drafts = new Map<string, ApplicationDraft>();
const VALID_TYPES: AppType[] = ['builder', 'staff', 'partner'];

function reviewerRoleFor(type: string, cfg: Awaited<ReturnType<typeof getDashboardConfig>>) {
  if (type === 'builder') return cfg.builderReviewerRoleId;
  if (type === 'staff') return cfg.staffReviewerRoleId;
  if (type === 'partner') return cfg.partnerReviewerRoleId;
  return undefined;
}

function reviewerHasAccess(interaction: ButtonInteraction, roleId?: string) {
  if (isOwner(interaction.user.id)) return true;
  if (!roleId || !interaction.member || !('roles' in interaction.member)) return false;
  return Boolean((interaction.member.roles as any).cache?.has(roleId));
}

async function showQuestionBatch(interaction: ButtonInteraction, draft: ApplicationDraft, token: string) {
  const start = draft.nextIndex;
  const questions = draft.form.questions.slice(start, start + 5);
  if (!questions.length) {
    await interaction.reply({ content: 'This form has no questions configured.', ephemeral: true });
    return;
  }
  const modal = new ModalBuilder()
    .setCustomId(`app_modal_${token}_${start}`)
    .setTitle(draft.form.title.slice(0, 45));
  questions.forEach((question, offset) => {
    const index = start + offset;
    const input = new TextInputBuilder()
      .setCustomId(`q${index}`)
      .setLabel(question.label.slice(0, 45))
      .setStyle(question.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
      .setRequired(question.required);
    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
  });
  await interaction.showModal(modal);
}

async function publishApplication(
  interaction: ModalSubmitInteraction,
  client: UltimateClient,
  draft: ApplicationDraft,
) {
  const app = await client.prisma.application.update({
    where: { id: draft.appId },
    data: { answers: JSON.stringify(draft.answers), status: 'pending', reviewNotes: null },
  });

  const cfg = await getDashboardConfig(client, draft.guildId);
  let reviewPosted = false;
  if (cfg.appReviewChannelId) {
    const channel = await interaction.guild?.channels.fetch(cfg.appReviewChannelId).catch(() => null);
    if (channel && channel.isTextBased() && 'send' in channel) {
      const roleId = reviewerRoleFor(draft.type, cfg);
      const fields = Object.entries(draft.answers).slice(0, 25).map(([question, answer]) => ({
        name: question.slice(0, 256),
        value: (answer || '(No answer)').slice(0, 1024),
      }));
      const embed = new EmbedBuilder()
        .setTitle(`${draft.form.title} — ${app.id}`.slice(0, 256))
        .setDescription(`Applicant: <@${draft.userId}>\nType: ${draft.type}\nSubmitted: <t:${Math.floor(Date.now() / 1000)}:f>`)
        .addFields(fields)
        .setColor(0xff0000)
        .setFooter({ text: `Application ID: ${app.id}` });
      const controls = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(`app_approve_${app.id}`).setLabel('Approve').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`app_reject_${app.id}`).setLabel('Reject').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId(`app_info_${app.id}`).setLabel('Request Info').setStyle(ButtonStyle.Secondary),
      );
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

export async function handleApplicationButton(interaction: ButtonInteraction, client: UltimateClient) {
  const parts = interaction.customId.split('_');
  const action = parts[1];

  if (action === 'continue') {
    const token = parts[2];
    let draft = drafts.get(token);
    if (!draft) {
      const saved = await client.prisma.application.findUnique({ where: { id: token } });
      if (saved && saved.status === 'draft' && saved.userId === interaction.user.id && saved.guildId === interaction.guildId) {
        try {
          const meta = JSON.parse(saved.reviewNotes || '{}');
          const cfg = await getDashboardConfig(client, saved.guildId);
          const form = meta.form as AppFormConfig;
          if (form?.questions && Number.isInteger(meta.nextIndex)) {
            draft = { appId: saved.id, guildId: saved.guildId, userId: saved.userId, type: saved.type as AppType, form, answers: JSON.parse(saved.answers || '{}'), nextIndex: meta.nextIndex, createdAt: meta.createdAt || Date.now() };
            drafts.set(token, draft);
          }
        } catch {}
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
    const type = parts[2] as AppType;
    if (!VALID_TYPES.includes(type)) {
      await interaction.reply({ content: 'Unknown application type.', ephemeral: true });
      return;
    }
    const cfg = await getDashboardConfig(client, interaction.guildId!);
    const form = cfg.appForms?.[type];
    if (!form || !form.enabled) {
      await interaction.reply({ content: 'This application type is currently disabled.', ephemeral: true });
      return;
    }
    const pending = await client.prisma.application.findFirst({
      where: { guildId: interaction.guildId!, userId: interaction.user.id, type, status: { in: ['pending', 'reviewing'] } },
    });
    if (pending) {
      await interaction.reply({ content: 'You already have an application awaiting review for this type.', ephemeral: true });
      return;
    }
    if (!form.questions.length) {
      await interaction.reply({ content: 'This application form has no questions configured yet. Please contact the server owner.', ephemeral: true });
      return;
    }
    const token = randomUUID().replace(/-/g, '').slice(0, 20);
    const createdAt = Date.now();
    const savedDraft = await client.prisma.application.create({
      data: {
        guildId: interaction.guildId!,
        formId: type,
        userId: interaction.user.id,
        answers: '{}',
        status: 'draft',
        type,
        reviewNotes: JSON.stringify({ form, nextIndex: 0, createdAt }),
      },
    });
    const draft: ApplicationDraft = {
      appId: savedDraft.id,
      guildId: interaction.guildId!,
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
    const appId = parts.slice(2).join('_');
    const app = await client.prisma.application.findUnique({ where: { id: appId } });
    if (!app) {
      await interaction.reply({ content: 'Application not found.', ephemeral: true });
      return;
    }
    if (interaction.guildId !== app.guildId) {
      await interaction.reply({ content: 'This application belongs to a different server.', ephemeral: true });
      return;
    }
    const cfg = await getDashboardConfig(client, app.guildId);
    if (!reviewerHasAccess(interaction, reviewerRoleFor(app.type, cfg))) {
      await interaction.reply({ content: 'You are not authorised to review this application.', ephemeral: true });
      return;
    }
    if (app.status !== 'pending' && app.status !== 'reviewing') {
      await interaction.reply({ content: 'This application has already been decided.', ephemeral: true });
      return;
    }

    if (action === 'info') {
      const modal = new ModalBuilder().setCustomId(`app_info_modal_${appId}`).setTitle('Request More Information');
      const input = new TextInputBuilder().setCustomId('note').setLabel('What information is needed?').setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(1000);
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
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
      await user.send(`Your ${app.type} application in **${interaction.guild?.name || 'the server'}** was ${newStatus}.`).catch(() => {});
    } catch {}
    return;
  }
}

export async function handleApplicationModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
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
    const cfg = await getDashboardConfig(client, app.guildId);
    const roleId = reviewerRoleFor(app.type, cfg);
    const authorised = isOwner(interaction.user.id) ||
      Boolean(roleId && interaction.member && 'roles' in interaction.member && (interaction.member.roles as any).cache?.has(roleId));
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
      await user.send(`A reviewer requested more information for your ${app.type} application:\n\n${note}`).catch(() => {});
    } catch {}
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
          const form = meta.form as AppFormConfig;
          if (form?.questions && Number.isInteger(meta.nextIndex)) {
            draft = { appId: saved.id, guildId: saved.guildId, userId: saved.userId, type: saved.type as AppType, form, answers: JSON.parse(saved.answers || '{}'), nextIndex: meta.nextIndex, createdAt: meta.createdAt || Date.now() };
            drafts.set(token, draft);
          }
        } catch {}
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
      try { answer = interaction.fields.getTextInputValue(`q${i}`).trim(); } catch {}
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
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(`app_continue_${token}`).setLabel(`Continue (${batchEnd + 1}/${draft.form.questions.length})`).setStyle(ButtonStyle.Primary),
      );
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

export async function handleApplicationSelect(interaction: StringSelectMenuInteraction, client: UltimateClient) {
  const type = interaction.values[0];
  if (!VALID_TYPES.includes(type as AppType)) {
    await interaction.reply({ content: 'Unknown application type.', ephemeral: true });
    return;
  }
  const cfg = await getDashboardConfig(client, interaction.guildId!);
  const form = cfg.appForms?.[type];
  if (!form || !form.enabled) {
    await interaction.reply({ content: 'This application type is currently disabled.', ephemeral: true });
    return;
  }
  const pending = await client.prisma.application.findFirst({
    where: { guildId: interaction.guildId!, userId: interaction.user.id, type, status: { in: ['pending', 'reviewing'] } },
  });
  if (pending) {
    await interaction.reply({ content: 'You already have an application awaiting review for this type.', ephemeral: true });
    return;
  }
  if (!form.questions.length) {
    await interaction.reply({ content: 'This application form has no questions configured yet.', ephemeral: true });
    return;
  }
  const token = randomUUID().replace(/-/g, '').slice(0, 20);
  const createdAt = Date.now();
  const savedDraft = await client.prisma.application.create({
    data: { guildId: interaction.guildId!, formId: type, userId: interaction.user.id, answers: '{}', status: 'draft', type, reviewNotes: JSON.stringify({ form, nextIndex: 0, createdAt }) },
  });
  const draft: ApplicationDraft = { appId: savedDraft.id, guildId: interaction.guildId!, userId: interaction.user.id, type: type as AppType, form, answers: {}, nextIndex: 0, createdAt };
  drafts.set(savedDraft.id, draft);
  await showQuestionBatch(interaction as any, draft, savedDraft.id);
}
