"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const permissions_1 = require("../../systems/staff/permissions");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('demote')
        .setDescription('Demote a staff member by one configured rank')
        .addUserOption(o => o.setName('user').setDescription('Staff member to demote').setRequired(true))
        .addStringOption(o => o.setName('message').setDescription('Optional message for the staff movements log').setMaxLength(500).setRequired(false)),
    async execute(interaction, client) {
        await (0, permissions_1.moveStaffRank)(interaction, client, 'demote');
    },
};
//# sourceMappingURL=demote.js.map