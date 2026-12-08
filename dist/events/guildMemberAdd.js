"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    name: discord_js_1.Events.GuildMemberAdd,
    async execute(member, client) {
        const guild = member.guild;
        await client.prisma.guild.upsert({
            where: { id: guild.id },
            create: { id: guild.id, name: guild.name },
            update: { name: guild.name },
        });
        const settings = await client.prisma.guild.findUnique({
            where: { id: guild.id },
            include: { settings: true },
        });
        if (settings?.autoRoles) {
            try {
                const roles = JSON.parse(settings.autoRoles);
                for (const roleId of roles) {
                    const role = guild.roles.cache.get(roleId);
                    if (role)
                        await member.roles.add(role).catch(() => { });
                }
            }
            catch { }
        }
        if (settings?.welcomeChannelId && settings.settings?.welcomeMessage) {
            const channel = guild.channels.cache.get(settings.welcomeChannelId);
            if (channel && 'send' in channel) {
                const msg = settings.settings.welcomeMessage
                    .replace('{user}', member.toString())
                    .replace('{server}', guild.name)
                    .replace('{count}', guild.memberCount.toString());
                await channel.send(msg).catch(() => { });
            }
        }
        const autos = await client.prisma.automation.findMany({
            where: { guildId: guild.id, enabled: true, trigger: 'member_join' },
        });
        for (const auto of autos) {
            try {
                const actions = JSON.parse(auto.actions || '[]');
                for (const action of actions) {
                    if (action.type === 'add_role' && action.roleId) {
                        await member.roles.add(action.roleId).catch(() => { });
                    }
                }
            }
            catch { }
        }
    },
};
//# sourceMappingURL=guildMemberAdd.js.map