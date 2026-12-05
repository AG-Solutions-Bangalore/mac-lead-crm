export type LeadStatus = 'Pending' | 'Ongoing' | 'Approved' | 'Cancel'

export const LEAD_STATUSES: LeadStatus[] = [
  'Pending',
  'Ongoing',
  'Approved',
  'Cancel',
]

export interface ActiveSource {
  id: number | string
  source_name?: string
  name?: string
  title?: string
}

export interface LeadRecord {
  id: number | string
  source_id: number | string
  source_name?: string
  lead_date: string
  full_name: string
  email?: string
  phone_number: string
  city?: string
  address?: string
  platform?: string
  start_your_project?: string
  remarks?: string
  status: LeadStatus | string
  created_at?: string
  updated_at?: string
}

export interface CreateLeadPayload {
  source_id: string | number
  lead_date: string
  full_name: string
  email?: string
  phone_number: string
  city?: string
  address?: string
  platform?: string
  start_your_project?: string
  remarks?: string
}

export interface UpdateLeadPayload {
  remarks?: string
  status: LeadStatus
}
