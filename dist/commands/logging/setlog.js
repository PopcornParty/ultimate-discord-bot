"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('setlog')
        .setDescription('Set the moderation log channel')
        .addChannelOption(o => o.setName('channel').setDescription('Log channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        const channel = interaction.options.getChannel('channel', true);
        await client.prisma.guild.upsert({
            where: { id: interaction.guildId },
            update: { modLogChannelId: channel.id },
            create: { id: interaction.guildId, name: interaction.guild?.name, modLogChannelId: channel.id },
        });
        await interaction.reply({ content: `Mod log channel set to ${channel}.` });
    },
};
//# sourceMappingURL=setlog.js.map