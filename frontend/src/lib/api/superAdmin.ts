// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import { config } from '@/config'
import { apiGet } from './client'

const ep = config.api.endpoints

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface ApiTopOrganization {
  id: number
  name: string
  member_count: number
}

export interface ApiPlatformStats {
  total_organizations: number
  total_active_organizations: number
  total_new_organizations: number
  total_users: number
  total_staff: number
  total_org_admins: number
  total_students: number
  total_batches: number
  total_courses: number
  total_logins_30d: number
  top_organizations: ApiTopOrganization[]
}

export interface ApiLoginLog {
  id: number
  email: string
  user_name: string
  role: string
  organization: number | null
  organization_name: string
  ip_address: string | null
  user_agent: string
  created_at: string
}

export async function getPlatformStatsApi(): Promise<ApiPlatformStats> {
  return apiGet<ApiPlatformStats>(ep.organizations.stats)
}

export async function getLoginLogsApi(params?: {
  page?: number
  search?: string
  organization?: number
  role?: string
}): Promise<Paginated<ApiLoginLog>> {
  const data = await apiGet<Paginated<ApiLoginLog> | ApiLoginLog[]>(
    ep.loginLogs.list,
    params,
  )
  if (Array.isArray(data))
    return { count: data.length, next: null, previous: null, results: data }
  return data
}
