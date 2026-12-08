"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("./client");
const dotenv = __importStar(require("dotenv"));
dotenv.config();
async function main() {
    if (!process.env.DISCORD_TOKEN) {
        console.error('Missing DISCORD_TOKEN in environment. Copy .env.example to .env and fill in your values.');
        process.exit(1);
    }
    if (!process.env.CLIENT_ID) {
        console.error('Missing CLIENT_ID in environment.');
        process.exit(1);
    }
    try {
        await client_1.client.loadCommands();
        await client_1.client.loadEvents();
        console.log(`Loaded ${client_1.client.commands.size} commands.`);
        // Publish slash commands automatically so hosts without an interactive shell
        // can deploy them whenever the bot starts.
        await client_1.client.deployCommands();
        await client_1.client.login(process.env.DISCORD_TOKEN);
        console.log('Bot is ready!');
    }
    catch (error) {
        console.error('Failed to start bot:', error);
        process.exit(1);
    }
}
main();
process.on('unhandledRejection', (error) => {
    console.error('Unhandled promise rejection:', error);
});
process.on('uncaughtException', (error) => {
    console.error('Uncaught exception:', error);
});
//# sourceMappingURL=index.js.map