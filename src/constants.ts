export const PERMANENT_OWNER_ID = '1438172505423478916';

export function isOwner(userId: string): boolean {
  return userId === PERMANENT_OWNER_ID;
}
