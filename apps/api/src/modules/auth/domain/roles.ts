/** Canonical role names. Seeded into the `roles` table. */
export const RoleNames = {
  Customer: 'Customer',
  Worker: 'Worker',
  Society: 'Society',
  Admin: 'Admin',
  Support: 'Support',
} as const;

export type RoleName = (typeof RoleNames)[keyof typeof RoleNames];
