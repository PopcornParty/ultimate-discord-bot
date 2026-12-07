"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('removerole')
        .setDescription('Remove a role from a member')
        .addUserOption(o => o.setName('user').setDescription('Member').setRequired(true))
        .addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageRoles),
    async execute(interaction) {
        const user = interaction.options.getUser('user', true);
        const role = interaction.options.getRole('role', true);
        const member = await interaction.guild.members.fetch(user.id);
        await member.roles.remove(role.id);
        await interaction.reply({ content: `Removed ${role} from ${user}.` });
    },
};
//# sourceMappingURL=removerole.js.map