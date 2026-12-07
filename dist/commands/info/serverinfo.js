"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('Show information about the server'),
    async execute(interaction) {
        const guild = interaction.guild;
        if (!guild)
            return;
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle(guild.name)
            .setThumbnail(guild.iconURL())
            .addFields({ name: 'Owner', value: `<@${guild.ownerId}>`, inline: true }, { name: 'Members', value: `${guild.memberCount}`, inline: true }, { name: 'Channels', value: `${guild.channels.cache.size}`, inline: true }, { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true }, { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true }, { name: 'Boosts', value: `${guild.premiumSubscriptionCount || 0}`, inline: true })
            .setColor(0xff0000);
        await interaction.reply({ embeds: [embed] });
    },
};
//# sourceMappingURL=serverinfo.js.map