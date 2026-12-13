export interface GiveawayEntryData {
    entrants: string[];
    winnerOverride?: string;
    winnerOverrideBy?: string;
    winnerOverrideAt?: string;
}
export declare function parseGiveawayData(raw: string | null): GiveawayEntryData;
export declare function serializeGiveawayData(data: GiveawayEntryData): string;
export declare function pickGiveawayWinners(raw: string | null, winnerCount: number): string[];
