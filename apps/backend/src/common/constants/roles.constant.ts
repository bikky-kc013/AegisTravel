export const ROLES = {
  TOURIST: 'tourist',
  ADMIN: 'admin',
  AUTHORITY: 'authority',
  POLICE: 'police',
  TOURISM_OFFICIAL: 'tourism_official',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];
