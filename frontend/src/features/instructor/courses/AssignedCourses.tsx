// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ExpandableText from '@/components/ui/ExpandableText'
import PageCard from '@/components/ui/PageCard'
import { getStoredOrganizations } from '@/lib/auth'
import { getPublishedCoursesApi, type ApiCourse } from '@/lib/api/organizations'
import { showToast } from '@/lib/toastApi'

export default function AssignedCourses() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [courses, setCourses] = useState<ApiCourse[]>([])
  // Org id whose request last settled; loading until it matches the current org.
  const [loadedFor, setLoadedFor] = useState<string | null>(null)

  const orgId = useMemo(() => {
    const id = getStoredOrganizations()[0]?.id
    return id ? String(id) : ''
  }, [])
  const loading = Boolean(orgId) && loadedFor !== orgId

  useEffect(() => {
    if (!orgId) return
    getPublishedCoursesApi(orgId)
      .then((data) => setCourses(Array.isArray(data) ? data : []))
      .catch((err) => showToast(err instanceof Error ? err.message : 'بارگذاری دوره‌ها ناموفق بود.', 'error'))
      .finally(() => setLoadedFor(orgId))
  }, [orgId])

  const filtered = courses.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase().trim()),
  )

  return (
    <div className="w-full max-w-6xl mx-auto animate-fade-in space-y-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">دوره‌های تخصیص‌یافته</h1>
        <p className="text-slate-600 mt-1">دوره‌های تخصیص‌یافته به شما را ببینید. برای پیکربندی سطوح، برنامه‌ها و محتوا از «مدیریت» استفاده کنید.</p>
      </div>

      <PageCard title="دوره‌های تخصیص‌یافته">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <p className="text-sm text-slate-600">
            این‌ها دوره‌های اصلی هستند. برای پیکربندی سطوح و برنامه‌ها روی «مدیریت» کلیک کنید.
          </p>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی دوره…"
            className="w-full sm:w-64 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-teal/20 focus:border-brand-teal outline-none"
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th className="text-start py-3 px-4 font-semibold text-slate-700">نام دوره</th>
                <th className="text-start py-3 px-4 font-semibold text-slate-700">توضیحات</th>
                <th className="text-start py-3 px-4 font-semibold text-slate-700">وضعیت</th>
                <th className="text-start py-3 px-4 font-semibold text-slate-700">تاریخ ایجاد</th>
                <th className="text-start py-3 px-4 font-semibold text-slate-700">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-slate-500">
                    در حال بارگذاری دوره‌ها…
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-slate-500">
                    دوره‌ای یافت نشد.
                  </td>
                </tr>
              )}
              {!loading && filtered.length > 0 && (
                filtered.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-medium text-slate-800">{c.title}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs">
                      {c.description ? (
                        <ExpandableText text={c.description} maxLength={200} />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          c.status === 'Published'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {c.status ?? '—'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {c.created_at ? new Date(c.created_at).toLocaleDateString('fa-IR-u-nu-latn') : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => navigate(`/trainer/courses/${c.id}`)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-brand-teal/30 bg-brand-teal/10 text-brand-teal hover:bg-brand-teal/20 transition-all cursor-pointer"
                      >
                        مدیریت
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </PageCard>
    </div>
  )
}
