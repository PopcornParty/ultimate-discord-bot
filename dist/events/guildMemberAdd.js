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
        if (settings?.welcomeChannelId) {
            const channel = guild.channels.cache.get(settings.welcomeChannelId);
            if (channel && channel.isTextBased() && 'send' in channel) {
                const replace = (value) => value.split('{user}').join(member.toString()).split('{server}').join(guild.name).split('{count}').join(guild.memberCount.toString());
                const message = settings.settings?.welcomeMessage ? replace(settings.settings.welcomeMessage) : '';
                let embed;
                try {
                    const config = JSON.parse(settings.settings?.welcomeEmbed || '{}');
                    if (config.title || config.description) {
                        embed = new discord_js_1.EmbedBuilder().setColor(/^#[0-9a-fA-F]{6}$/.test(config.color || '') ? config.color : '#e53935');
                        if (config.title)
                            embed.setTitle(replace(config.title));
                        if (config.description)
                            embed.setDescription(replace(config.description));
                    }
                }
                catch { }
                if (message || embed)
                    await channel.send({ content: message || undefined, embeds: embed ? [embed] : [] }).catch(() => { });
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