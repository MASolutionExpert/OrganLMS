// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { GitBranch, UserCog, Users, BookOpen, BarChart3, PieChart, AlertCircle } from 'lucide-react'
import StatCard from '@/components/ui/StatCard'
import ChartCard from '@/components/ui/charts/ChartCard'
import BarChart from '@/components/ui/charts/BarChart'
import DonutChart from '@/components/ui/charts/DonutChart'
import StatusDonutCard from './StatusDonutCard'
import OrganizationAnalyticsSkeleton from './OrganizationAnalyticsSkeleton'
import { paletteColor } from './palette'
import { useOrganizationAnalytics } from './useOrganizationAnalytics'

interface OrganizationAnalyticsProps {
  orgId: string
}

/**
 * Analytics panel for the organization KPI dashboard: summary metrics, active/inactive
 * status donuts, and distribution charts (students per batch, staff by role,
 * courses per batch). Composes the generic chart primitives — no chart lib.
 */
export default function OrganizationAnalytics({ orgId }: OrganizationAnalyticsProps) {
  const { loading, error, data } = useOrganizationAnalytics(orgId)

  if (loading) {
    return <OrganizationAnalyticsSkeleton />
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="h-8 w-8 text-slate-300 mb-3" />
        <p className="text-slate-500">تحلیل‌های این سازمان بارگذاری نشد.</p>
      </div>
    )
  }

  const { totals, status, studentsPerBatch, staffByRole, coursesPerBatch } = data
  const activeRate = (split: { active: number; inactive: number }) => {
    const total = split.active + split.inactive
    return total > 0 ? `${Math.round((split.active / total) * 100)}% فعال` : undefined
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Summary metrics ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="گروه‌ها"
          value={totals.batches}
          icon={GitBranch}
          iconClass="bg-brand-teal/10 text-brand-teal"
          hint={activeRate(status.batches)}
        />
        <StatCard
          label="کارکنان"
          value={totals.staff}
          icon={UserCog}
          iconClass="bg-violet-500/10 text-violet-600"
          hint={activeRate(status.staff)}
        />
        <StatCard
          label="فراگیران"
          value={totals.students}
          icon={Users}
          iconClass="bg-brand-blue/10 text-brand-blue"
          hint={activeRate(status.students)}
        />
        <StatCard
          label="دوره‌های تخصیص‌یافته"
          value={totals.courses}
          icon={BookOpen}
          iconClass="bg-amber-500/10 text-amber-600"
        />
      </div>

      {/* ── Active / inactive status ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatusDonutCard title="وضعیت گروه‌ها" icon={GitBranch} split={status.batches} />
        <StatusDonutCard title="وضعیت کارکنان" icon={UserCog} split={status.staff} />
        <StatusDonutCard title="وضعیت فراگیران" icon={Users} split={status.students} />
      </div>

      {/* ── Distributions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard
          title="فراگیران هر گروه"
          subtitle="پراکندگی ثبت‌نام در گروه‌ها"
          icon={BarChart3}
        >
          <BarChart
            data={studentsPerBatch}
            color={paletteColor(0)}
            emptyText="هنوز فراگیری ثبت‌نام نکرده است."
          />
        </ChartCard>

        <ChartCard
          title="کارکنان بر اساس نقش"
          subtitle={`${totals.staff.toLocaleString()} مجموع کارکنان`}
          icon={PieChart}
        >
          {staffByRole.length > 0 ? (
            <DonutChart
              size={150}
              data={staffByRole.map((r, i) => ({
                label: r.label,
                value: r.value,
                color: paletteColor(i),
              }))}
            />
          ) : (
            <p className="text-[13px] text-slate-400 py-6 text-center">هنوز کارمندی اضافه نشده است.</p>
          )}
        </ChartCard>

        <ChartCard
          title="دوره‌های هر گروه"
          subtitle="هر گروه چند دوره دارد"
          icon={BarChart3}
          className="lg:col-span-2"
        >
          <BarChart
            data={coursesPerBatch}
            color={paletteColor(2)}
            emptyText="هنوز دوره‌ای به گروه‌ها اختصاص نیافته است."
          />
        </ChartCard>
      </div>
    </div>
  )
}
