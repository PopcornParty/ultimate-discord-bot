import { ButtonInteraction, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ModalSubmitInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export async function handleApplicationButton(interaction: ButtonInteraction, client: UltimateClient) {
  const formId = interaction.customId.split('_')[2];
  const form = await client.prisma.applicationForm.findUnique({ where: { id: formId } });
  if (!form) {
    await interaction.reply({ content: 'Form not found.', ephemeral: true });
    return;
  }

  const modal = new ModalBuilder()
    .setCustomId(`app_modal_${formId}`)
    .setTitle(form.name);

  const questions = JSON.parse(form.questions || '[]');
  questions.slice(0, 5).forEach((q: any, i: number) => {
    const input = new TextInputBuilder()
      .setCustomId(`q${i}`)
      .setLabel(q.label || `Question ${i+1}`)
      .setStyle(q.style === 'PARAGRAPH' ? TextInputStyle.Paragraph : TextInputStyle.Short)
      .setRequired(true);
    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
  });

  await interaction.showModal(modal);
}

export async function handleApplicationModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const formId = interaction.customId.split('_')[2];
  const answers: Record<string, string> = {};
  for (const [key, field] of interaction.fields.fields) {
    if ('value' in field && typeof field.value === 'string') {
      answers[key] = field.value;
    }
  }

  await client.prisma.application.create({
    data: {
      guildId: interaction.guildId!,
      formId,
      userId: interaction.user.id,
      answers: JSON.stringify(answers),
      status: 'pending',
    },
  });

  await interaction.reply({ content: 'Your application has been submitted successfully! Staff will review it soon.', ephemeral: true });
}
