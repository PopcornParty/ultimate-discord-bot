"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardConfig = getDashboardConfig;
exports.saveDashboardConfig = saveDashboardConfig;
exports.getDefaults = getDefaults;
const DEFAULT_CATEGORIES = [
    { id: 'general', name: 'General Support', description: 'General help and questions' },
    { id: 'report', name: 'Player Report', description: 'Report a player' },
    { id: 'purchase', name: 'Purchase / Payment Support', description: 'Billing and purchase help' },
    { id: 'spawner', name: 'Spawner Team', description: 'Spawner Team only', special: 'spawner' },
];
const DEFAULT_FORMS = {
    builder: { type: 'builder', title: 'Builder Application', description: 'Apply to become a Builder', enabled: true, questions: [{ label: 'Why do you want to be a Builder?', style: 'paragraph', required: true }, { label: 'Experience with building?', style: 'paragraph', required: true }, { label: 'Timezone / availability?', style: 'short', required: true }] },
    staff: { type: 'staff', title: 'Staff Application', description: 'Apply to join the Staff team', enabled: true, questions: [{ label: 'Why do you want to be Staff?', style: 'paragraph', required: true }, { label: 'Previous staff experience?', style: 'paragraph', required: false }, { label: 'Age?', style: 'short', required: true }] },
    partner: { type: 'partner', title: 'Partner Manager Application', description: 'Apply to be a Partner Manager', enabled: true, questions: [{ label: 'Why do you want this role?', style: 'paragraph', required: true }, { label: 'Experience with partnerships?', style: 'paragraph', required: false }] },
};
async function syncApplicationForms(client, guildId, config) {
    for (const form of Object.values(config.appForms || {})) {
        const id = `${guildId}_${form.type}`;
        await client.prisma.applicationForm.upsert({
            where: { id },
            update: {
                name: form.title,
                type: form.type,
                description: form.description,
                questions: JSON.stringify(form.questions),
                reviewChannelId: config.appReviewChannelId || null,
                enabled: form.enabled,
            },
            create: {
                id,
                guildId,
                name: form.title,
                type: form.type,
                description: form.description,
                questions: JSON.stringify(form.questions),
                reviewChannelId: config.appReviewChannelId || null,
                enabled: form.enabled,
            },
        });
    }
}
async function getDashboardConfig(client, guildId) {
    const guild = await client.prisma.guild.upsert({ where: { id: guildId }, update: {}, create: { id: guildId, name: 'Unknown' } });
    if (!guild.dashboardConfig) {
        const result = { ticketCategories: structuredClone(DEFAULT_CATEGORIES), appForms: structuredClone(DEFAULT_FORMS) };
        await syncApplicationForms(client, guildId, result);
        return result;
    }
    try {
        const parsed = JSON.parse(guild.dashboardConfig);
        const result = { ...parsed, ticketCategories: parsed.ticketCategories || structuredClone(DEFAULT_CATEGORIES), appForms: parsed.appForms || structuredClone(DEFAULT_FORMS) };
        await syncApplicationForms(client, guildId, result);
        return result;
    }
    catch {
        const result = { ticketCategories: structuredClone(DEFAULT_CATEGORIES), appForms: structuredClone(DEFAULT_FORMS) };
        await syncApplicationForms(client, guildId, result);
        return result;
    }
}
async function saveDashboardConfig(client, guildId, config) {
    await client.prisma.guild.upsert({ where: { id: guildId }, update: { dashboardConfig: JSON.stringify(config) }, create: { id: guildId, name: 'Unknown', dashboardConfig: JSON.stringify(config) } });
    await syncApplicationForms(client, guildId, config);
}
function getDefaults() { return { categories: DEFAULT_CATEGORIES, forms: DEFAULT_FORMS }; }
//# sourceMappingURL=config.js.map