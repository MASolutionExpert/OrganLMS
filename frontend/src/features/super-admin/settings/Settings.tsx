// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { useEffect, useMemo, useState } from 'react'
import { Building2, Save } from 'lucide-react'
import Button from '@/components/ui/Button'
import Dropdown from '@/components/ui/Dropdown'
import Input from '@/components/ui/Input'
import PageCard from '@/components/ui/PageCard'
import ToggleSwitch from '@/components/ui/ToggleSwitch'
import {
  getOrganizationsPaginatedApi,
  updateOrganizationApi,
  type ApiOrganization,
} from '@/lib/api/organizations'
import { showToast } from '@/lib/toastApi'

interface OrgSettingsForm {
  name: string
  contact_email: string
  contact_phone: string
  code: string
  industry: string
  location: string
  is_active: boolean
}

const EMPTY_FORM: OrgSettingsForm = {
  name: '',
  contact_email: '',
  contact_phone: '',
  code: '',
  industry: '',
  location: '',
  is_active: true,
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

export default function Settings() {
  const [orgs, setOrgs] = useState<ApiOrganization[]>([])
  const [orgId, setOrgId] = useState('')
  const [form, setForm] = useState<OrgSettingsForm>(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadAllOrganizations()
      .then((list) => {
        setOrgs(list)
        if (list.length > 0) setOrgId((current) => current || list[0].id)
      })
      .catch((err: unknown) => {
        showToast(err instanceof Error ? err.message : 'بارگذاری سازمان‌ها ناموفق بود.')
      })
  }, [])

  const orgOptions = useMemo(
    () => orgs.map((o) => ({ value: o.id, label: o.name })),
    [orgs],
  )

  useEffect(() => {
    const org = orgs.find((o) => o.id === orgId)
    if (!org) {
      setForm(EMPTY_FORM)
      return
    }
    setForm({
      name: org.name,
      contact_email: org.contact_email ?? '',
      contact_phone: org.contact_phone ?? '',
      code: org.code ?? '',
      industry: org.industry ?? '',
      location: org.location ?? '',
      is_active: org.is_active,
    })
  }, [orgId, orgs])

  const handleSave = async () => {
    if (!orgId) return
    if (!form.name.trim() || !form.contact_email.trim()) {
      showToast('نام و ایمیل تماس الزامی است.')
      return
    }
    setSaving(true)
    try {
      const updated = await updateOrganizationApi(orgId, {
        name: form.name.trim(),
        contact_email: form.contact_email.trim(),
        contact_phone: form.contact_phone.trim() || undefined,
        code: form.code.trim() || undefined,
        industry: form.industry.trim() || undefined,
        location: form.location.trim() || undefined,
        is_active: form.is_active,
      })
      setOrgs((current) => current.map((o) => (o.id === updated.id ? updated : o)))
      showToast('تنظیمات سازمان ذخیره شد.', 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ذخیره تنظیمات سازمان ناموفق بود.')
    } finally {
      setSaving(false)
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageCard>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full sm:w-80">
            <Dropdown
              label="سازمان"
              value={orgId}
              options={orgOptions}
              onChange={(value) => {
                setLoading(true)
                setOrgId(value)
              }}
              placeholder="انتخاب سازمان…"
            />
          </div>
          <Button
            className="sm:ms-auto"
            leftIcon={<Save className="h-4 w-4" />}
            loading={saving}
            disabled={!orgId || loading}
            onClick={handleSave}
          >
            ذخیره تنظیمات
          </Button>
        </div>

        {!orgId ? (
          <p className="mt-8 text-center text-slate-500">برای ویرایش تنظیمات، سازمانی را انتخاب کنید.</p>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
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
            <div className="flex items-center gap-2 pt-6 text-sm text-slate-500">
              <Building2 className="h-4 w-4" />
              تغییرات بلافاصله روی این سازمان اعمال می‌شود.
            </div>
          </div>
        )}
      </PageCard>
    </div>
  )
}
