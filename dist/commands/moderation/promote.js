"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const permissions_1 = require("../../systems/staff/permissions");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('promote')
        .setDescription('Promote a staff member by one configured rank')
        .addUserOption(o => o.setName('user').setDescription('Staff member to promote').setRequired(true))
        .addStringOption(o => o.setName('message').setDescription('Optional message for the staff movements log').setMaxLength(500).setRequired(false)),
    async execute(interaction, client) {
        await (0, permissions_1.moveStaffRank)(interaction, client, 'promote');
    },
};
//# sourceMappingURL=promote.js.map