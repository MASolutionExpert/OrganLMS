// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { History, Search } from 'lucide-react'
import Dropdown from '@/components/ui/Dropdown'
import Input from '@/components/ui/Input'
import PageCard from '@/components/ui/PageCard'
import TablePagination from '@/components/ui/TablePagination'
import { getOrganizationsPaginatedApi, type ApiOrganization } from '@/lib/api/organizations'
import { getLoginLogsApi, type ApiLoginLog } from '@/lib/api/superAdmin'
import { showToast } from '@/lib/toastApi'

const PAGE_SIZE = 20

const ROLE_OPTIONS = [
  { value: '', label: 'All roles' },
  { value: 'org_admin', label: 'Organization Admin' },
  { value: 'teacher', label: 'Operator (Trainer)' },
] as const

async function loadAllOrganizations(): Promise<ApiOrganization[]> {
  const first = await getOrganizationsPaginatedApi(1)
  const all = [...first.results]
  let page = 2
  while (all.length < first.count && page <= 20) {
    const next = await getOrganizationsPaginatedApi(page)
    all.push(...next.results)
    page += 1
  }
  return all
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString()
}

export default function LoginLogs() {
  const [orgs, setOrgs] = useState<ApiOrganization[]>([])
  const [orgId, setOrgId] = useState('')
  const [role, setRole] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [logs, setLogs] = useState<ApiLoginLog[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    loadAllOrganizations()
      .then(setOrgs)
      .catch((err: unknown) => {
        showToast(err instanceof Error ? err.message : 'Could not load organizations.')
      })
  }, [])

  const orgOptions = useMemo(
    () => [
      { value: '', label: 'All organizations' },
      ...orgs.map((o) => ({ value: o.id, label: o.name })),
    ],
    [orgs],
  )

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getLoginLogsApi({
        page,
        search: debouncedSearch || undefined,
        organization: orgId ? Number(orgId) : undefined,
        role: role || undefined,
      })
      setLogs(data.results)
      setCount(data.count)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load login logs.')
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch, orgId, role])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const handleSearchChange = (value: string) => {
    setSearch(value)
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(value)
      setPage(1)
    }, 350)
  }

  return (
    <div className="space-y-4">
      <PageCard>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="w-full lg:w-64">
            <Dropdown
              label="Organization"
              value={orgId}
              options={orgOptions}
              onChange={(value) => {
                setOrgId(value)
                setPage(1)
              }}
            />
          </div>
          <div className="w-full lg:w-56">
            <Dropdown
              label="Role"
              value={role}
              options={ROLE_OPTIONS}
              onChange={(value) => {
                setRole(value)
                setPage(1)
              }}
            />
          </div>
          <Input
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by name, email or organization…"
            leftIcon={<Search className="h-4 w-4" />}
            containerClassName="w-full lg:w-80"
          />
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-3 pr-4 font-medium">Operator</th>
                <th className="py-3 pr-4 font-medium">Organization</th>
                <th className="py-3 pr-4 font-medium">Role</th>
                <th className="py-3 pr-4 font-medium">IP address</th>
                <th className="py-3 pr-4 font-medium">Device</th>
                <th className="py-3 font-medium">Signed in at</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading login logs…
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    <History className="mx-auto mb-2 h-5 w-5 text-slate-400" />
                    No operator sign-ins recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-800">{log.user_name || log.email}</p>
                      <p className="text-xs text-slate-500">{log.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{log.organization_name || '—'}</td>
                    <td className="py-3 pr-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        {log.role || '—'}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{log.ip_address || '—'}</td>
                    <td className="py-3 pr-4 max-w-[220px] truncate text-slate-500" title={log.user_agent}>
                      {log.user_agent || '—'}
                    </td>
                    <td className="py-3 text-slate-600">{formatDateTime(log.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination total={count} page={page} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </PageCard>
    </div>
  )
}
