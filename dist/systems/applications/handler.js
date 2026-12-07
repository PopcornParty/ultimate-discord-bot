"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleApplicationButton = handleApplicationButton;
exports.handleApplicationModal = handleApplicationModal;
const discord_js_1 = require("discord.js");
async function handleApplicationButton(interaction, client) {
    const formId = interaction.customId.split('_')[2];
    const form = await client.prisma.applicationForm.findUnique({ where: { id: formId } });
    if (!form) {
        await interaction.reply({ content: 'Form not found.', ephemeral: true });
        return;
    }
    const modal = new discord_js_1.ModalBuilder()
        .setCustomId(`app_modal_${formId}`)
        .setTitle(form.name);
    const questions = JSON.parse(form.questions || '[]');
    questions.slice(0, 5).forEach((q, i) => {
        const input = new discord_js_1.TextInputBuilder()
            .setCustomId(`q${i}`)
            .setLabel(q.label || `Question ${i + 1}`)
            .setStyle(q.style === 'PARAGRAPH' ? discord_js_1.TextInputStyle.Paragraph : discord_js_1.TextInputStyle.Short)
            .setRequired(true);
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(input));
    });
    await interaction.showModal(modal);
}
async function handleApplicationModal(interaction, client) {
    const formId = interaction.customId.split('_')[2];
    const answers = {};
    for (const [key, field] of interaction.fields.fields) {
        if ('value' in field && typeof field.value === 'string') {
            answers[key] = field.value;
        }
    }
    await client.prisma.application.create({
        data: {
            guildId: interaction.guildId,
            formId,
            userId: interaction.user.id,
            answers: JSON.stringify(answers),
            status: 'pending',
        },
    });
    await interaction.reply({ content: 'Your application has been submitted successfully! Staff will review it soon.', ephemeral: true });
}
//# sourceMappingURL=handler.js.map