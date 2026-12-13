// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import Button from '@/components/ui/Button'
import ConfirmationModal from '@/components/ui/ConfirmationModal'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import PageCard from '@/components/ui/PageCard'
import TablePagination from '@/components/ui/TablePagination'
import ToggleSwitch from '@/components/ui/ToggleSwitch'
import {
  createOrganizationApi,
  deleteOrganizationApi,
  getOrganizationsPaginatedApi,
  updateOrganizationApi,
  type ApiOrganization,
} from '@/lib/api/organizations'
import { showToast } from '@/lib/toastApi'
import { getStoredOrganizations, setStoredOrganizations } from '@/lib/auth'

const PAGE_SIZE = 10

interface OrgForm {
  name: string
  contact_email: string
  contact_phone: string
  org_admin_email: string
  code: string
  industry: string
  location: string
  is_active: boolean
}

const EMPTY_FORM: OrgForm = {
  name: '',
  contact_email: '',
  contact_phone: '',
  org_admin_email: '',
  code: '',
  industry: '',
  location: '',
  is_active: true,
}

export default function Organizations() {
  const navigate = useNavigate()
  const [orgs, setOrgs] = useState<ApiOrganization[]>([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ApiOrganization | null>(null)
  const [form, setForm] = useState<OrgForm>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ApiOrganization | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchOrgs = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getOrganizationsPaginatedApi(page, debouncedSearch || undefined)
      setOrgs(data.results)
      setCount(data.count)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'بارگذاری سازمان‌ها ناموفق بود.')
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch])

  useEffect(() => {
    fetchOrgs()
  }, [fetchOrgs])

  const handleSearchChange = (value: string) => {
    setSearch(value)
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(value)
      setPage(1)
    }, 350)
  }

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormOpen(true)
  }

  const openEdit = (org: ApiOrganization) => {
    setEditing(org)
    setForm({
      name: org.name,
      contact_email: org.contact_email ?? '',
      contact_phone: org.contact_phone ?? '',
      org_admin_email: org.org_admin_email ?? '',
      code: org.code ?? '',
      industry: org.industry ?? '',
      location: org.location ?? '',
      is_active: org.is_active,
    })
    setFormOpen(true)
  }

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.contact_email.trim()) {
      showToast('نام و ایمیل تماس الزامی است.')
      return
    }
    if (!editing && !form.org_admin_email.trim()) {
      showToast('برای ایجاد سازمان، ایمیل مدیر سازمان الزامی است.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        contact_email: form.contact_email.trim(),
        contact_phone: form.contact_phone.trim() || undefined,
        code: form.code.trim() || undefined,
        industry: form.industry.trim() || undefined,
        location: form.location.trim() || undefined,
        is_active: form.is_active,
      }
      if (editing) {
        await updateOrganizationApi(editing.id, payload)
        showToast('سازمان به‌روزرسانی شد.', 'success')
      } else {
        await createOrganizationApi({
          ...payload,
          org_admin_email: form.org_admin_email.trim(),
        })
        showToast('سازمان ایجاد شد.', 'success')
      }
      setFormOpen(false)
      fetchOrgs()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ذخیره سازمان ناموفق بود.')
    } finally {
      setSaving(false)
    }
  }

  // Open the organization admin panel scoped to this organization. The
  // super admin passes every org-scoped permission check on the backend.
  const openAdminPanel = (org: ApiOrganization) => {
    const existing = getStoredOrganizations()
    const match = existing.find((o) => String(o.id) === org.id)
    setStoredOrganizations([
      {
        id: Number(org.id),
        name: org.name,
        role: match?.role ?? 'org_admin',
        logo: org.logo,
        primary_color: org.primary_color,
        accent_color: org.accent_color,
      },
      ...existing.filter((o) => String(o.id) !== org.id),
    ])
    navigate('/org-admin/home')
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteOrganizationApi(deleteTarget.id)
      showToast('سازمان حذف شد.', 'success')
      setDeleteTarget(null)
      if (orgs.length === 1 && page > 1) setPage(page - 1)
      else fetchOrgs()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'حذف سازمان ناموفق بود.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageCard>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="جستجوی سازمان‌ها…"
            leftIcon={<Search className="h-4 w-4" />}
            containerClassName="w-full sm:w-72"
          />
          <Button className="sm:ms-auto" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            سازمان جدید
          </Button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-start text-slate-500">
                <th className="py-3 pe-4 font-medium">سازمان</th>
                <th className="py-3 pe-4 font-medium">تماس</th>
                <th className="py-3 pe-4 font-medium">کد</th>
                <th className="py-3 pe-4 font-medium">وضعیت</th>
                <th className="py-3 font-medium text-end">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">در حال بارگذاری سازمان‌ها…</td>
                </tr>
              ) : orgs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">سازمانی یافت نشد.</td>
                </tr>
              ) : (
                orgs.map((org) => (
                  <tr key={org.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 pe-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                          <Building2 className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="font-medium text-slate-800">{org.name}</p>
                          <p className="text-xs text-slate-500">{org.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pe-4 text-slate-600">
                      <p>{org.contact_email || '—'}</p>
                      <p className="text-xs text-slate-400">{org.contact_phone || '—'}</p>
                    </td>
                    <td className="py-3 pe-4 text-slate-600">{org.code || '—'}</td>
                    <td className="py-3 pe-4">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        org.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {org.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          title="باز کردن پنل مدیریت"
                          onClick={() => openAdminPanel(org)}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="ویرایش"
                          onClick={() => openEdit(org)}
                          className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-amber-700 hover:bg-amber-100"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="حذف"
                          onClick={() => setDeleteTarget(org)}
                          className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination total={count} page={page} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </PageCard>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} maxWidth="max-w-2xl">
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-800">
            {editing ? 'ویرایش سازمان' : 'سازمان جدید'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="نام"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="ایمیل تماس"
              type="email"
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
            />
            <Input
              label="تلفن تماس"
              type="tel"
              value={form.contact_phone}
              onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
            />
            <Input
              label="ایمیل مدیر سازمان"
              type="email"
              disabled={Boolean(editing)}
              hint={editing ? 'ایمیل مدیر اینجا قابل تغییر نیست.' : 'این کاربر به‌عنوان مدیر سازمان دعوت شده است.'}
              value={form.org_admin_email}
              onChange={(e) => setForm({ ...form, org_admin_email: e.target.value })}
            />
            <Input
              label="کد"
              dir="ltr"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
            <Input
              label="صنعت"
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
            />
            <Input
              label="موقعیت"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
            <div className="flex items-center gap-3 pt-6">
              <ToggleSwitch
                checked={form.is_active}
                onChange={(checked) => setForm({ ...form, is_active: checked })}
                label={<span className="text-sm text-slate-600">فعال</span>}
                aria-label="سازمان فعال"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setFormOpen(false)}>انصراف</Button>
            <Button loading={saving} onClick={handleSubmit}>
              {editing ? 'ذخیره تغییرات' : 'ایجاد سازمان'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="حذف سازمان"
        message={`Delete "${deleteTarget?.name ?? ''}"? This action cannot be undone.`}
        confirmText="حذف"
        type="danger"
        isLoading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
