// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

const TITLE_MAP: Record<string, string> = {
  '/super-admin/home': 'Dashboard',
  '/super-admin/organizations': 'Organizations',
  '/super-admin/operators': 'Admins & Operators',
  '/super-admin/settings': 'Organization Settings',
  '/super-admin/logs': 'Login Logs',
  '/super-admin/profile': 'Profile',
  '/super-admin/change-password': 'Change Password',
}

export function getSuperAdminTitle(pathname: string): string {
  return TITLE_MAP[pathname] ?? 'Super Admin'
}
