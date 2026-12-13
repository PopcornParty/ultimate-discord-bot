"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const constants_1 = require("../constants");
const identity_1 = require("../utils/identity");
exports.default = {
    name: discord_js_1.Events.InteractionCreate,
    async execute(interaction, client) {
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) {
                await interaction.reply({ content: 'Command not found.', ephemeral: true });
                return;
            }
            try {
                await command.execute(interaction, client);
            }
            catch (error) {
                console.error(error);
                const msg = { content: 'There was an error while executing this command!', ephemeral: true };
                if (interaction.replied || interaction.deferred)
                    await interaction.followUp(msg);
                else
                    await interaction.reply(msg);
            }
        }
        else if (interaction.isButton()) {
            await handleButton(interaction, client);
        }
        else if (interaction.isStringSelectMenu()) {
            await handleSelectMenu(interaction, client);
        }
        else if (interaction.isRoleSelectMenu() || interaction.isChannelSelectMenu()) {
            const { handleDashboardRoleSelect, handleDashboardChannelSelect } = await Promise.resolve().then(() => __importStar(require('../systems/dashboard/handler')));
            if (interaction.isChannelSelectMenu())
                await handleDashboardChannelSelect(interaction, client);
            else
                await handleDashboardRoleSelect(interaction, client);
        }
        else if (interaction.isModalSubmit()) {
            await handleModal(interaction, client);
        }
    },
};
async function handleButton(interaction, client) {
    const customId = interaction.customId;
    if (customId.startsWith('staff_ack_')) {
        const checkId = customId.slice('staff_ack_'.length);
        const check = await client.prisma.staffCheck.findUnique({ where: { id: checkId } });
        if (!check || check.guildId !== interaction.guildId || check.resolved || check.dueAt.getTime() <= Date.now())
            return interaction.reply({ content: 'This staff check has closed.', ephemeral: true });
        const cfg = await client.prisma.guildSettings.findUnique({ where: { guildId: check.guildId } });
        const member = await interaction.guild?.members.fetch(interaction.user.id).catch(() => null);
        if (!cfg?.staffRoleId || !member?.roles.cache.has(cfg.staffRoleId))
            return interaction.reply({ content: 'Only current staff members can acknowledge this check.', ephemeral: true });
        const completed = JSON.parse(check.completed || '[]');
        if (completed.includes(interaction.user.id))
            return interaction.reply({ content: 'You have already acknowledged this check.', ephemeral: true });
        completed.push(interaction.user.id);
        await client.prisma.staffCheck.update({ where: { id: check.id }, data: { completed: JSON.stringify(completed) } });
        return interaction.reply({ content: 'Acknowledged — thanks for checking in.', ephemeral: true });
    }
    if (customId.startsWith('app_review_')) {
        const { handleApplicationButton } = await Promise.resolve().then(() => __importStar(require('../systems/applications/handler')));
        await handleApplicationButton(interaction, client);
        return;
    }
    if (customId.startsWith('ticket_')) {
        const { handleTicketButton } = await Promise.resolve().then(() => __importStar(require('../systems/tickets/handler')));
        await handleTicketButton(interaction, client);
        return;
    }
    if (customId.startsWith('app_')) {
        const { handleApplicationButton } = await Promise.resolve().then(() => __importStar(require('../systems/applications/handler')));
        await handleApplicationButton(interaction, client);
        return;
    }
    if (customId.startsWith('role_')) {
        const { handleRoleButton } = await Promise.resolve().then(() => __importStar(require('../systems/roles/handler')));
        await handleRoleButton(interaction, client);
        return;
    }
    if (customId.startsWith('giveaway_')) {
        const { handleGiveawayButton } = await Promise.resolve().then(() => __importStar(require('../systems/giveaways/handler')));
        await handleGiveawayButton(interaction, client);
        return;
    }
    if (customId.startsWith('config_')) {
        await handleConfigButton(interaction, client);
        return;
    }
    if (customId.startsWith('dash_')) {
        const { handleDashboardButton } = await Promise.resolve().then(() => __importStar(require('../systems/dashboard/handler')));
        await handleDashboardButton(interaction, client);
        return;
    }
    await interaction.reply({ content: 'Unknown button interaction.', ephemeral: true });
}
async function handleSelectMenu(interaction, client) {
    const customId = interaction.customId;
    if (customId.startsWith('ticket_panel_')) {
        const { handleTicketSelect } = await Promise.resolve().then(() => __importStar(require('../systems/tickets/handler')));
        await handleTicketSelect(interaction, client);
        return;
    }
    if (customId.startsWith('role_select_')) {
        const { handleRoleSelect } = await Promise.resolve().then(() => __importStar(require('../systems/roles/handler')));
        await handleRoleSelect(interaction, client);
        return;
    }
    if (customId === 'app_select_panel' || customId.startsWith('app_select_')) {
        const { handleApplicationSelect } = await Promise.resolve().then(() => __importStar(require('../systems/applications/handler')));
        await handleApplicationSelect(interaction, client);
        return;
    }
    if (customId === 'dash_section' || customId.startsWith('dash_set_') || customId === 'dash_form_type' || customId === 'dash_category_staff' || customId === 'dash_rank_select' || customId.startsWith('dash_form_question_')) {
        const { handleDashboardSelect } = await Promise.resolve().then(() => __importStar(require('../systems/dashboard/handler')));
        await handleDashboardSelect(interaction, client);
        return;
    }
    if (customId === 'config_section') {
        await handleConfigSelect(interaction, client);
        return;
    }
    await interaction.reply({ content: 'Unknown select menu.', ephemeral: true });
}
async function handleModal(interaction, client) {
    const customId = interaction.customId;
    if (customId.startsWith('ticket_modal_') || customId.startsWith('ticket_user_') || customId.startsWith('ticket_rename_')) {
        const { handleTicketModal } = await Promise.resolve().then(() => __importStar(require('../systems/tickets/handler')));
        await handleTicketModal(interaction, client);
        return;
    }
    if (customId.startsWith('app_modal_') || customId.startsWith('app_info_modal_')) {
        const { handleApplicationModal } = await Promise.resolve().then(() => __importStar(require('../systems/applications/handler')));
        await handleApplicationModal(interaction, client);
        return;
    }
    if (customId.startsWith('dash_')) {
        const { handleDashboardModal } = await Promise.resolve().then(() => __importStar(require('../systems/dashboard/handler')));
        await handleDashboardModal(interaction, client);
        return;
    }
    if (customId === 'config_identity_modal') {
        await handleConfigModal(interaction, client);
        return;
    }
    if (customId === 'config_welcome_modal') {
        await handleWelcomeModal(interaction, client);
        return;
    }
    if (customId === 'config_mod_modal') {
        await handleModModal(interaction, client);
        return;
    }
    await interaction.reply({ content: 'Unknown modal.', ephemeral: true });
}
async function handleConfigButton(interaction, client) {
    const isBotOwner = (0, constants_1.isOwner)(interaction.user.id);
    if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
        await interaction.reply({ content: 'Missing permission.', ephemeral: true });
        return;
    }
    const action = interaction.customId.replace('config_', '');
    if (action === 'identity') {
        const modal = new discord_js_1.ModalBuilder().setCustomId('config_identity_modal').setTitle('Bot Identity');
        const nick = new discord_js_1.TextInputBuilder().setCustomId('nickname').setLabel('Server-specific bot name').setStyle(discord_js_1.TextInputStyle.Short).setRequired(false).setMaxLength(32);
        const avatar = new discord_js_1.TextInputBuilder().setCustomId('avatar_url').setLabel('Direct image URL (PNG/JPG/WEBP/GIF)').setStyle(discord_js_1.TextInputStyle.Short).setRequired(false);
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(nick), new discord_js_1.ActionRowBuilder().addComponents(avatar));
        await interaction.showModal(modal);
        return;
    }
    if (action === 'welcome') {
        const modal = new discord_js_1.ModalBuilder().setCustomId('config_welcome_modal').setTitle('Welcome Settings');
        const ch = new discord_js_1.TextInputBuilder().setCustomId('welcome_channel').setLabel('Welcome Channel ID').setStyle(discord_js_1.TextInputStyle.Short).setRequired(false);
        const msg = new discord_js_1.TextInputBuilder().setCustomId('welcome_message').setLabel('Welcome Message').setStyle(discord_js_1.TextInputStyle.Paragraph).setRequired(false);
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(ch), new discord_js_1.ActionRowBuilder().addComponents(msg));
        await interaction.showModal(modal);
        return;
    }
    if (action === 'moderation') {
        const modal = new discord_js_1.ModalBuilder().setCustomId('config_mod_modal').setTitle('Moderation Settings');
        const ch = new discord_js_1.TextInputBuilder().setCustomId('modlog_channel').setLabel('Mod Log Channel ID').setStyle(discord_js_1.TextInputStyle.Short).setRequired(false);
        modal.addComponents(new discord_js_1.ActionRowBuilder().addComponents(ch));
        await interaction.showModal(modal);
        return;
    }
    if (action === 'view') {
        const guild = await client.prisma.guild.findUnique({ where: { id: interaction.guildId } });
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('Current Settings')
            .setDescription(`Nickname: ${guild?.botNickname || '(default)'}\nWelcome: ${guild?.welcomeChannelId ? `<#${guild.welcomeChannelId}>` : 'None'}\nMod log: ${guild?.modLogChannelId ? `<#${guild.modLogChannelId}>` : 'None'}`)
            .setColor(0xff0000);
        await interaction.reply({ embeds: [embed], ephemeral: true });
        return;
    }
    await interaction.reply({ content: `Section ${action}.`, ephemeral: true });
}
async function handleConfigSelect(interaction, client) {
    const isBotOwner = (0, constants_1.isOwner)(interaction.user.id);
    if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
        await interaction.reply({ content: 'Missing permission.', ephemeral: true });
        return;
    }
    const value = interaction.values[0];
    if (value === 'reset_identity') {
        await client.prisma.guild.update({
            where: { id: interaction.guildId },
            data: { botNickname: null, botAvatarUrl: null },
        });
        try {
            await (0, identity_1.applyGuildIdentity)(client, interaction.guildId, interaction.guild?.members.me ?? null, { resetAvatar: true });
            await interaction.reply({ content: 'Bot name and server-specific avatar reset for this server.', ephemeral: true });
        }
        catch (error) {
            console.error('Failed to reset bot identity:', error);
            await interaction.reply({ content: 'Settings cleared, but Discord could not apply the reset. Check the bot permissions and try again.', ephemeral: true });
        }
        return;
    }
    if (value === 'leveling') {
        await client.prisma.guild.upsert({
            where: { id: interaction.guildId },
            update: { levelEnabled: true },
            create: { id: interaction.guildId, name: interaction.guild?.name, levelEnabled: true },
        });
        await interaction.reply({ content: 'Leveling enabled for this server.', ephemeral: true });
        return;
    }
    await interaction.reply({ content: `Section ${value} selected.`, ephemeral: true });
}
async function handleConfigModal(interaction, client) {
    const isBotOwner = (0, constants_1.isOwner)(interaction.user.id);
    if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
        await interaction.reply({ content: 'Missing permission.', ephemeral: true });
        return;
    }
    const nickname = interaction.fields.getTextInputValue('nickname').trim() || null;
    const avatarUrl = interaction.fields.getTextInputValue('avatar_url').trim() || null;
    let validAvatar = null;
    if (avatarUrl) {
        try {
            const url = new URL(avatarUrl);
            if (!['http:', 'https:'].includes(url.protocol))
                throw new Error('Invalid protocol');
            validAvatar = url.toString();
        }
        catch {
            await interaction.reply({ content: 'Invalid avatar URL. Use a direct link to a PNG, JPG, WEBP or GIF image.', ephemeral: true });
            return;
        }
    }
    await client.prisma.guild.upsert({
        where: { id: interaction.guildId },
        update: { botNickname: nickname, botAvatarUrl: validAvatar },
        create: { id: interaction.guildId, name: interaction.guild?.name, botNickname: nickname, botAvatarUrl: validAvatar },
    });
    try {
        await (0, identity_1.applyGuildIdentity)(client, interaction.guildId, interaction.guild?.members.me ?? null, { resetAvatar: !validAvatar });
        await interaction.reply({
            content: `Bot identity updated for this server only.\\nName: ${nickname || '(default)'}\\nAvatar: ${validAvatar ? 'Applied' : 'Reset to default'}`,
            ephemeral: true,
        });
    }
    catch (error) {
        console.error('Failed to apply guild-specific bot identity:', error);
        await interaction.reply({
            content: 'Settings were saved, but Discord could not apply the identity change. Check bot permissions and make sure the avatar link is a direct image URL.',
            ephemeral: true,
        });
    }
}
async function handleWelcomeModal(interaction, client) {
    const isBotOwner = (0, constants_1.isOwner)(interaction.user.id);
    if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
        await interaction.reply({ content: 'Missing permission.', ephemeral: true });
        return;
    }
    const channelId = interaction.fields.getTextInputValue('welcome_channel') || null;
    const message = interaction.fields.getTextInputValue('welcome_message') || null;
    await client.prisma.guild.upsert({
        where: { id: interaction.guildId },
        update: { welcomeChannelId: channelId },
        create: { id: interaction.guildId, name: interaction.guild?.name, welcomeChannelId: channelId },
    });
    if (message) {
        await client.prisma.guildSettings.upsert({
            where: { guildId: interaction.guildId },
            update: { welcomeMessage: message },
            create: { guildId: interaction.guildId, welcomeMessage: message },
        });
    }
    await interaction.reply({ content: `Welcome settings saved. Channel: ${channelId || '(none)'}`, ephemeral: true });
}
async function handleModModal(interaction, client) {
    const isBotOwner = (0, constants_1.isOwner)(interaction.user.id);
    if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
        await interaction.reply({ content: 'Missing permission.', ephemeral: true });
        return;
    }
    const channelId = interaction.fields.getTextInputValue('modlog_channel') || null;
    await client.prisma.guild.upsert({
        where: { id: interaction.guildId },
        update: { modLogChannelId: channelId },
        create: { id: interaction.guildId, name: interaction.guild?.name, modLogChannelId: channelId },
    });
    await interaction.reply({ content: `Mod log channel set to ${channelId || '(none)'}`, ephemeral: true });
}
//# sourceMappingURL=interactionCreate.js.map