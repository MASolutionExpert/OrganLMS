// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { useMemo } from 'react'
import { Users, GraduationCap, ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getStoredOrganizations } from '@/lib/auth'
import OrganizationAnalytics from './analytics/OrganizationAnalytics'

export default function InstituteAdminDashboard() {
  const navigate = useNavigate()

  const orgId = useMemo(() => {
    const id = getStoredOrganizations()[0]?.id
    return id ? String(id) : ''
  }, [])

  return (
    <div className="w-full max-w-6xl xl:max-w-7xl mx-auto animate-fade-in space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">داشبورد سازمان</h1>
        <p className="text-slate-600 mt-1">نمای کلی عملکرد آموزشی سازمان</p>
      </div>

      {/* Select Primary Task */}
      <div>
        <h3 className="font-semibold text-slate-800 mb-3">انتخاب تکلیف اصلی</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { label: 'مدیریت کاربران', sub: 'مربیان و فراگیران', path: '/org-admin/users', icon: Users },
            { label: 'دوره‌ها و محتوا', sub: 'فهرست دوره‌ها، کتابخانه محتوا', path: '/org-admin/content', icon: GraduationCap },
          ].map(({ label, sub, path, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => navigate(path)}
              className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-brand-teal/30 transition-all text-start"
            >
              <div className="h-12 w-12 rounded-xl bg-brand-teal/10 flex items-center justify-center">
                <Icon className="h-6 w-6 text-brand-teal" />
              </div>
              <div>
                <p className="font-semibold text-slate-800">{label}</p>
                <p className="text-sm text-slate-500">{sub}</p>
              </div>
              <ChevronLeft className="h-5 w-5 text-slate-400 ms-auto" />
            </button>
          ))}
        </div>
      </div>

      {/* Detailed analytics — status breakdowns and distribution charts */}
      {orgId && (
        <div>
          <h3 className="font-semibold text-slate-800 mb-3">تحلیل‌ها</h3>
          <OrganizationAnalytics orgId={orgId} />
        </div>
      )}
    </div>
  )
}
