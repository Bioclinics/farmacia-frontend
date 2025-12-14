export const RolesEnum = {
  ROOT: 1,
  ADMIN: 2,
  STAFF: 3,
} as const;

export type RolesEnum = (typeof RolesEnum)[keyof typeof RolesEnum];

export const RolesNames: Record<RolesEnum, string> = {
  [RolesEnum.ROOT]: 'root',
  [RolesEnum.ADMIN]: 'admin',
  [RolesEnum.STAFF]: 'staff',
};
