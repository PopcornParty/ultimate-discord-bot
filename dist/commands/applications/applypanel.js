"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const constants_1 = require("../../constants");
const config_1 = require("../../systems/dashboard/config");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('applypanel')
        .setDescription('Post an application panel (owner only)')
        .addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator),
    async execute(interaction, client) {
        if (!(0, constants_1.isOwner)(interaction.user.id)) {
            await interaction.reply({ content: 'Only the bot owner can post application panels.', ephemeral: true });
            return;
        }
        const channel = interaction.options.getChannel('channel', true);
        if (!('send' in channel)) {
            await interaction.reply({ content: 'Invalid channel.', ephemeral: true });
            return;
        }
        const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
        const forms = cfg.appForms || {};
        const options = Object.values(forms).filter(f => f.enabled).map(f => ({ label: f.title, value: f.type, description: f.description.slice(0, 100) }));
        if (options.length === 0) {
            await interaction.reply({ content: 'No application types enabled.', ephemeral: true });
            return;
        }
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('Applications')
            .setDescription('Select an application type to begin.')
            .setColor(0xff0000);
        const menu = new discord_js_1.StringSelectMenuBuilder().setCustomId('app_select_panel').setPlaceholder('Choose application').addOptions(options);
        const row = new discord_js_1.ActionRowBuilder().addComponents(menu);
        await channel.send({ embeds: [embed], components: [row] });
        await interaction.reply({ content: 'Application panel posted.', ephemeral: true });
    },
};
//# sourceMappingURL=applypanel.js.map