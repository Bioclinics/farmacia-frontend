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

// Helpers de autorización por rol. ROOT (Super Admin) tiene acceso total.
export const isAdmin = (idRole?: number | null): boolean =>
  idRole === RolesEnum.ROOT || idRole === RolesEnum.ADMIN;

export const canSell = (idRole?: number | null): boolean =>
  idRole === RolesEnum.ROOT ||
  idRole === RolesEnum.ADMIN ||
  idRole === RolesEnum.STAFF;
