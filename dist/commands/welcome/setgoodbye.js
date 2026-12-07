"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('setgoodbye')
        .setDescription('Set the goodbye channel')
        .addChannelOption(o => o.setName('channel').setDescription('Goodbye channel').addChannelTypes(discord_js_1.ChannelType.GuildText).setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageGuild),
    async execute(interaction, client) {
        const channel = interaction.options.getChannel('channel', true);
        await client.prisma.guild.upsert({
            where: { id: interaction.guildId },
            update: { goodbyeChannelId: channel.id },
            create: { id: interaction.guildId, name: interaction.guild?.name, goodbyeChannelId: channel.id },
        });
        await interaction.reply({ content: `Goodbye channel set to ${channel}.` });
    },
};
//# sourceMappingURL=setgoodbye.js.map