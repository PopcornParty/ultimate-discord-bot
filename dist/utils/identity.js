"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyGuildIdentity = applyGuildIdentity;
const discord_js_1 = require("discord.js");
async function applyGuildIdentity(client, guildId, me, options = {}) {
    if (!me)
        return;
    const guild = await client.prisma.guild.findUnique({ where: { id: guildId } });
    if (!guild)
        return;
    const body = {
        nick: guild.botNickname || null,
    };
    if (guild.botAvatarUrl) {
        const url = new URL(guild.botAvatarUrl);
        if (url.protocol !== 'https:' && url.protocol !== 'http:')
            throw new Error('Avatar URL must use HTTPS or HTTP.');
        const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10000) });
        if (!response.ok)
            throw new Error(`Avatar image returned HTTP ${response.status}.`);
        const contentType = response.headers.get('content-type')?.split(';')[0].trim() || '';
        if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(contentType)) {
            throw new Error('Avatar must be a PNG, JPG, WEBP or GIF image.');
        }
        const image = Buffer.from(await response.arrayBuffer());
        if (!image.length || image.length > 8 * 1024 * 1024)
            throw new Error('Avatar image must be smaller than 8 MB.');
        body.avatar = `data:${contentType};base64,${image.toString('base64')}`;
    }
    else if (options.resetAvatar) {
        body.avatar = null;
    }
    await client.rest.patch(discord_js_1.Routes.guildMember(guildId, '@me'), { body });
}
//# sourceMappingURL=identity.js.map