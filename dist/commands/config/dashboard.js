"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const config_1 = __importDefault(require("./config"));
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('dashboard')
        .setDescription('Open the interactive settings dashboard for this server'),
    execute: config_1.default.execute,
};
//# sourceMappingURL=dashboard.js.map