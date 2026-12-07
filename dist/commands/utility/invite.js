"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('invite')
        .setDescription('Create an invite to this channel')
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.CreateInstantInvite),
    async execute(interaction) {
        if (!interaction.channel || !('createInvite' in interaction.channel)) {
            await interaction.reply({ content: 'Cannot create invite here.', ephemeral: true });
            return;
        }
        const invite = await interaction.channel.createInvite({ maxAge: 3600, maxUses: 0 });
        await interaction.reply({ content: `Invite: ${invite.url}` });
    },
};
//# sourceMappingURL=invite.js.map