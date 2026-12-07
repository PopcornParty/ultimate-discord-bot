"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyGuildIdentity = applyGuildIdentity;
async function applyGuildIdentity(client, guildId, me) {
    if (!me)
        return;
    const guild = await client.prisma.guild.findUnique({ where: { id: guildId } });
    if (!guild)
        return;
    try {
        if (guild.botNickname) {
            await me.setNickname(guild.botNickname);
        }
    }
    catch (err) {
        console.error(`Failed to apply identity in ${guildId}:`, err);
    }
}
//# sourceMappingURL=identity.js.map