"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('nickname')
        .setDescription('Change a member nickname')
        .addUserOption(o => o.setName('user').setDescription('The member').setRequired(true))
        .addStringOption(o => o.setName('nick').setDescription('New nickname (leave empty to reset)').setRequired(false))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageNicknames),
    async execute(interaction, client) {
        const member = interaction.options.getMember('user');
        const nick = interaction.options.getString('nick');
        if (!interaction.guild || !member || !('setNickname' in member)) {
            await interaction.reply({ content: 'Member not found in this server.', ephemeral: true });
            return;
        }
        try {
            await member.setNickname(nick);
            await interaction.reply({ content: `Nickname updated for ${member.user.tag}.`, ephemeral: true });
        }
        catch (err) {
            await interaction.reply({ content: 'Failed to change nickname. Check bot permissions and role hierarchy.', ephemeral: true });
        }
    },
};
//# sourceMappingURL=nickname.js.map