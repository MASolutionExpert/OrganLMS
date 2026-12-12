// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pencil, Plus, Search, Trash2, UserCog } from 'lucide-react'
import Button from '@/components/ui/Button'
import ConfirmationModal from '@/components/ui/ConfirmationModal'
import Dropdown from '@/components/ui/Dropdown'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import PageCard from '@/components/ui/PageCard'
import TablePagination from '@/components/ui/TablePagination'
import ToggleSwitch from '@/components/ui/ToggleSwitch'
import {
  createStaffApi,
  deleteStaffApi,
  getOrganizationsPaginatedApi,
  getStaffPaginatedApi,
  updateStaffApi,
  type ApiOrganization,
  type ApiStaff,
} from '@/lib/api/organizations'
import { showToast } from '@/lib/toastApi'

const PAGE_SIZE = 10

const ROLE_OPTIONS = [
  { value: 'org_admin', label: 'Organization Admin' },
  { value: 'teacher', label: 'Operator (Trainer)' },
] as const

type StaffRole = (typeof ROLE_OPTIONS)[number]['value']

interface StaffForm {
  email: string
  firstName: string
  lastName: string
  phone: string
  role: StaffRole
  isActive: boolean
}

const EMPTY_FORM: StaffForm = {
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
  role: 'teacher',
  isActive: true,
}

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

export default function Operators() {
  const [orgs, setOrgs] = useState<ApiOrganization[]>([])
  const [orgId, setOrgId] = useState('')
  const [staff, setStaff] = useState<ApiStaff[]>([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ApiStaff | null>(null)
  const [form, setForm] = useState<StaffForm>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ApiStaff | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadAllOrganizations()
      .then((list) => {
        setOrgs(list)
        if (list.length > 0) setOrgId((current) => current || list[0].id)
      })
      .catch((err: unknown) => {
        showToast(err instanceof Error ? err.message : 'Could not load organizations.')
      })
  }, [])

  const orgOptions = useMemo(
    () => orgs.map((o) => ({ value: o.id, label: o.name })),
    [orgs],
  )

  const fetchStaff = useCallback(async () => {
    if (!orgId) {
      setStaff([])
      setCount(0)
      return
    }
    setLoading(true)
    try {
      const data = await getStaffPaginatedApi(orgId, page, debouncedSearch || undefined)
      setStaff(data.results)
      setCount(data.count)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load admins and operators.')
    } finally {
      setLoading(false)
    }
  }, [orgId, page, debouncedSearch])

  useEffect(() => {
    fetchStaff()
  }, [fetchStaff])

  const handleSearchChange = (value: string) => {
    setSearch(value)
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(value)
      setPage(1)
    }, 350)
  }

  const openCreate = () => {
    if (!orgId) {
      showToast('Create an organization first.')
      return
    }
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormOpen(true)
  }

  const openEdit = (member: ApiStaff) => {
    setEditing(member)
    const roleName = member.role_detail?.name === 'org_admin' ? 'org_admin' : 'teacher'
    setForm({
      email: member.user_detail.email,
      firstName: member.user_detail.first_name,
      lastName: member.user_detail.last_name,
      phone: member.user_detail.phone_number ?? '',
      role: roleName,
      isActive: member.is_active,
    })
    setFormOpen(true)
  }

  const handleSubmit = async () => {
    if (!orgId) return
    if (!form.email.trim() || !form.firstName.trim() || !form.lastName.trim()) {
      showToast('Email, first name and last name are required.')
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await updateStaffApi(orgId, String(editing.id), {
          user_email: form.email.trim(),
          first_name: form.firstName.trim(),
          last_name: form.lastName.trim(),
          phone_number: form.phone.trim() || undefined,
          role_name: form.role,
          is_active: form.isActive,
        })
        showToast('Admin/operator updated.', 'success')
      } else {
        await createStaffApi(orgId, {
          user_email: form.email.trim(),
          first_name: form.firstName.trim(),
          last_name: form.lastName.trim(),
          phone_number: form.phone.trim() || undefined,
          role_name: form.role,
          is_active: form.isActive,
        })
        showToast('Admin/operator created.', 'success')
      }
      setFormOpen(false)
      fetchStaff()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save admin/operator.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget || !orgId) return
    setDeleting(true)
    try {
      await deleteStaffApi(orgId, String(deleteTarget.id))
      showToast('Admin/operator removed.', 'success')
      setDeleteTarget(null)
      if (staff.length === 1 && page > 1) setPage(page - 1)
      else fetchStaff()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove admin/operator.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageCard>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="w-full lg:w-72">
            <Dropdown
              label="Organization"
              value={orgId}
              options={orgOptions}
              onChange={(value) => {
                setOrgId(value)
                setPage(1)
              }}
              placeholder="Select organization…"
            />
          </div>
          <Input
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by name or email…"
            leftIcon={<Search className="h-4 w-4" />}
            containerClassName="w-full lg:w-64"
          />
          <Button className="lg:ml-auto" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New Admin / Operator
          </Button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-3 pr-4 font-medium">Person</th>
                <th className="py-3 pr-4 font-medium">Role</th>
                <th className="py-3 pr-4 font-medium">Status</th>
                <th className="py-3 pr-4 font-medium">Joined</th>
                <th className="py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!orgId ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Select an organization to see its admins and operators.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">Loading people…</td>
                </tr>
              ) : staff.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">No admins or operators found.</td>
                </tr>
              ) : (
                staff.map((member) => (
                  <tr key={member.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                          <UserCog className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="font-medium text-slate-800">
                            {`${member.user_detail.first_name} ${member.user_detail.last_name}`.trim()}
                          </p>
                          <p className="text-xs text-slate-500">{member.user_detail.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        member.role_detail?.name === 'org_admin'
                          ? 'bg-violet-100 text-violet-700'
                          : 'bg-sky-100 text-sky-700'
                      }`}>
                        {member.role_detail?.name === 'org_admin' ? 'Organization Admin' : 'Operator'}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        member.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {member.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {member.joined_at ? new Date(member.joined_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          title="Edit"
                          onClick={() => openEdit(member)}
                          className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-amber-700 hover:bg-amber-100"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Remove"
                          onClick={() => setDeleteTarget(member)}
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

      <Modal open={formOpen} onClose={() => setFormOpen(false)} maxWidth="max-w-xl">
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-800">
            {editing ? 'Edit admin / operator' : 'New admin / operator'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              label="First name"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            />
            <Input
              label="Last name"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            />
            <Dropdown
              label="Role"
              value={form.role}
              options={ROLE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
              onChange={(value) => setForm({ ...form, role: value })}
            />
            <div className="flex items-center gap-3 pt-6">
              <ToggleSwitch
                checked={form.isActive}
                onChange={(checked) => setForm({ ...form, isActive: checked })}
                label={<span className="text-sm text-slate-600">Active</span>}
                aria-label="Person active"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button loading={saving} onClick={handleSubmit}>
              {editing ? 'Save changes' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Remove admin / operator"
        message={`Remove "${deleteTarget?.user_detail.email ?? ''}" from this organization?`}
        confirmText="Remove"
        type="danger"
        isLoading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
