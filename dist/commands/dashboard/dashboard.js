"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const constants_1 = require("../../constants");
const config_1 = require("../../systems/dashboard/config");
const RED = 0xe34b4b;
function status(value) {
    return value ? '🟢 Configured' : '⚪ Not configured';
}
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('dashboard')
        .setDescription('Open the owner-only server control centre'),
    async execute(interaction, client) {
        if (!(0, constants_1.isOwner)(interaction.user.id)) {
            await interaction.reply({ content: '🔒 This control centre is restricted to the bot owner.', ephemeral: true });
            return;
        }
        if (!interaction.guild) {
            await interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
            return;
        }
        const cfg = await (0, config_1.getDashboardConfig)(client, interaction.guildId);
        const categories = cfg.ticketCategories || [];
        const forms = Object.values(cfg.appForms || {});
        const enabledForms = forms.filter(form => form.enabled).length;
        const configured = [
            Boolean(cfg.staffRoleId),
            Boolean(cfg.spawnerRoleId),
            Boolean(cfg.ticketManagerRoleId),
            Boolean(cfg.appReviewChannelId),
            Boolean(cfg.ticketLogChannelId),
        ].filter(Boolean).length;
        const progress = '▰'.repeat(configured) + '▱'.repeat(5 - configured);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(RED)
            .setAuthor({ name: 'ULTIMATE BOT  /  CONTROL CENTRE', iconURL: client.user?.displayAvatarURL() })
            .setTitle(`Welcome to your dashboard`)
            .setDescription([
            `Manage **${interaction.guild.name}** from one place.`,
            '',
            `**Server setup**  ${progress}  **${configured}/5**`,
            'Use the panels below to configure roles, tickets, applications and logs.',
        ].join('\n'))
            .addFields({ name: '🛡️ Staff access', value: status(cfg.staffRoleId), inline: true }, { name: '🧰 Spawner Team', value: status(cfg.spawnerRoleId), inline: true }, { name: '🎟️ Ticket managers', value: status(cfg.ticketManagerRoleId), inline: true }, { name: '📨 Review channel', value: status(cfg.appReviewChannelId), inline: true }, { name: '📁 Ticket logs', value: status(cfg.ticketLogChannelId), inline: true }, { name: '🎫 Ticket categories', value: `**${categories.length}** configured`, inline: true }, { name: '📝 Application forms', value: `**${enabledForms}/${forms.length}** enabled`, inline: true })
            .setFooter({ text: 'Owner access only • Changes apply to this server' })
            .setTimestamp();
        const primary = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId('dash_tickets').setLabel('Tickets').setEmoji('🎫').setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder().setCustomId('dash_roles').setLabel('Roles').setEmoji('🛡️').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_apps').setLabel('Applications').setEmoji('📝').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_logs').setLabel('Logs').setEmoji('📁').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_overview').setLabel('Setup status').setEmoji('📊').setStyle(discord_js_1.ButtonStyle.Secondary));
        const select = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.StringSelectMenuBuilder()
            .setCustomId('dash_section')
            .setPlaceholder('⚙️ More settings and tools')
            .addOptions({ label: 'Ticket Categories', value: 'categories', description: 'Create categories and assign category staff', emoji: '🎟️' }, { label: 'Application Form Builder', value: 'forms', description: 'Edit questions, order and availability', emoji: '📝' }, { label: 'Spawner Team Access', value: 'spawner', description: 'Configure private Spawner Team tickets', emoji: '🧰' }, { label: 'Application Review Roles', value: 'appreview', description: 'Choose reviewers and review channel', emoji: '🔎' }));
        await interaction.reply({ embeds: [embed], components: [primary, select], ephemeral: true });
    },
};
//# sourceMappingURL=dashboard.js.map