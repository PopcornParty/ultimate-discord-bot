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
import { UltimateClient } from '../../client';
import { isOwner } from '../../constants';
import { getDashboardConfig, AppFormConfig } from '../dashboard/config';

export async function handleApplicationButton(interaction: ButtonInteraction, client: UltimateClient) {
  const parts = interaction.customId.split('_');
  const action = parts[1];

  if (action === 'start') {
    const type = parts[2] as 'builder' | 'staff' | 'partner';
    const cfg = await getDashboardConfig(client, interaction.guildId!);
    const form = cfg.appForms?.[type];
    if (!form || !form.enabled) {
      await interaction.reply({ content: 'This application type is disabled.', ephemeral: true });
      return;
    }
    const pending = await client.prisma.application.findFirst({
      where: { guildId: interaction.guildId!, userId: interaction.user.id, type, status: 'pending' },
    });
    if (pending) {
      await interaction.reply({ content: 'You already have a pending application of this type.', ephemeral: true });
      return;
    }
    await showAppModal(interaction, form, 0);
    return;
  }

  if (action === 'approve' || action === 'reject' || action === 'info') {
    const appId = parts[2];
    const app = await client.prisma.application.findUnique({ where: { id: appId } });
    if (!app) {
      await interaction.reply({ content: 'Application not found.', ephemeral: true });
      return;
    }
    const cfg = await getDashboardConfig(client, app.guildId);
    const reviewerMap: Record<string, string | undefined> = {
      builder: cfg.builderReviewerRoleId,
      staff: cfg.staffReviewerRoleId,
      partner: cfg.partnerReviewerRoleId,
    };
    const reviewerRole = reviewerMap[app.type];
    const isReviewer = isOwner(interaction.user.id) ||
      (reviewerRole && interaction.member && 'roles' in interaction.member && (interaction.member.roles as any).cache?.has(reviewerRole));
    if (!isReviewer) {
      await interaction.reply({ content: 'You are not a reviewer for this application type.', ephemeral: true });
      return;
    }
    if (app.status !== 'pending') {
      await interaction.reply({ content: 'This application has already been reviewed.', ephemeral: true });
      return;
    }

    if (action === 'info') {
      const modal = new ModalBuilder().setCustomId(`app_info_modal_${appId}`).setTitle('Request More Info');
      const input = new TextInputBuilder().setCustomId('note').setLabel('What do you need?').setStyle(TextInputStyle.Paragraph).setRequired(true);
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
      await interaction.showModal(modal);
      return;
    }

    const newStatus = action === 'approve' ? 'accepted' : 'rejected';
    await client.prisma.application.update({
      where: { id: appId },
      data: { status: newStatus, reviewedBy: interaction.user.id, reviewedAt: new Date() },
    });
    await interaction.reply({ content: `Application ${newStatus} by ${interaction.user}.` });
    try {
      const user = await client.users.fetch(app.userId);
      await user.send(`Your ${app.type} application was ${newStatus}.`).catch(() => {});
    } catch {}
    return;
  }
}

async function showAppModal(interaction: ButtonInteraction, form: AppFormConfig, startIndex: number) {
  const questions = form.questions.slice(startIndex, startIndex + 5);
  if (questions.length === 0) {
    await interaction.reply({ content: 'No questions configured.', ephemeral: true });
    return;
  }
  const modal = new ModalBuilder()
    .setCustomId(`app_modal_${form.type}_${startIndex}`)
    .setTitle(form.title.slice(0, 45));
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const input = new TextInputBuilder()
      .setCustomId(`q${startIndex + i}`)
      .setLabel(q.label.slice(0, 45))
      .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
      .setRequired(q.required);
    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
  }
  await interaction.showModal(modal);
}

export async function handleApplicationModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  if (interaction.customId.startsWith('app_info_modal_')) {
    const appId = interaction.customId.replace('app_info_modal_', '');
    const note = interaction.fields.getTextInputValue('note');
    const app = await client.prisma.application.findUnique({ where: { id: appId } });
    if (!app) {
      await interaction.reply({ content: 'Application not found.', ephemeral: true });
      return;
    }
    await client.prisma.application.update({ where: { id: appId }, data: { moreInfo: note, status: 'reviewing' } });
    await interaction.reply({ content: 'More information requested.', ephemeral: true });
    try {
      const user = await client.users.fetch(app.userId);
      await user.send(`A reviewer requested more info on your ${app.type} application: ${note}`).catch(() => {});
    } catch {}
    return;
  }

  if (interaction.customId.startsWith('app_modal_')) {
    const parts = interaction.customId.split('_');
    const type = parts[2];
    const startIndex = parseInt(parts[3] || '0', 10);
    const cfg = await getDashboardConfig(client, interaction.guildId!);
    const form = cfg.appForms?.[type];
    if (!form) {
      await interaction.reply({ content: 'Form not found.', ephemeral: true });
      return;
    }

    const answers: Record<string, string> = {};
    for (let i = 0; i < form.questions.length; i++) {
      if (i >= startIndex && i < startIndex + 5) {
        try { answers[form.questions[i].label] = interaction.fields.getTextInputValue(`q${i}`); } catch {}
      }
    }

    const nextStart = startIndex + 5;
    if (nextStart < form.questions.length) {
      await interaction.reply({ content: 'Continue with the next questions...', ephemeral: true });
      return;
    }

    const app = await client.prisma.application.create({
      data: {
        guildId: interaction.guildId!,
        formId: type,
        userId: interaction.user.id,
        answers: JSON.stringify(answers),
        status: 'pending',
        type,
      },
    });

    await interaction.reply({ content: `Application submitted! ID: ${app.id}`, ephemeral: true });

    if (cfg.appReviewChannelId) {
      const channel = interaction.guild?.channels.cache.get(cfg.appReviewChannelId);
      if (channel && 'send' in channel) {
        const reviewerMap: Record<string, string | undefined> = {
          builder: cfg.builderReviewerRoleId,
          staff: cfg.staffReviewerRoleId,
          partner: cfg.partnerReviewerRoleId,
        };
        const ping = reviewerMap[type] ? `<@&${reviewerMap[type]}>` : '';
        const embed = new EmbedBuilder()
          .setTitle(`${form.title} — ${app.id}`)
          .setDescription(`Applicant: ${interaction.user}\nType: ${type}\nSubmitted: <t:${Math.floor(Date.now() / 1000)}:f>`)
          .addFields(...Object.entries(answers).map(([q, a]) => ({ name: q.slice(0, 256), value: a.slice(0, 1024) || '(empty)' })))
          .setColor(0xff0000);
        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder().setCustomId(`app_approve_${app.id}`).setLabel('Approve').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId(`app_reject_${app.id}`).setLabel('Reject').setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId(`app_info_${app.id}`).setLabel('Request Info').setStyle(ButtonStyle.Secondary),
        );
        await channel.send({ content: ping, embeds: [embed], components: [row] });
      }
    }
    return;
  }

  await interaction.reply({ content: 'Application modal received.', ephemeral: true });
}

export async function handleApplicationSelect(interaction: StringSelectMenuInteraction, client: UltimateClient) {
  const type = interaction.values[0];
  (interaction as any).customId = `app_start_${type}`;
  await handleApplicationButton(interaction as any, client);
}
