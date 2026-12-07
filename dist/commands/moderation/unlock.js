"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('unlock')
        .setDescription('Unlock a channel')
        .addChannelOption(o => o.setName('channel').setDescription('Channel to unlock').addChannelTypes(discord_js_1.ChannelType.GuildText))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageChannels),
    async execute(interaction, client) {
        const channel = (interaction.options.getChannel('channel') || interaction.channel);
        if (!channel || !('permissionOverwrites' in channel)) {
            await interaction.reply({ content: 'Cannot unlock this channel.', ephemeral: true });
            return;
        }
        await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: null });
        await interaction.reply({ content: `Unlocked ${channel}.` });
    },
};
//# sourceMappingURL=unlock.js.map