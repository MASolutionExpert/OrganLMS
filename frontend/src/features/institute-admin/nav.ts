// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

const TITLE_MAP: Record<string, string> = {
  '/institute-admin/home': 'Dashboard',
  '/institute-admin/users': 'مدیریت کاربران',
  '/institute-admin/teachers': 'فهرست مربیان',
  '/institute-admin/students': 'فهرست فراگیران',
  '/institute-admin/batches': 'فهرست گروه‌ها',
  '/institute-admin/course-progress': 'پیشرفت و بررسی دوره',
  // Live route prefix is /org-admin (see ROLE_PATHS); the /institute-admin keys
  // above predate that rename and no longer match any real pathname.
  '/org-admin/course-progress': 'پیشرفت و بررسی دوره',
  '/institute-admin/academic-setup': 'ساختار آموزشی',
  '/institute-admin/assessment': 'ارزشیابی‌ها و گواهینامه',
  '/institute-admin/interview': 'Interview',
  '/institute-admin/content': 'دوره‌ها و محتوا',
  '/institute-admin/calendar': 'تقویم و زمان‌بندی',
  '/institute-admin/sessions': 'Sessions',
  '/institute-admin/reporting': 'Reporting',
  '/institute-admin/notifications': 'Notifications',
  '/institute-admin/audit-logs': 'گزارش‌های حسابرسی',
  '/institute-admin/profile': 'Profile',
  '/institute-admin/account-settings': 'تنظیمات حساب',
  '/institute-admin/change-password': 'تغییر رمز عبور',
}

export function getInstituteAdminTitle(pathname: string): string {
  return TITLE_MAP[pathname] ?? 'مدیر سازمان'
}
