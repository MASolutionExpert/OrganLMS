// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { useState } from 'react'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'
import BackButton from '@/components/ui/BackButton'
import BrandLogo from '@/components/ui/BrandLogo'
import { acceptInviteApi } from '@/lib/api/auth'
import { showToast } from '@/lib/toastApi'
import { Eye, EyeOff } from 'lucide-react'

export default function SetPassword() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!password || !confirm) {
      setError('لطفاً هر دو فیلد را پر کنید.')
      return
    }
    if (password !== confirm) {
      setError('رمزهای عبور یکسان نیستند.')
      return
    }
    if (password.length < 8) {
      setError('رمز عبور باید حداقل 8 کاراکتر باشد.')
      return
    }
    if (!token) {
      setError('این لینک دعوت نامعتبر است یا منقضی شده است.')
      return
    }

    setLoading(true)
    try {
      await acceptInviteApi({ token, password })
      setSuccess(true)
      showToast('رمز عبور با موفقیت تنظیم شد. اکنون می‌توانید وارد شوید.', 'success')
      // small delay so user can see success, then go to login
      setTimeout(() => navigate('/login', { replace: true }), 800)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تنظیم رمز عبور ناموفق بود. لطفاً دوباره تلاش کنید یا دعوت جدیدی درخواست کنید.'
      )
    } finally {
      setLoading(false)
    }
  }

  // No token in URL â€“ show invalid/expired link message
  if (!token) {
    return (
      <div className="min-h-full flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-slate-200 text-center">
          <div className="flex justify-center mb-4">
            <BrandLogo />
          </div>
          <h1 className="text-xl font-bold text-slate-800 mb-2">لینک نامعتبر یا منقضی است</h1>
          <p className="text-slate-600 text-sm mb-6">
            این لینک تنظیم رمز توکن ندارد یا منقضی شده است. دعوت‌نامه یا لینک جدیدی از مدیر خود بخواهید.
          </p>
          <BackButton label="بازگشت به ورود" to="/login" />
        </div>
      </div>
    )
  }

  // Success state after setting password
  if (success) {
    return (
      <div className="min-h-full flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-slate-200 text-center">
          <div className="flex justify-center mb-4">
            <BrandLogo />
          </div>
          <h1 className="text-xl font-bold text-slate-800 mb-2">رمز عبور با موفقیت تنظیم شد</h1>
          <p className="text-slate-600 text-sm mb-6">
            اکنون می‌توانید با ایمیل و رمز عبوری که تنظیم کردید وارد شوید.
          </p>
          <Link
            to="/login"
            className="inline-block w-full py-2.5 px-4 rounded-lg bg-brand-teal text-white font-medium hover:opacity-90 transition text-center"
          >
            ورود
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-full flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
        <div className="flex justify-center mb-6">
          <BrandLogo />
        </div>
        <h1 className="text-2xl font-bold text-slate-800 text-center mb-2">رمز عبور خود را تنظیم کنید</h1>
        <p className="text-slate-600 text-sm text-center mb-6">
          به شما دعوت‌نامه داده شده است. برای تکمیل راه‌اندازی حساب، رمز عبور بسازید.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              رمز عبور جدید
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                className="w-full px-4 py-2.5 pe-10 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-teal focus:border-brand-teal outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors"
                aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-1">حداقل 8 کاراکتر</p>
          </div>
          <div>
            <label
              htmlFor="confirm"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              تکرار رمز عبور
            </label>
            <div className="relative">
              <input
                id="confirm"
                type={showConfirm ? 'text' : 'password'}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                className="w-full px-4 py-2.5 pe-10 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-teal focus:border-brand-teal outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((p) => !p)}
                className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors"
                aria-label={showConfirm ? 'پنهان کردن تأیید رمز عبور' : 'نمایش تأیید رمز عبور'}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-brand-teal text-white font-medium hover:opacity-90 transition disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? 'در حال تنظیم رمز…' : 'تنظیم رمز عبور'}
          </button>
          <div className="flex justify-center pt-2">
            <BackButton label="بازگشت به ورود" to="/login" />
          </div>
        </form>
      </div>
    </div>
  )
}
