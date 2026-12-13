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
        .setDescription('Open the full server control panel'),
    async execute(interaction, client) {
        if (!interaction.guild) {
            await interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
            return;
        }
        if (!(0, constants_1.isOwner)(interaction.user.id) && !interaction.memberPermissions?.has(discord_js_1.PermissionFlagsBits.ManageGuild)) {
            await interaction.reply({ content: '🔒 You need Manage Server permission to configure this server.', ephemeral: true });
            return;
        }
        const guildId = interaction.guildId;
        const [cfg, guild, settings] = await Promise.all([
            (0, config_1.getDashboardConfig)(client, guildId),
            client.prisma.guild.findUnique({ where: { id: guildId } }),
            client.prisma.guildSettings.findUnique({ where: { guildId } }),
        ]);
        const categories = cfg.ticketCategories || [];
        const forms = Object.values(cfg.appForms || {});
        const enabledForms = forms.filter(form => form.enabled).length;
        const configured = [
            Boolean(cfg.staffRoleId || settings?.staffRoleId),
            Boolean(cfg.spawnerRoleId),
            Boolean(cfg.ticketManagerRoleId),
            Boolean(cfg.appReviewChannelId),
            Boolean(cfg.ticketLogChannelId || guild?.modLogChannelId),
            Boolean(guild?.welcomeChannelId),
        ].filter(Boolean).length;
        const progress = '▰'.repeat(configured) + '▱'.repeat(6 - configured);
        const embed = new discord_js_1.EmbedBuilder()
            .setColor(RED)
            .setAuthor({ name: 'LIGHTING BOT  /  CONTROL PANEL', iconURL: client.user?.displayAvatarURL() })
            .setTitle(`Server control centre`)
            .setDescription([
            `Configure **${interaction.guild.name}** using the panels below.`,
            '',
            `**Setup progress**  ${progress}  **${configured}/6**`,
            'Changes are saved automatically to this server only.',
            '',
            'Choose a section below. Use **Refresh** to reload the latest saved settings.',
        ].join('\n'))
            .addFields({ name: '🛡️ Staff role', value: status(cfg.staffRoleId || settings?.staffRoleId), inline: true }, { name: '🧰 Spawner Team', value: status(cfg.spawnerRoleId), inline: true }, { name: '🎟️ Ticket managers', value: status(cfg.ticketManagerRoleId), inline: true }, { name: '👋 Welcome channel', value: status(guild?.welcomeChannelId), inline: true }, { name: '📨 Application review', value: status(cfg.appReviewChannelId), inline: true }, { name: '📁 Mod log', value: status(guild?.modLogChannelId), inline: true }, { name: '🎫 Ticket categories', value: `**${categories.length}** configured`, inline: true }, { name: '📝 Application forms', value: `**${enabledForms}/${forms.length}** enabled`, inline: true })
            .setFooter({ text: 'Manage Server permission • All settings are server-specific' })
            .setTimestamp();
        const primary = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.ButtonBuilder().setCustomId('dash_tickets').setLabel('Tickets').setEmoji('🎫').setStyle(discord_js_1.ButtonStyle.Primary), new discord_js_1.ButtonBuilder().setCustomId('dash_roles').setLabel('Roles').setEmoji('🛡️').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_apps').setLabel('Applications').setEmoji('📝').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_logs').setLabel('Logs').setEmoji('📁').setStyle(discord_js_1.ButtonStyle.Secondary), new discord_js_1.ButtonBuilder().setCustomId('dash_refresh').setLabel('Refresh').setEmoji('🔄').setStyle(discord_js_1.ButtonStyle.Success));
        const select = new discord_js_1.ActionRowBuilder().addComponents(new discord_js_1.StringSelectMenuBuilder()
            .setCustomId('dash_section')
            .setPlaceholder('⚙️ All dashboard sections')
            .addOptions({ label: 'Welcome & Goodbye', value: 'welcome', description: 'Set welcome channel and messages', emoji: '👋' }, { label: 'Moderation', value: 'moderation', description: 'Choose the moderation log channel', emoji: '🛡️' }, { label: 'Staff Management', value: 'staff', description: 'Set staff roles and staff log channels', emoji: '👥' }, { label: 'Staff Rank Hierarchy', value: 'staff_hierarchy', description: 'Add, reorder and remove staff ranks', emoji: '🏅' }, { label: 'Ticket Categories', value: 'categories', description: 'Create categories and assign category staff', emoji: '🎟️' }, { label: 'Application Form Builder', value: 'forms', description: 'Edit questions, order and availability', emoji: '📝' }, { label: 'Spawner Team Access', value: 'spawner', description: 'Configure Spawner Team ticket access', emoji: '🧰' }, { label: 'Application Review Roles', value: 'appreview', description: 'Choose reviewers and review channel', emoji: '🔎' }));
        await interaction.reply({ embeds: [embed], components: [primary, select], ephemeral: true });
    },
};
//# sourceMappingURL=dashboard.js.map