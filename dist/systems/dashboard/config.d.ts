import { UltimateClient } from '../../client';
export interface DashboardConfig {
    staffRoleId?: string;
    spawnerRoleId?: string;
    builderReviewerRoleId?: string;
    staffReviewerRoleId?: string;
    partnerReviewerRoleId?: string;
    ticketManagerRoleId?: string;
    appReviewChannelId?: string;
    ticketLogChannelId?: string;
    ticketCategories?: TicketCategoryConfig[];
    appForms?: Record<string, AppFormConfig>;
}
export interface TicketCategoryConfig {
    id: string;
    name: string;
    description: string;
    staffRoleId?: string;
    categoryChannelId?: string;
    questions?: string[];
    special?: 'spawner';
}
export interface AppFormConfig {
    type: 'builder' | 'staff' | 'partner';
    title: string;
    description: string;
    enabled: boolean;
    questions: {
        label: string;
        style: 'short' | 'paragraph';
        required: boolean;
    }[];
}
export declare function getDashboardConfig(client: UltimateClient, guildId: string): Promise<DashboardConfig>;
export declare function saveDashboardConfig(client: UltimateClient, guildId: string, config: DashboardConfig): Promise<void>;
export declare function getDefaults(): {
    categories: TicketCategoryConfig[];
    forms: Record<string, AppFormConfig>;
};
