// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect } from 'vitest'
import { getInstituteAdminTitle } from '@/features/institute-admin/nav'

describe('getInstituteAdminTitle', () => {
  it('returns correct title for known paths', () => {
    expect(getInstituteAdminTitle('/institute-admin/home')).toBe('Dashboard')
    expect(getInstituteAdminTitle('/institute-admin/users')).toBe('مدیریت کاربران')
    expect(getInstituteAdminTitle('/institute-admin/teachers')).toBe('فهرست مربیان')
    expect(getInstituteAdminTitle('/institute-admin/students')).toBe('فهرست فراگیران')
    expect(getInstituteAdminTitle('/institute-admin/batches')).toBe('فهرست گروه‌ها')
    expect(getInstituteAdminTitle('/institute-admin/course-progress')).toBe('پیشرفت و بررسی دوره')
    expect(getInstituteAdminTitle('/org-admin/course-progress')).toBe('پیشرفت و بررسی دوره')
    expect(getInstituteAdminTitle('/institute-admin/academic-setup')).toBe('ساختار آموزشی')
    expect(getInstituteAdminTitle('/institute-admin/assessment')).toBe('ارزشیابی‌ها و گواهینامه')
    expect(getInstituteAdminTitle('/institute-admin/interview')).toBe('Interview')
    expect(getInstituteAdminTitle('/institute-admin/content')).toBe('دوره‌ها و محتوا')
    expect(getInstituteAdminTitle('/institute-admin/sessions')).toBe('Sessions')
    expect(getInstituteAdminTitle('/institute-admin/reporting')).toBe('Reporting')
    expect(getInstituteAdminTitle('/institute-admin/audit-logs')).toBe('گزارش‌های حسابرسی')
    expect(getInstituteAdminTitle('/institute-admin/profile')).toBe('Profile')
    expect(getInstituteAdminTitle('/institute-admin/account-settings')).toBe('تنظیمات حساب')
    expect(getInstituteAdminTitle('/institute-admin/change-password')).toBe('تغییر رمز عبور')
  })

  it('returns fallback for unknown paths', () => {
    expect(getInstituteAdminTitle('/institute-admin/unknown')).toBe('مدیر سازمان')
    expect(getInstituteAdminTitle('')).toBe('مدیر سازمان')
    expect(getInstituteAdminTitle('/other')).toBe('مدیر سازمان')
  })
})
