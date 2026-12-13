// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { useMemo, useState, type Dispatch, type SetStateAction, type SyntheticEvent } from 'react'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import MultiCheckDropdown from '@/components/ui/MultiCheckDropdown'
import { isValidEmail } from '@/lib/validation'
import type { BatchOption, TrainerForm } from './types'

type FieldErrors = Partial<Record<keyof TrainerForm, string>>

function validateForm(form: TrainerForm, isEditing: boolean): FieldErrors {
  const errors: FieldErrors = {}
  if (!form.firstName.trim()) errors.firstName = 'نام الزامی است'
  if (!form.lastName.trim()) errors.lastName = 'نام خانوادگی الزامی است'
  if (!isEditing) {
    if (!form.email.trim()) errors.email = 'ایمیل الزامی است'
    else if (!isValidEmail(form.email)) errors.email = 'نشانی ایمیل معتبر وارد کنید'
  }
  return errors
}

export default function TrainerFormModal({
  open,
  onClose,
  editing,
  loading,
  form,
  setForm,
  batches,
  metaLoading,
  onSubmit,
}: Readonly<{
  open: boolean
  onClose: () => void
  editing: boolean
  loading: boolean
  form: TrainerForm
  setForm: Dispatch<SetStateAction<TrainerForm>>
  batches: BatchOption[]
  metaLoading: boolean
  onSubmit: (e: SyntheticEvent) => Promise<void>
}>) {
  const [errors, setErrors] = useState<FieldErrors>({})

  // Clear any surfaced errors when the modal closes, so it reopens clean.
  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (!open) setErrors({})
  }

  let submitLabel = 'ایجاد'
  if (loading) submitLabel = 'در حال بارگذاری…'
  else if (editing) submitLabel = 'ذخیره'

  const setField = <K extends keyof TrainerForm>(key: K, value: TrainerForm[K]) => {
    setForm((p) => ({ ...p, [key]: value }))
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))
  }

  const coursesForSelectedBatch = useMemo(() => {
    const seen = new Set<string>()
    return batches
      .filter((b) => form.batches.includes(b.id))
      .flatMap((b) => b.courses)
      .filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)))
  }, [batches, form.batches])

  const handleSubmit = (e: SyntheticEvent) => {
    e.preventDefault()
    const nextErrors = validateForm(form, editing)
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return
    void onSubmit(e)
  }

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-md">
      <h2 className="text-base font-bold text-slate-800 mb-4 pe-8">{editing ? 'ویرایش مربی' : 'ایجاد مربی'}</h2>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="نام"
            value={form.firstName}
            onChange={(e) => setField('firstName', e.target.value)}
            required
            error={errors.firstName}
          />
          <Input
            label="نام خانوادگی"
            value={form.lastName}
            onChange={(e) => setField('lastName', e.target.value)}
            required
            error={errors.lastName}
          />
        </div>
        <Input
          label="ایمیل"
          type="email"
          value={form.email}
          onChange={(e) => setField('email', e.target.value)}
          required
          disabled={editing}
          error={errors.email}
        />
        <Input
          label="تلفن"
          type="tel"
          value={form.phone}
          onChange={(e) => setField('phone', e.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-1">گروه اصلی</span>
            <MultiCheckDropdown
              options={batches.map((b) => ({ id: b.id, name: b.name }))}
              selected={form.batches}
              onChange={(v) => setForm((p) => ({ ...p, batches: v, courses: [] }))}
              placeholder={metaLoading ? 'در حال بارگذاری…' : 'انتخاب گروه(ها)…'}
              disabled={metaLoading}
            />
          </div>
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-1">دوره‌ها</span>
            <MultiCheckDropdown
              options={coursesForSelectedBatch}
              selected={form.courses}
              onChange={(v) => setForm((p) => ({ ...p, courses: v }))}
              placeholder={metaLoading ? 'در حال بارگذاری…' : form.batches.length > 0 ? 'انتخاب دوره‌ها...' : 'ابتدا یک گروه انتخاب کنید'}
              disabled={metaLoading || form.batches.length === 0}
            />
          </div>
        </div>
        <div className="flex gap-3 pt-1">
          <Button variant="secondary" fullWidth onClick={onClose}>
            انصراف
          </Button>
          <Button type="submit" fullWidth loading={loading} loadingText={submitLabel}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
