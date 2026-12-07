"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check the bot latency'),
    async execute(interaction, client) {
        const sent = await interaction.reply({ content: 'Pinging...', fetchReply: true });
        const latency = sent.createdTimestamp - interaction.createdTimestamp;
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('Pong!')
            .setDescription(`**Bot Latency:** ${latency}ms\n**API Latency:** ${client.ws.ping}ms`)
            .setColor(0xff0000);
        await interaction.editReply({ content: '', embeds: [embed] });
    },
};
//# sourceMappingURL=ping.js.map