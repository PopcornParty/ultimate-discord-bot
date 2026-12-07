"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('application')
        .setDescription('Manage applications')
        .addSubcommand(sub => sub.setName('create')
        .setDescription('Create an application form')
        .addStringOption(opt => opt.setName('name').setDescription('Form name').setRequired(true))
        .addStringOption(opt => opt.setName('type').setDescription('Type').setRequired(true).addChoices({ name: 'Staff', value: 'staff' }, { name: 'Moderator', value: 'moderator' }, { name: 'Partnership', value: 'partnership' }, { name: 'Creator', value: 'creator' }, { name: 'Custom', value: 'custom' })))
        .addSubcommand(sub => sub.setName('panel')
        .setDescription('Send application panel')
        .addStringOption(opt => opt.setName('form').setDescription('Form name').setRequired(true))),
    async execute(interaction, client) {
        const sub = interaction.options.getSubcommand();
        if (sub === 'create') {
            if (!interaction.memberPermissions?.has(discord_js_1.PermissionFlagsBits.Administrator)) {
                await interaction.reply({ content: 'Administrator required.', ephemeral: true });
                return;
            }
            const name = interaction.options.getString('name', true);
            const type = interaction.options.getString('type', true);
            await client.prisma.applicationForm.create({
                data: {
                    guildId: interaction.guildId,
                    name,
                    type,
                    questions: JSON.stringify([
                        { label: 'Why do you want this position?', style: 'PARAGRAPH' },
                        { label: 'Experience', style: 'PARAGRAPH' },
                    ]),
                },
            });
            await interaction.reply({ content: `Application form "${name}" created.`, ephemeral: true });
        }
        else if (sub === 'panel') {
            const formName = interaction.options.getString('form', true);
            const form = await client.prisma.applicationForm.findFirst({
                where: { guildId: interaction.guildId, name: formName },
            });
            if (!form) {
                await interaction.reply({ content: 'Form not found.', ephemeral: true });
                return;
            }
            const embed = new discord_js_1.EmbedBuilder()
                .setTitle(`${form.name} Application`)
                .setDescription(form.description || 'Click the button below to apply.')
                .setColor(0xff0000);
            const row = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId(`app_apply_${form.id}`).setLabel('Apply Now').setStyle(discord_js_1.ButtonStyle.Success));
            await interaction.reply({ embeds: [embed], components: [row] });
        }
    },
};
//# sourceMappingURL=application.js.map