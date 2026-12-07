"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('ticketpanel')
        .setDescription('Create a ticket panel')
        .addChannelOption(option => option.setName('channel').setDescription('Channel to send the panel').setRequired(true))
        .addStringOption(option => option.setName('name').setDescription('Panel name').setRequired(true))
        .addStringOption(option => option.setName('categories').setDescription('Comma separated categories (e.g. Support,Report,Partnership)').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator),
    async execute(interaction, client) {
        const channel = interaction.options.getChannel('channel', true);
        const name = interaction.options.getString('name', true);
        const categoriesStr = interaction.options.getString('categories', true);
        const categories = categoriesStr.split(',').map(c => c.trim());
        if (!('send' in channel)) {
            await interaction.reply({ content: 'Invalid channel.', ephemeral: true });
            return;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle(name)
            .setDescription('Select a category below to open a ticket.')
            .setColor(0xff0000);
        const menu = new discord_js_1.StringSelectMenuBuilder()
            .setCustomId(`ticket_panel_${Date.now()}`)
            .setPlaceholder('Select a category')
            .addOptions(categories.map(cat => ({ label: cat, value: cat })));
        const row = new discord_js_1.ActionRowBuilder().addComponents(menu);
        const message = await channel.send({ embeds: [embed], components: [row] });
        await client.prisma.ticketPanel.create({
            data: {
                guildId: interaction.guildId,
                channelId: channel.id,
                messageId: message.id,
                name,
                categories: JSON.stringify(categories.map(c => ({ name: c }))),
            },
        });
        await interaction.reply({ content: `Ticket panel created in ${channel}.`, ephemeral: true });
    },
};
//# sourceMappingURL=panel.js.map