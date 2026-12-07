import type { CellObject, WorkSheet } from 'xlsx-js-style'
import { formatProjectTimeline } from '@/lib/status-config'
import {
  getTopPlatforms,
  resolveSourceName,
  summarizeLeadStatuses,
} from '@/modules/leads/lib/lead-summary'
import type { ActiveSource, LeadRecord } from '@/types/lead'

interface ExportLeadsOptions {
  rows: LeadRecord[]
  sources: ActiveSource[]
  filename: string
  title?: string
  fromDate?: string
  toDate?: string
  statusFilter?: string
}

const EXCEL_COLUMNS = [
  'Sl. No',
  'Lead ID',
  'Full Name',
  'Phone Number',
  'Email',
  'City',
  'Platform',
  'Source',
  'Start Your Project',
  'Lead Date',
  'Status',
  'Remarks',
] as const

const THIN_BORDER = {
  top: { style: 'thin', color: { rgb: 'E2E8F0' } },
  bottom: { style: 'thin', color: { rgb: 'E2E8F0' } },
  left: { style: 'thin', color: { rgb: 'E2E8F0' } },
  right: { style: 'thin', color: { rgb: 'E2E8F0' } },
} as const

const STATUS_EXCEL_TONES: Record<string, { fill: string; font: string }> = {
  Pending: { fill: 'FEF3C7', font: 'B45309' },
  Ongoing: { fill: 'DBEAFE', font: '1D4ED8' },
  Approved: { fill: 'DCFCE7', font: '15803D' },
  Completed: { fill: 'EDE9FE', font: '6D28D9' },
  Cancel: { fill: 'FEE2E2', font: 'B91C1C' },
  Canceled: { fill: 'FEE2E2', font: 'B91C1C' },
}

function getPlatformExcelTone(platform?: string): {
  fill: string
  font: string
} {
  const key = (platform ?? '').toLowerCase()
  if (key.includes('website') || key.includes('web') || key === 'fb' || key.includes('facebook')) {
    return { fill: 'DBEAFE', font: '1D4ED8' }
  }
  if (key.includes('referral')) {
    return { fill: 'EDE9FE', font: '6D28D9' }
  }
  if (key.includes('campaign') || key.includes('ad')) {
    return { fill: 'FEE2E2', font: 'DC2626' }
  }
  if (key.includes('social') || key.includes('insta') || key === 'ig') {
    return { fill: 'E0F2FE', font: '0369A1' }
  }
  return { fill: 'F1F5F9', font: '334155' }
}

/** Formats ISO date strings into readable report dates such as "Dec 05, 2026". */
export function formatExportDate(value?: string): string {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })
}

function formatLeadCode(id: LeadRecord['id']): string {
  const num = Number(id)
  if (!Number.isNaN(num) && num > 0) {
    return `LD-${1000 + num}`
  }
  return `#${String(id)}`
}

function normalizeRowValues(lead: LeadRecord, index: number, sources: ActiveSource[]) {
  return [
    index + 1,
    formatLeadCode(lead.id),
    lead.full_name || '—',
    lead.phone_number || '—',
    lead.email || '—',
    lead.city || '—',
    lead.platform || '—',
    resolveSourceName(lead, sources),
    formatProjectTimeline(lead.start_your_project),
    formatExportDate(lead.lead_date),
    lead.status || 'Pending',
    lead.remarks?.trim() || '—',
  ]
}

