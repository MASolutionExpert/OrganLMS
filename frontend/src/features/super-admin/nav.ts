// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

const TITLE_MAP: Record<string, string> = {
  '/super-admin/home': 'Dashboard',
  '/super-admin/organizations': 'Organizations',
  '/super-admin/operators': 'مدیران و اپراتورها',
  '/super-admin/settings': 'تنظیمات سازمان',
  '/super-admin/logs': 'لاگ‌های ورود',
  '/super-admin/profile': 'Profile',
  '/super-admin/change-password': 'تغییر رمز عبور',
}

export function getSuperAdminTitle(pathname: string): string {
  return TITLE_MAP[pathname] ?? 'مدیر ارشد'
}
