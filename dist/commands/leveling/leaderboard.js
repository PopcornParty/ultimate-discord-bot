"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('Show the XP leaderboard'),
    async execute(interaction, client) {
        const rows = await client.prisma.level.findMany({
            where: { guildId: interaction.guildId },
            orderBy: [{ level: 'desc' }, { xp: 'desc' }],
            take: 10,
        });
        const lines = rows.map((r, i) => `**${i + 1}.** <@${r.userId}> — Level ${r.level} (${r.xp} XP)`);
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle('Leaderboard')
            .setDescription(lines.join('\n') || 'No data yet.')
            .setColor(0xff0000);
        await interaction.reply({ embeds: [embed] });
    },
};
//# sourceMappingURL=leaderboard.js.map