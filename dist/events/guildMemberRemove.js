"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    name: discord_js_1.Events.GuildMemberRemove,
    async execute(member, client) {
        const settings = await client.prisma.guild.findUnique({
            where: { id: member.guild.id },
            include: { settings: true },
        });
        if (settings?.goodbyeChannelId && settings.settings?.goodbyeMessage) {
            const channel = member.guild.channels.cache.get(settings.goodbyeChannelId);
            if (channel && 'send' in channel) {
                const msg = settings.settings.goodbyeMessage
                    .replace('{user}', member.user.tag)
                    .replace('{server}', member.guild.name)
                    .replace('{count}', member.guild.memberCount.toString());
                await channel.send(msg).catch(() => { });
            }
        }
    },
};
//# sourceMappingURL=guildMemberRemove.js.map