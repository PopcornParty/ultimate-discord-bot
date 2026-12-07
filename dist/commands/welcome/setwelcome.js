"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('setwelcome')
        .setDescription('Set the welcome channel and optional message')
        .addChannelOption(o => o.setName('channel').setDescription('Welcome channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setRequired(true))
        .addStringOption(o => o.setName('message').setDescription('Welcome message ({user} {server})'))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        const channel = interaction.options.getChannel('channel', true);
        const message = interaction.options.getString('message');
        await client.prisma.guild.upsert({
            where: { id: interaction.guildId },
            update: { welcomeChannelId: channel.id },
            create: { id: interaction.guildId, name: interaction.guild?.name, welcomeChannelId: channel.id },
        });
        if (message) {
            await client.prisma.guildSettings.upsert({
                where: { guildId: interaction.guildId },
                update: { welcomeMessage: message },
                create: { guildId: interaction.guildId, welcomeMessage: message },
            });
        }
        await interaction.reply({ content: `Welcome channel set to ${channel}.` });
    },
};
//# sourceMappingURL=setwelcome.js.map