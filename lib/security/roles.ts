export const ROLE_HIERARCHY = [
  'super_admin',
  'admin',
  'editor',
  'author',
  'contributor',
  'seo_manager',
  'media_manager',
] as const;

export function isAdminOrSuperAdmin(user: any): boolean {
  const slug = user?.role?.slug;
  return slug === 'super_admin' || slug === 'admin';
}

export function canPublishContent(user: any): boolean {
  const slug = user?.role?.slug;
  return slug === 'super_admin' || slug === 'admin' || slug === 'editor';
}

export function canManageSystemSettings(user: any): boolean {
  const slug = user?.role?.slug;
  return slug === 'super_admin';
}

export function canManageContentType(user: any, _module?: string): boolean {
  if (!user || user.status !== 'active') return false;
  return Boolean(user.role?.slug);
}
