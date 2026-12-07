"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('lock')
        .setDescription('Lock a channel (deny Send Messages for @everyone)')
        .addChannelOption(o => o.setName('channel').setDescription('Channel to lock').addChannelTypes(discord_js_1.ChannelType.GuildText))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageChannels),
    async execute(interaction, client) {
        const channel = (interaction.options.getChannel('channel') || interaction.channel);
        if (!channel || !('permissionOverwrites' in channel)) {
            await interaction.reply({ content: 'Cannot lock this channel.', ephemeral: true });
            return;
        }
        await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false });
        await interaction.reply({ content: `Locked ${channel}.` });
    },
};
//# sourceMappingURL=lock.js.map