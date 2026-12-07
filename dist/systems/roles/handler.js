"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleRoleButton = handleRoleButton;
exports.handleRoleSelect = handleRoleSelect;
async function handleRoleButton(interaction, client) {
    const parts = interaction.customId.split('_');
    const roleId = parts[2];
    if (!roleId || !interaction.guild || !interaction.member) {
        await interaction.reply({ content: 'Invalid role button.', ephemeral: true });
        return;
    }
    const member = interaction.guild.members.cache.get(interaction.user.id) || await interaction.guild.members.fetch(interaction.user.id);
    const role = interaction.guild.roles.cache.get(roleId);
    if (!role) {
        await interaction.reply({ content: 'Role no longer exists.', ephemeral: true });
        return;
    }
    try {
        if (member.roles.cache.has(roleId)) {
            await member.roles.remove(role);
            await interaction.reply({ content: `Removed role **${role.name}**.`, ephemeral: true });
        }
        else {
            await member.roles.add(role);
            await interaction.reply({ content: `Added role **${role.name}**.`, ephemeral: true });
        }
    }
    catch (err) {
        console.error(err);
        await interaction.reply({ content: 'Failed to update role. Check bot permissions and role hierarchy.', ephemeral: true });
    }
}
async function handleRoleSelect(interaction, client) {
    if (!interaction.guild || !interaction.member) {
        await interaction.reply({ content: 'Invalid context.', ephemeral: true });
        return;
    }
    const selected = interaction.values;
    const member = interaction.guild.members.cache.get(interaction.user.id) || await interaction.guild.members.fetch(interaction.user.id);
    try {
        for (const roleId of selected) {
            const role = interaction.guild.roles.cache.get(roleId);
            if (role && !member.roles.cache.has(roleId)) {
                await member.roles.add(role);
            }
        }
        await interaction.reply({ content: `Updated roles successfully.`, ephemeral: true });
    }
    catch (err) {
        console.error(err);
        await interaction.reply({ content: 'Failed to update roles.', ephemeral: true });
    }
}
//# sourceMappingURL=handler.js.map