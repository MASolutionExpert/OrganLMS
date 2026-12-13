// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import {
  LayoutDashboard, GraduationCap, Users, GitBranch,
  BarChart3, BookOpen, History, User, Settings,
  ClipboardCheck,
} from 'lucide-react'
import Sidebar, { type SidebarNavItem } from '@/components/layout/Sidebar'

const MAIN_NAV: SidebarNavItem[] = [
  { to: '/home',                 label: 'داشبورد',                    icon: LayoutDashboard },
  { to: '/batches',              label: 'گروه‌ها',                      icon: GitBranch },
  { to: '/users',                label: 'مدیریت کاربران',                 icon: Users },
  { to: '/content',              label: 'دوره‌ها و محتوا',            icon: BookOpen },
  { to: '/course-progress',      label: 'پیشرفت و بررسی دوره',     icon: ClipboardCheck },
  { to: '/academic-setup',       label: 'ساختار آموزشی',           icon: GraduationCap, disabled: true },
  { to: '/reporting',            label: 'گزارش‌ها',                    icon: BarChart3,     disabled: true },
  { to: '/audit-logs',           label: 'گزارش‌های حسابرسی',                   icon: History,       disabled: true },
]

const SETTINGS_NAV: SidebarNavItem[] = [
  { to: '/profile',           label: 'پروفایل',           icon: User },
  { to: '/account-settings',  label: 'تنظیمات حساب',  icon: Settings, disabled: true },
]

interface InstituteAdminSidebarProps {
  readonly collapsed: boolean
  readonly onToggle?: () => void
}

export default function InstituteAdminSidebar({ collapsed, onToggle }: InstituteAdminSidebarProps) {
  return (
    <Sidebar
      basePath="/org-admin"
      navItems={MAIN_NAV}
      settingsItems={SETTINGS_NAV}
      settingsLabel="حساب کاربری"
      collapsed={collapsed}
      onToggle={onToggle}
    />
  )
}
