"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseGiveawayData = parseGiveawayData;
exports.serializeGiveawayData = serializeGiveawayData;
exports.pickGiveawayWinners = pickGiveawayWinners;
function parseGiveawayData(raw) {
    const parsed = JSON.parse(raw || '[]');
    if (Array.isArray(parsed))
        return { entrants: parsed.filter((id) => typeof id === 'string') };
    if (!parsed || typeof parsed !== 'object')
        return { entrants: [] };
    return {
        entrants: Array.isArray(parsed.entrants)
            ? parsed.entrants.filter((id) => typeof id === 'string')
            : [],
        winnerOverride: typeof parsed.winnerOverride === 'string' ? parsed.winnerOverride : undefined,
        winnerOverrideBy: typeof parsed.winnerOverrideBy === 'string' ? parsed.winnerOverrideBy : undefined,
        winnerOverrideAt: typeof parsed.winnerOverrideAt === 'string' ? parsed.winnerOverrideAt : undefined,
    };
}
function serializeGiveawayData(data) {
    return JSON.stringify({
        entrants: [...new Set(data.entrants)],
        ...(data.winnerOverride ? { winnerOverride: data.winnerOverride } : {}),
        ...(data.winnerOverrideBy ? { winnerOverrideBy: data.winnerOverrideBy } : {}),
        ...(data.winnerOverrideAt ? { winnerOverrideAt: data.winnerOverrideAt } : {}),
    });
}
function pickGiveawayWinners(raw, winnerCount) {
    const data = parseGiveawayData(raw);
    const pool = [...new Set(data.entrants)];
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    if (data.winnerOverride && data.entrants.includes(data.winnerOverride)) {
        return [data.winnerOverride, ...pool.filter(id => id !== data.winnerOverride).slice(0, Math.max(0, winnerCount - 1))];
    }
    return pool.slice(0, Math.max(0, winnerCount));
}
//# sourceMappingURL=data.js.map