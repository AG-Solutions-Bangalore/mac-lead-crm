export type LeadStatus =
  | 'Pending'
  | 'Ongoing'
  | 'Approved'
  | 'Completed'
  | 'Canceled'

export type LeadPriority = 'High' | 'Medium' | 'Low'

export type LeadSource =
  | 'Website'
  | 'Referral'
  | 'Campaign'
  | 'Social Media'

export interface Lead {
  id: string
  fullName: string
  company?: string
  phoneNumber: string
  email: string
  city?: string
  address?: string
  sourceId: string
  platform: LeadSource
  priority: LeadPriority
  status: LeadStatus
  startYourProject?: string
  remarks?: string
  leadDate: string
}

export interface BulkUploadRecord {
  id: number
  fileName: string
  uploadedOn: string
  totalRecords: number
  successful: number
  failed: number
  status: 'Completed' | 'Processing' | 'Failed'
}
