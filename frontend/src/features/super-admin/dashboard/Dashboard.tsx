// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Building2, GraduationCap, History, UserCog, Users } from 'lucide-react'
import PageCard from '@/components/ui/PageCard'
import StatCard from '@/components/ui/StatCard'
import { getPlatformStatsApi, type ApiPlatformStats } from '@/lib/api/superAdmin'
import { showToast } from '@/lib/toastApi'

const EMPTY_STATS: ApiPlatformStats = {
  total_organizations: 0,
  total_active_organizations: 0,
  total_new_organizations: 0,
  total_users: 0,
  total_staff: 0,
  total_org_admins: 0,
  total_students: 0,
  total_batches: 0,
  total_courses: 0,
  total_logins_30d: 0,
  top_organizations: [],
}

export default function Dashboard() {
  const [stats, setStats] = useState<ApiPlatformStats>(EMPTY_STATS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getPlatformStatsApi()
      .then((data) => {
        if (!cancelled) setStats(data)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          showToast(err instanceof Error ? err.message : 'Could not load platform stats.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-6">
      <PageCard title="Platform overview">
        {loading ? (
          <p className="text-slate-500">Loading stats…</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Organizations"
              value={stats.total_organizations}
              icon={Building2}
              iconClass="bg-amber-100 text-amber-700"
              hint={`${stats.total_active_organizations} active · ${stats.total_new_organizations} new in 30 days`}
            />
            <StatCard
              label="Users"
              value={stats.total_users}
              icon={Users}
              iconClass="bg-sky-100 text-sky-700"
              hint={`${stats.total_students} learners · ${stats.total_staff} staff`}
            />
            <StatCard
              label="Operator sign-ins (30d)"
              value={stats.total_logins_30d}
              icon={History}
              iconClass="bg-violet-100 text-violet-700"
              hint={`${stats.total_org_admins} organization admins`}
            />
            <StatCard
              label="Courses"
              value={stats.total_courses}
              icon={BookOpen}
              iconClass="bg-emerald-100 text-emerald-700"
              hint={`${stats.total_batches} batches`}
            />
          </div>
        )}
      </PageCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <PageCard title="Manage the platform">
          <div className="space-y-3">
            <Link
              to="/super-admin/organizations"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-amber-300 hover:bg-amber-50/50 transition-colors"
            >
              <Building2 className="h-5 w-5 text-amber-600" />
              <div>
                <p className="font-semibold text-slate-800">Organizations</p>
                <p className="text-sm text-slate-500">Create, edit and deactivate organizations.</p>
              </div>
            </Link>
            <Link
              to="/super-admin/operators"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-amber-300 hover:bg-amber-50/50 transition-colors"
            >
              <UserCog className="h-5 w-5 text-amber-600" />
              <div>
                <p className="font-semibold text-slate-800">Admins & Operators</p>
                <p className="text-sm text-slate-500">Make organization admins and operators.</p>
              </div>
            </Link>
            <Link
              to="/super-admin/settings"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-amber-300 hover:bg-amber-50/50 transition-colors"
            >
              <GraduationCap className="h-5 w-5 text-amber-600" />
              <div>
                <p className="font-semibold text-slate-800">Organization settings</p>
                <p className="text-sm text-slate-500">Contact details, code, industry and status.</p>
              </div>
            </Link>
          </div>
        </PageCard>

        <PageCard title="Recent operator logins">
          <p className="text-sm text-slate-500">
            Operator sign-ins are recorded per organization. Open{' '}
            <Link to="/super-admin/logs" className="text-amber-700 font-medium hover:underline">
              Login Logs
            </Link>{' '}
            to review them.
          </p>
        </PageCard>
      </div>
    </div>
  )
}
