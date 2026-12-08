export type LeadStatus = string

/** Status records returned by GET /activeStatus. */
export interface ActiveStatus {
  id: number | string
  status_name: string
  status_status?: string
}

/** Sub-status records returned by GET /activeSubStatus/{statusId}. */
export interface ActiveSubStatus {
  id: number | string
  status_sub_name: string
}

export type LeadFollowUp = unknown

export interface ActiveSource {
  id: number | string
  source_name?: string
  name?: string
  title?: string
}

export interface LeadRecord {
  id: number | string
  source_id?: number | string
  source_name?: string
  lead_date?: string
  full_name: string
  email?: string
  phone_number?: string
  city?: string
  address?: string
  platform?: string
  start_your_project?: string
  remarks?: string
  /** Normalized client-side alias populated from status_name. */
  status?: LeadStatus
  status_id?: number | string
  status_name?: string
  status_sub_id?: number | string | null
  status_sub_name?: string | null
  followup?: LeadFollowUp
  created_by?: string | null
  created_at?: string
  updated_at?: string
  updated_by?: string | null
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
  status_id: number | string
  /** Null means the selected status has no sub-status. */
  status_sub_id: number | string | null
  /** The API writes this into the scalar l_followup.followup column. */
  followup: string
  remarks?: string
}

export interface DashboardGraphRow {
  year: string
  [key: string]: string | number
}

export interface LeadDashboardData {
  all_count: number
  graph1: DashboardGraphRow[]
  [key: string]: unknown
}

export interface LeadReportPayload {
  from_date: string
  to_date: string
  status?: number | string
}
