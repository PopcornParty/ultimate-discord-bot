import { ButtonInteraction, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ModalSubmitInteraction, EmbedBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { UltimateClient } from '../../client';

export async function handleApplicationButton(interaction: ButtonInteraction, client: UltimateClient) {
  const formId = interaction.customId.slice('app_apply_'.length);
  const form = await client.prisma.applicationForm.findUnique({ where: { id: formId } });
  if (!form || !form.enabled || form.guildId !== interaction.guildId) return interaction.reply({ content: 'This application form is unavailable.', ephemeral: true });
  const questions = JSON.parse(form.questions || '[]');
  if (!questions.length || questions.length > 5) return interaction.reply({ content: 'This form is not configured correctly. Ask an administrator to check it.', ephemeral: true });
  const modal = new ModalBuilder().setCustomId(`app_modal_${formId}`).setTitle(form.name.slice(0,45));
  questions.forEach((q: any, i: number) => {
    const input = new TextInputBuilder().setCustomId(`q${i}`).setLabel(String(q.label || `Question ${i+1}`).slice(0,45)).setStyle(q.style === 'SHORT' ? TextInputStyle.Short : TextInputStyle.Paragraph).setRequired(q.required !== false).setMaxLength(1000);
    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
  });
  await interaction.showModal(modal);
}

export async function handleApplicationModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const formId = interaction.customId.slice('app_modal_'.length);
  const form = await client.prisma.applicationForm.findUnique({ where: { id: formId } });
  if (!form || !form.enabled || form.guildId !== interaction.guildId) return interaction.reply({ content: 'This form is no longer available.', ephemeral: true });
  const questions = JSON.parse(form.questions || '[]');
  const answers: Record<string, string> = {};
  questions.forEach((q: any, i: number) => { answers[q.label || `Question ${i+1}`] = interaction.fields.getTextInputValue(`q${i}`) || '(not answered)'; });
  const application = await client.prisma.application.create({ data: { guildId: interaction.guildId!, formId, userId: interaction.user.id, answers: JSON.stringify(answers), status: 'pending' } });
  if (form.reviewChannelId) {
    const channel = await interaction.guild!.channels.fetch(form.reviewChannelId).catch(() => null);
    if (channel?.isTextBased() && 'send' in channel) {
      const embed = new EmbedBuilder().setTitle(`Application: ${form.name}`).setDescription(`Applicant: <@${interaction.user.id}> (\`${interaction.user.id}\`)\nApplication ID: \`${application.id}\`\n\n${Object.entries(answers).map(([q,a]) => `**${q}**\n${a}`).join('\n\n')}`).setColor(0xe53935).setTimestamp();
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setCustomId(`app_review_accept_${application.id}`).setLabel('Accept').setStyle(ButtonStyle.Success), new ButtonBuilder().setCustomId(`app_review_deny_${application.id}`).setLabel('Deny').setStyle(ButtonStyle.Danger));
      await channel.send({ embeds: [embed], components: [row] });
    }
  }
  await interaction.reply({ content: 'Your application has been submitted and sent to the review team.', ephemeral: true });
}

export async function handleApplicationReview(interaction: ButtonInteraction, client: UltimateClient) {
  const [, , decision, applicationId] = interaction.customId.split('_');
  const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId! } });
  const reviewer = await interaction.guild!.members.fetch(interaction.user.id);
  if (!settings?.highStaffRoleId || !reviewer.roles.cache.has(settings.highStaffRoleId)) return interaction.reply({ content: 'Only configured High Staff can review applications.', ephemeral: true });
  const app = await client.prisma.application.findUnique({ where: { id: applicationId }, include: { form: true } });
  if (!app || app.guildId !== interaction.guildId || app.status !== 'pending') return interaction.reply({ content: 'This application has already been reviewed or no longer exists.', ephemeral: true });
  if (decision === 'accept') {
    let hierarchy: Array<{name:string;roleId:string}> = [];
    try { hierarchy = JSON.parse(settings.staffHierarchy || '[]'); } catch {}
    const lowest = hierarchy.sort((a,b) => (a as any).position - (b as any).position)[0];
    const roleId = lowest?.roleId || settings.staffRoleId;
    if (!roleId) return interaction.reply({ content: 'No lowest staff rank is configured. Set up the staff hierarchy first.', ephemeral: true });
    const member = await interaction.guild!.members.fetch(app.userId).catch(() => null);
    if (!member) return interaction.reply({ content: 'The applicant is no longer in this server. No role was assigned.', ephemeral: true });
    await member.roles.add(roleId, `Application accepted by ${interaction.user.tag}`);
  }
  await client.prisma.application.update({ where: { id: app.id }, data: { status: decision === 'accept' ? 'accepted' : 'denied', reviewerId: interaction.user.id } });
  await interaction.update({ content: `Reviewed by <@${interaction.user.id}> — **${decision === 'accept' ? 'ACCEPTED' : 'DENIED'}**`, embeds: interaction.message.embeds, components: [] });
  const applicant = await client.users.fetch(app.userId).catch(() => null);
  if (applicant) await applicant.send(`Your ${app.form.name} application in **${interaction.guild!.name}** was ${decision === 'accept' ? 'accepted' : 'not accepted'}.`).catch(() => {});
}
