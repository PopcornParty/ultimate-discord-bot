"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('addrole')
        .setDescription('Add a role to a member')
        .addUserOption(o => o.setName('user').setDescription('Member').setRequired(true))
        .addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true))
        .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.ManageRoles),
    async execute(interaction) {
        const user = interaction.options.getUser('user', true);
        const role = interaction.options.getRole('role', true);
        const member = await interaction.guild.members.fetch(user.id);
        await member.roles.add(role.id);
        await interaction.reply({ content: `Added ${role} to ${user}.` });
    },
};
//# sourceMappingURL=addrole.js.map