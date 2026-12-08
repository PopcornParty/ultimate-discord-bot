"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleGiveawayButton = handleGiveawayButton;
async function handleGiveawayButton(interaction, client) {
    const messageId = interaction.message.id;
    const giveaway = await client.prisma.giveaway.findFirst({ where: { messageId } });
    if (!giveaway)
        return interaction.reply({ content: 'This giveaway is no longer available.', ephemeral: true });
    if (giveaway.ended || giveaway.endsAt.getTime() <= Date.now()) {
        if (!giveaway.ended)
            await client.prisma.giveaway.update({ where: { id: giveaway.id }, data: { ended: true } });
        return interaction.reply({ content: 'This giveaway has ended.', ephemeral: true });
    }
    const entries = JSON.parse(giveaway.entries || '[]');
    if (entries.includes(interaction.user.id))
        return interaction.reply({ content: 'You have already entered!', ephemeral: true });
    entries.push(interaction.user.id);
    await client.prisma.giveaway.update({ where: { id: giveaway.id }, data: { entries: JSON.stringify(entries) } });
    await interaction.reply({ content: 'You are entered! Good luck 🍀', ephemeral: true });
}
//# sourceMappingURL=handler.js.map