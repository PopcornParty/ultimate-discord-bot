"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const constants_1 = require("../../constants");
const config_1 = require("../../systems/dashboard/config");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('ticketpanel')
        .setDescription('Post a ticket panel (owner only)')
        .addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator),
    async execute(interaction, client) {
        if (!(0, constants_1.isOwner)(interaction.user.id)) {
            await interaction.reply({ content: 'Only the bot owner can post ticket panels.', ephemeral: true });
            return;
        }
        const channel = interaction.options.getChannel('channel', true);
        if (!('send' in channel)) {
            await interaction.reply({ content: 'Invalid channel.', ephemeral: true });
            return;
        }
        const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
        const cats = [...(cfg.ticketCategories || [])].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
        if (cats.length === 0) {
            await interaction.reply({ content: 'No ticket categories configured. Use /dashboard to add some.', ephemeral: true });
            return;
        }
        if (cats.length > 25) {
            await interaction.reply({ content: 'Discord ticket panels support a maximum of 25 categories. Remove unused categories in /dashboard first.', ephemeral: true });
            return;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('Support Tickets')
            .setDescription('Select a category to open a ticket.')
            .setColor(0xff0000);
        const menu = new discord_js_1.StringSelectMenuBuilder()
            .setCustomId(`ticket_panel_${Date.now()}`)
            .setPlaceholder('Select a category')
            .addOptions(cats.map(c => ({ label: c.name, value: c.id, description: c.description.slice(0, 100) })));
        const row = new discord_js_1.ActionRowBuilder().addComponents(menu);
        await channel.send({ embeds: [embed], components: [row] });
        await interaction.reply({ content: 'Ticket panel posted.', ephemeral: true });
    },
};
//# sourceMappingURL=panel.js.map