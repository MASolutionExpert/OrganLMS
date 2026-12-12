// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { Building2, History, LayoutDashboard, Settings, User, UserCog } from 'lucide-react'
import Sidebar, { type SidebarNavItem } from '@/components/layout/Sidebar'

const MAIN_NAV: SidebarNavItem[] = [
  { to: '/home', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/organizations', label: 'Organizations', icon: Building2 },
  { to: '/operators', label: 'Admins & Operators', icon: UserCog },
  { to: '/logs', label: 'Login Logs', icon: History },
]

const SETTINGS_NAV: SidebarNavItem[] = [
  { to: '/settings', label: 'Organization Settings', icon: Settings },
  { to: '/profile', label: 'Profile', icon: User },
]

interface SuperAdminSidebarProps {
  readonly collapsed: boolean
  readonly onToggle?: () => void
}

export default function SuperAdminSidebar({ collapsed, onToggle }: SuperAdminSidebarProps) {
  return (
    <Sidebar
      basePath="/super-admin"
      navItems={MAIN_NAV}
      settingsItems={SETTINGS_NAV}
      settingsLabel="Platform"
      collapsed={collapsed}
      onToggle={onToggle}
    />
  )
}