/** Downloads a UTF-8 BOM formatted CSV with clean human-readable dates, timelines, and sources. */
export function exportLeadsCsv({
  rows,
  sources,
  filename,
}: ExportLeadsOptions) {
  if (rows.length === 0) return

  const escapeCsvCell = (val: unknown) => {
    const text = String(val ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""')
    return `"${text}"`
  }

  const lines = [
    EXCEL_COLUMNS.map(escapeCsvCell).join(','),
    ...rows.map((lead, idx) =>
      normalizeRowValues(lead, idx, sources).map(escapeCsvCell).join(','),
    ),
  ]

  // Prefix UTF-8 BOM so Microsoft Excel preserves symbols and international text without mojibake.
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

function setStyledCell(
  sheet: WorkSheet,
  address: string,
  value: string | number,
  style: NonNullable<CellObject['s']>,
) {
  sheet[address] = {
    t: typeof value === 'number' ? 'n' : 's',
    v: value,
    s: style,
  }
}

/** Dynamically generates a color-coded multi-sheet `.xlsx` workbook via xlsx-js-style. */
export async function exportLeadsExcel({
  rows,
  sources,
  filename,
  title = 'Mac Lead CRM — Lead Report',
  fromDate,
  toDate,
  statusFilter = 'All Statuses',
}: ExportLeadsOptions) {
  if (rows.length === 0) return

  const mod = await import('xlsx-js-style')
  const XLSX = (mod.default ?? mod) as typeof import('xlsx-js-style')

  const counts = summarizeLeadStatuses(rows)
  const generatedAt = new Date().toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const rangeText =
    fromDate && toDate
      ? `${formatExportDate(fromDate)} to ${formatExportDate(toDate)}`
      : 'All Dates'
  const statusLabel = statusFilter === 'all' || !statusFilter ? 'All Statuses' : statusFilter

  const sheetData: Array<Array<string | number>> = [
    [title],
    [
      `Date Range: ${rangeText}   •   Status: ${statusLabel}   •   Total Leads: ${rows.length}   •   Generated: ${generatedAt}`,
    ],
    [],
    [
      'Total Leads',
      counts.All,
      'Pending',
      counts.Pending,
      'Ongoing',
      counts.Ongoing,
      'Approved',
      counts.Approved,
      'Completed',
      counts.Completed,
      'Cancel',
      counts.Cancel,
    ],
    [],
    [...EXCEL_COLUMNS],
    ...rows.map((lead, idx) => normalizeRowValues(lead, idx, sources)),
  ]

  const ws = XLSX.utils.aoa_to_sheet(sheetData)

  // Merge banner and subtitle across all 12 table columns
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: EXCEL_COLUMNS.length - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: EXCEL_COLUMNS.length - 1 } },
  ]

  // Style banner row (row 0) and metadata row (row 1)
  for (let c = 0; c < EXCEL_COLUMNS.length; c += 1) {
    const bannerAddr = XLSX.utils.encode_cell({ r: 0, c })
    setStyledCell(ws, bannerAddr, c === 0 ? title : '', {
      fill: { fgColor: { rgb: '5B21B6' } },
      font: { name: 'Calibri', sz: 14, bold: true, color: { rgb: 'FFFFFF' } },
      alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
    })

    const subAddr = XLSX.utils.encode_cell({ r: 1, c })
    setStyledCell(
      ws,
      subAddr,
      c === 0
        ? `Date Range: ${rangeText}   •   Status: ${statusLabel}   •   Total Leads: ${rows.length}   •   Generated: ${generatedAt}`
        : '',
      {
        fill: { fgColor: { rgb: 'F3E8FF' } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '4C1D95' } },
        alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
        border: {
          bottom: { style: 'thin', color: { rgb: 'DDD6FE' } },
        },
      },
    )
  }

  // Style KPI summary strip (row 3)
  const kpiPairs: Array<{ label: string; value: number; fill: string; font: string }> = [
    { label: 'Total Leads', value: counts.All, fill: 'F3E8FF', font: '6D28D9' },
    { label: 'Pending', value: counts.Pending, fill: 'FEF3C7', font: 'B45309' },
    { label: 'Ongoing', value: counts.Ongoing, fill: 'DBEAFE', font: '1D4ED8' },
    { label: 'Approved', value: counts.Approved, fill: 'DCFCE7', font: '15803D' },
    { label: 'Completed', value: counts.Completed, fill: 'EDE9FE', font: '6D28D9' },
    { label: 'Cancel', value: counts.Cancel, fill: 'FEE2E2', font: 'B91C1C' },
  ]
  kpiPairs.forEach((kpi, idx) => {
    const labelCol = idx * 2
    const valCol = labelCol + 1
    setStyledCell(ws, XLSX.utils.encode_cell({ r: 3, c: labelCol }), kpi.label, {
      fill: { fgColor: { rgb: kpi.fill } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: kpi.font } },
      alignment: { horizontal: 'right', vertical: 'center' },
      border: THIN_BORDER,
    })
    setStyledCell(ws, XLSX.utils.encode_cell({ r: 3, c: valCol }), kpi.value, {
      fill: { fgColor: { rgb: kpi.fill } },
      font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: kpi.font } },
      alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
      border: THIN_BORDER,
    })
  })

  // Style table headers (row 5)
  EXCEL_COLUMNS.forEach((colLabel, c) => {
    const addr = XLSX.utils.encode_cell({ r: 5, c })
    setStyledCell(ws, addr, colLabel, {
      fill: { fgColor: { rgb: '4C1D95' } },
      font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
      alignment: {
        horizontal: c === 0 || c === 1 || c === 9 || c === 10 ? 'center' : 'left',
        vertical: 'center',
      },
      border: {
        top: { style: 'thin', color: { rgb: '4C1D95' } },
        bottom: { style: 'medium', color: { rgb: '3B0764' } },
        left: { style: 'thin', color: { rgb: '6D28D9' } },
        right: { style: 'thin', color: { rgb: '6D28D9' } },
      },
    })
  })

  // Style data rows (row 6+)
  rows.forEach((lead, rowIdx) => {
    const r = 6 + rowIdx
    const zebraFill = rowIdx % 2 === 1 ? 'F8FAFC' : 'FFFFFF'
    const rowValues = normalizeRowValues(lead, rowIdx, sources)

    rowValues.forEach((val, c) => {
      const addr = XLSX.utils.encode_cell({ r, c })
      const baseStyle: NonNullable<CellObject['s']> = {
        fill: { fgColor: { rgb: zebraFill } },
        font: {
          name: 'Calibri',
          sz: 10,
          bold: c === 2,
          color: { rgb: c === 2 ? '0F172A' : '334155' },
        },
        alignment: {
          horizontal: c === 0 || c === 1 || c === 9 || c === 10 ? 'center' : 'left',
          vertical: 'center',
          wrapText: c === 11,
        },
        border: THIN_BORDER,
      }

      if (c === 5 && lead.city) {
        baseStyle.fill = { fgColor: { rgb: 'EFF6FF' } }
        baseStyle.font = { name: 'Calibri', sz: 10, bold: true, color: { rgb: '1D4ED8' } }
      } else if (c === 6 && lead.platform) {
        const tone = getPlatformExcelTone(lead.platform)
        baseStyle.fill = { fgColor: { rgb: tone.fill } }
        baseStyle.font = { name: 'Calibri', sz: 10, bold: true, color: { rgb: tone.font } }
      } else if (c === 10) {
        const tone = STATUS_EXCEL_TONES[lead.status] ?? STATUS_EXCEL_TONES.Pending
        baseStyle.fill = { fgColor: { rgb: tone.fill } }
        baseStyle.font = { name: 'Calibri', sz: 10, bold: true, color: { rgb: tone.font } }
      }

      setStyledCell(ws, addr, val, baseStyle)
    })
  })

  // Auto-calculate clean column widths and row heights
  const maxLengths = EXCEL_COLUMNS.map((h) => h.length + 3)
  rows.forEach((lead, idx) => {
    const vals = normalizeRowValues(lead, idx, sources)
    vals.forEach((v, c) => {
      maxLengths[c] = Math.max(maxLengths[c], String(v ?? '').length + 3)
    })
  })
  ws['!cols'] = maxLengths.map((len, idx) => ({
    wch: Math.min(idx === 11 ? 38 : 30, Math.max(idx === 0 ? 9 : 13, len)),
  }))
  ws['!rows'] = [
    { hpt: 32 },
    { hpt: 22 },
    { hpt: 10 },
    { hpt: 26 },
    { hpt: 10 },
    { hpt: 26 },
    ...rows.map(() => ({ hpt: 22 })),
  ]

  // Second worksheet: Status & Platform Summary
  const platformRows = getTopPlatforms(rows, 10)
  const summaryRows: Array<Array<string | number>> = [
    ['Lead Summary Breakdown'],
    [`Period: ${rangeText}`],
    [],
    ['Status', 'Lead Count', 'Share (%)'],
    ...(['Pending', 'Ongoing', 'Approved', 'Completed', 'Cancel'] as const).map(
      (s) => {
        const count =
          s === 'Pending'
            ? counts.Pending
            : s === 'Ongoing'
              ? counts.Ongoing
              : s === 'Approved'
                ? counts.Approved
                : s === 'Completed'
                  ? counts.Completed
                  : counts.Cancel
        const pct = rows.length ? `${Math.round((count / rows.length) * 1000) / 10}%` : '0%'
        return [s, count, pct]
      },
    ),
    ['Total', counts.All, '100%'],
    [],
    ['Top Platforms', 'Lead Count', 'Share (%)'],
    ...platformRows.map(([platform, count]) => [
      platform,
      count,
      rows.length ? `${Math.round((count / rows.length) * 1000) / 10}%` : '0%',
    ]),
  ]

  const summaryWs = XLSX.utils.aoa_to_sheet(summaryRows)
  summaryWs['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } },
  ]
  for (let c = 0; c < 3; c += 1) {
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r: 0, c }),
      c === 0 ? 'Lead Summary Breakdown' : '',
      {
        fill: { fgColor: { rgb: '5B21B6' } },
        font: { name: 'Calibri', sz: 13, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
      },
    )
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r: 1, c }),
      c === 0 ? `Period: ${rangeText}` : '',
      {
        fill: { fgColor: { rgb: 'F3E8FF' } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '4C1D95' } },
        alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
      },
    )
  }

  // Style section headers on summary sheet (row 3 and row 11)
  const platformHeaderRow = 11
  ;[3, platformHeaderRow].forEach((headerRow) => {
    const labels =
      headerRow === 3
        ? ['Status', 'Lead Count', 'Share (%)']
        : ['Top Platforms', 'Lead Count', 'Share (%)']
    labels.forEach((label, c) => {
      setStyledCell(summaryWs, XLSX.utils.encode_cell({ r: headerRow, c }), label, {
        fill: { fgColor: { rgb: '4C1D95' } },
        font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: c === 0 ? 'left' : 'center', vertical: 'center' },
        border: THIN_BORDER,
      })
    })
  })

  // Style status summary rows (rows 4..8) and Total (row 9)
  ;(['Pending', 'Ongoing', 'Approved', 'Completed', 'Cancel'] as const).forEach(
    (s, idx) => {
      const r = 4 + idx
      const tone = STATUS_EXCEL_TONES[s]
      const count = summaryRows[r][1]
      const pct = summaryRows[r][2]
      setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 0 }), s, {
        fill: { fgColor: { rgb: tone.fill } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: tone.font } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: THIN_BORDER,
      })
      setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 1 }), count, {
        fill: { fgColor: { rgb: 'FFFFFF' } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: THIN_BORDER,
      })
      setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 2 }), pct, {
        fill: { fgColor: { rgb: 'FFFFFF' } },
        font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: THIN_BORDER,
      })
    },
  )

  setStyledCell(summaryWs, XLSX.utils.encode_cell({ r: 9, c: 0 }), 'Total', {
    fill: { fgColor: { rgb: 'F3E8FF' } },
    font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: '4C1D95' } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: THIN_BORDER,
  })
  setStyledCell(summaryWs, XLSX.utils.encode_cell({ r: 9, c: 1 }), counts.All, {
    fill: { fgColor: { rgb: 'F3E8FF' } },
    font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: '4C1D95' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: THIN_BORDER,
  })
  setStyledCell(summaryWs, XLSX.utils.encode_cell({ r: 9, c: 2 }), '100%', {
    fill: { fgColor: { rgb: 'F3E8FF' } },
    font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: '4C1D95' } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: THIN_BORDER,
  })

  platformRows.forEach(([platform, count], idx) => {
    const r = platformHeaderRow + 1 + idx
    const tone = getPlatformExcelTone(platform)
    const pct = rows.length ? `${Math.round((count / rows.length) * 1000) / 10}%` : '0%'
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 0 }), platform, {
      fill: { fgColor: { rgb: tone.fill } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: tone.font } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: THIN_BORDER,
    })
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 1 }), count, {
      fill: { fgColor: { rgb: 'FFFFFF' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: THIN_BORDER,
    })
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 2 }), pct, {
      fill: { fgColor: { rgb: 'FFFFFF' } },
      font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: THIN_BORDER,
    })
  })

  summaryWs['!cols'] = [{ wch: 24 }, { wch: 16 }, { wch: 14 }]
  summaryWs['!rows'] = [{ hpt: 30 }, { hpt: 22 }]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Lead Report')
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary')

  const safeFilename = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`
  XLSX.writeFile(wb, safeFilename)
}
