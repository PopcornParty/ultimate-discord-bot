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
  questions: { label: string; style: 'short' | 'paragraph'; required: boolean }[];
}

const DEFAULT_CATEGORIES: TicketCategoryConfig[] = [
  { id: 'general', name: 'General Support', description: 'General help and questions' },
  { id: 'report', name: 'Player Report', description: 'Report a player' },
  { id: 'purchase', name: 'Purchase / Payment Support', description: 'Billing and purchase help' },
  { id: 'spawner', name: 'Spawner Team', description: 'Spawner Team only', special: 'spawner' },
];

const DEFAULT_FORMS: Record<string, AppFormConfig> = {
  builder: { type: 'builder', title: 'Builder Application', description: 'Apply to become a Builder', enabled: true, questions: [{ label: 'Why do you want to be a Builder?', style: 'paragraph', required: true }, { label: 'Experience with building?', style: 'paragraph', required: true }, { label: 'Timezone / availability?', style: 'short', required: true }] },
  staff: { type: 'staff', title: 'Staff Application', description: 'Apply to join the Staff team', enabled: true, questions: [{ label: 'Why do you want to be Staff?', style: 'paragraph', required: true }, { label: 'Previous staff experience?', style: 'paragraph', required: false }, { label: 'Age?', style: 'short', required: true }] },
  partner: { type: 'partner', title: 'Partner Manager Application', description: 'Apply to be a Partner Manager', enabled: true, questions: [{ label: 'Why do you want this role?', style: 'paragraph', required: true }, { label: 'Experience with partnerships?', style: 'paragraph', required: false }] },
};

export async function getDashboardConfig(client: UltimateClient, guildId: string): Promise<DashboardConfig> {
  const guild = await client.prisma.guild.findUnique({ where: { id: guildId } });
  if (!guild?.dashboardConfig) return { ticketCategories: structuredClone(DEFAULT_CATEGORIES), appForms: structuredClone(DEFAULT_FORMS) };
  try {
    const parsed = JSON.parse(guild.dashboardConfig);
    return { ...parsed, ticketCategories: parsed.ticketCategories || structuredClone(DEFAULT_CATEGORIES), appForms: parsed.appForms || structuredClone(DEFAULT_FORMS) };
  } catch { return { ticketCategories: structuredClone(DEFAULT_CATEGORIES), appForms: structuredClone(DEFAULT_FORMS) }; }
}

export async function saveDashboardConfig(client: UltimateClient, guildId: string, config: DashboardConfig) {
  await client.prisma.guild.upsert({ where: { id: guildId }, update: { dashboardConfig: JSON.stringify(config) }, create: { id: guildId, name: 'Unknown', dashboardConfig: JSON.stringify(config) } });
}

export function getDefaults() { return { categories: DEFAULT_CATEGORIES, forms: DEFAULT_FORMS }; }
