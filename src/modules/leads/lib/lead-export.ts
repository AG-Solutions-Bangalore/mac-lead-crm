import type { CellObject, WorkSheet } from 'xlsx-js-style'
import { formatProjectTimeline } from '@/lib/status-config'
import { leadApi, type LeadsQueryParams } from '@/modules/leads/api/leadApi'
import {
  getTopPlatforms,
  resolveSourceName,
  summarizeLeadStatuses,
} from '@/modules/leads/lib/lead-summary'
import type { ActiveSource, LeadRecord } from '@/types/lead'

export interface ExportLeadsOptions {
  rows: LeadRecord[]
  sources: ActiveSource[]
  filename: string
  title?: string
  fromDate?: string
  toDate?: string
  statusFilter?: string
  scopeLabel?: string
}

const REPORT_COLUMNS = [
  'Sl. No',
  'Lead Code',
  'Full Name',
  'Phone Number',
  'Email Address',
  'City',
  'Platform',
  'Lead Source',
  'Project Timeline',
  'Lead Date',
  'Status',
  'Remarks',
] as const

const GRID_BORDER = {
  top: { style: 'thin', color: { rgb: 'CBD5E1' } },
  bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
  left: { style: 'thin', color: { rgb: 'CBD5E1' } },
  right: { style: 'thin', color: { rgb: 'CBD5E1' } },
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
  if (key.includes('insta') || key === 'ig') {
    return { fill: 'FCE7F3', font: 'BE185D' }
  }
  if (key.includes('social')) {
    return { fill: 'E0F2FE', font: '0369A1' }
  }
  if (key.includes('whatsapp') || key.includes('direct')) {
    return { fill: 'DCFCE7', font: '15803D' }
  }
  return { fill: 'F1F5F9', font: '334155' }
}

function getTimelineExcelTone(timeline?: string): {
  fill: string
  font: string
} | null {
  const key = (timeline ?? '').toLowerCase()
  if (key.includes('immediate') || key.includes('week')) {
    return { fill: 'FEF9C3', font: '854D0E' }
  }
  if (key.includes('1 month') || key.includes('within_1_month')) {
    return { fill: 'E0F2FE', font: '0369A1' }
  }
  return null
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

function formatPlatformLabel(platform?: string): string {
  if (!platform?.trim()) return '—'
  return platform
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function normalizeRowValues(
  lead: LeadRecord,
  index: number,
  sources: ActiveSource[],
): Array<string | number> {
  return [
    index + 1,
    formatLeadCode(lead.id),
    lead.full_name || '—',
    lead.phone_number || '—',
    lead.email || '—',
    lead.city || '—',
    formatPlatformLabel(lead.platform),
    resolveSourceName(lead, sources),
    formatProjectTimeline(lead.start_your_project),
    formatExportDate(lead.lead_date),
    lead.status || 'Pending',
    lead.remarks?.trim() || '—',
  ]
}

function groupFieldCounts(
  rows: LeadRecord[],
  getter: (lead: LeadRecord) => string,
  limit = 10,
): Array<[string, number]> {
  const map = new Map<string, number>()
  for (const row of rows) {
    const label = getter(row).trim() || 'Unspecified'
    if (label === '—') continue
    map.set(label, (map.get(label) ?? 0) + 1)
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
}

function formatShare(count: number, total: number): string {
  if (!total) return '0%'
  return `${Math.round((count / total) * 1000) / 10}%`
}

function buildTextBar(count: number, total: number): string {
  if (!total) return '░░░░░░░░░░ 0%'
  const filled = Math.max(
    count > 0 ? 1 : 0,
    Math.round((count / total) * 10),
  )
  return `${'█'.repeat(filled)}${'░'.repeat(10 - filled)} ${formatShare(count, total)}`
}

/** Downloads a structured UTF-8 BOM CSV with executive summary header and breakdown footer. */
export function exportLeadsCsv({
  rows,
  sources,
  filename,
  title = 'Mac Lead CRM — Lead Report',
  fromDate,
  toDate,
  statusFilter = 'All Statuses',
  scopeLabel,
}: ExportLeadsOptions) {
  if (rows.length === 0) return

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
      : scopeLabel || 'Filtered Leads'

  const escapeCsvCell = (val: unknown) => {
    const text = String(val ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""')
    return `"${text}"`
  }

  const csvRow = (cells: Array<string | number>) =>
    cells.map(escapeCsvCell).join(',')

  const platformSummary = getTopPlatforms(rows, 8)
  const statusRows: Array<[string, number]> = [
    ['Pending', counts.Pending],
    ['Ongoing', counts.Ongoing],
    ['Approved', counts.Approved],
    ['Completed', counts.Completed],
    ['Cancel', counts.Cancel],
  ]

  const lines = [
    csvRow([title.toUpperCase(), `Generated: ${generatedAt}`]),
    csvRow([
      `Scope: ${rangeText}`,
      `Status Filter: ${statusFilter === 'all' || !statusFilter ? 'All Statuses' : statusFilter}`,
      `Total Records: ${counts.All}`,
      `Pending: ${counts.Pending}`,
      `Ongoing: ${counts.Ongoing}`,
      `Approved: ${counts.Approved}`,
      `Completed: ${counts.Completed}`,
      `Cancel: ${counts.Cancel}`,
    ]),
    '',
    csvRow([...REPORT_COLUMNS]),
    ...rows.map((lead, idx) => csvRow(normalizeRowValues(lead, idx, sources))),
    '',
    csvRow(['STATUS SUMMARY', 'Lead Count', 'Share (%)']),
    ...statusRows.map(([label, count]) =>
      csvRow([label, count, formatShare(count, rows.length)]),
    ),
    csvRow(['Total', counts.All, '100%']),
    '',
    csvRow(['PLATFORM SUMMARY', 'Lead Count', 'Share (%)']),
    ...platformSummary.map(([platform, count]) =>
      csvRow([formatPlatformLabel(platform), count, formatShare(count, rows.length)]),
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

/** Dynamically generates a colorful 3-sheet `.xlsx` workbook via xlsx-js-style. */
export async function exportLeadsExcel({
  rows,
  sources,
  filename,
  title = 'Mac Lead CRM — Lead Report',
  fromDate,
  toDate,
  statusFilter = 'All Statuses',
  scopeLabel,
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
      : scopeLabel || 'Filtered Leads'
  const statusLabel =
    statusFilter === 'all' || !statusFilter ? 'All Statuses' : statusFilter

  // ---------- SHEET 1: LEAD DIRECTORY ----------
  const bannerText = `${title.toUpperCase()}  •  EXECUTIVE SHEET`
  const subtitleText = `Scope: ${rangeText}   |   Status Filter: ${statusLabel}   |   Records: ${rows.length}   |   Exported: ${generatedAt}`

  const kpiCards = [
    { label: 'ALL LEADS', count: counts.All, fill: 'EDE9FE', font: '5B21B6' },
    { label: 'PENDING', count: counts.Pending, fill: 'FEF3C7', font: 'B45309' },
    { label: 'ONGOING', count: counts.Ongoing, fill: 'DBEAFE', font: '1D4ED8' },
    { label: 'APPROVED', count: counts.Approved, fill: 'DCFCE7', font: '15803D' },
    { label: 'COMPLETED', count: counts.Completed, fill: 'F3E8FF', font: '7C3AED' },
    { label: 'CANCELED', count: counts.Cancel, fill: 'FEE2E2', font: 'B91C1C' },
  ]

  const directoryRows: Array<Array<string | number>> = [
    [bannerText],
    [subtitleText],
    [],
    kpiCards.flatMap((c) => [c.label, '']),
    kpiCards.flatMap((c) => [`${c.count}  (${formatShare(c.count, rows.length)})`, '']),
    [],
    [...REPORT_COLUMNS],
    ...rows.map((lead, idx) => normalizeRowValues(lead, idx, sources)),
    ['', '', 'TOTAL RECORDS', rows.length, '', '', '', '', '', '', '', ''],
  ]

  const ws = XLSX.utils.aoa_to_sheet(directoryRows)

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: REPORT_COLUMNS.length - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: REPORT_COLUMNS.length - 1 } },
    // Merge each 2-column KPI card label & value
    ...kpiCards.flatMap((_, idx) => [
      { s: { r: 3, c: idx * 2 }, e: { r: 3, c: idx * 2 + 1 } },
      { s: { r: 4, c: idx * 2 }, e: { r: 4, c: idx * 2 + 1 } },
    ]),
  ]

  for (let c = 0; c < REPORT_COLUMNS.length; c += 1) {
    setStyledCell(
      ws,
      XLSX.utils.encode_cell({ r: 0, c }),
      c === 0 ? bannerText : '',
      {
        fill: { fgColor: { rgb: '4338CA' } },
        font: { name: 'Calibri', sz: 15, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
      },
    )

    setStyledCell(
      ws,
      XLSX.utils.encode_cell({ r: 1, c }),
      c === 0 ? subtitleText : '',
      {
        fill: { fgColor: { rgb: 'EEF2FF' } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '3730A3' } },
        alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
        border: { bottom: { style: 'medium', color: { rgb: 'C7D2FE' } } },
      },
    )
  }

  // Style 2-row KPI scorecards (rows 3 & 4)
  kpiCards.forEach((kpi, idx) => {
    for (const colOffset of [0, 1]) {
      const c = idx * 2 + colOffset
      setStyledCell(
        ws,
        XLSX.utils.encode_cell({ r: 3, c }),
        colOffset === 0 ? kpi.label : '',
        {
          fill: { fgColor: { rgb: kpi.fill } },
          font: { name: 'Calibri', sz: 9, bold: true, color: { rgb: kpi.font } },
          alignment: { horizontal: 'center', vertical: 'bottom' },
          border: {
            top: { style: 'thin', color: { rgb: 'CBD5E1' } },
            left: { style: 'thin', color: { rgb: 'CBD5E1' } },
            right: { style: 'thin', color: { rgb: 'CBD5E1' } },
          },
        },
      )
      setStyledCell(
        ws,
        XLSX.utils.encode_cell({ r: 4, c }),
        colOffset === 0
          ? `${kpi.count}  (${formatShare(kpi.count, rows.length)})`
          : '',
        {
          fill: { fgColor: { rgb: kpi.fill } },
          font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: kpi.font } },
          alignment: { horizontal: 'center', vertical: 'top' },
          border: {
            bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
            left: { style: 'thin', color: { rgb: 'CBD5E1' } },
            right: { style: 'thin', color: { rgb: 'CBD5E1' } },
          },
        },
      )
    }
  })

  // Table header row (row 6)
  REPORT_COLUMNS.forEach((colLabel, c) => {
    setStyledCell(ws, XLSX.utils.encode_cell({ r: 6, c }), colLabel, {
      fill: { fgColor: { rgb: '312E81' } },
      font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
      alignment: {
        horizontal:
          c === 0 || c === 1 || c === 6 || c === 9 || c === 10
            ? 'center'
            : 'left',
        vertical: 'center',
      },
      border: {
        top: { style: 'thin', color: { rgb: '312E81' } },
        bottom: { style: 'medium', color: { rgb: '6366F1' } },
        left: { style: 'thin', color: { rgb: '4338CA' } },
        right: { style: 'thin', color: { rgb: '4338CA' } },
      },
    })
  })

  // Enable Excel AutoFilter across the data header & rows
  const lastDataRowNumber = 7 + rows.length
  ws['!autofilter'] = { ref: `A7:L${lastDataRowNumber}` }

  // Style data rows (row 7+)
  rows.forEach((lead, rowIdx) => {
    const r = 7 + rowIdx
    const zebraFill = rowIdx % 2 === 1 ? 'F8FAFC' : 'FFFFFF'
    const rowValues = normalizeRowValues(lead, rowIdx, sources)

    rowValues.forEach((val, c) => {
      const addr = XLSX.utils.encode_cell({ r, c })
      const style: NonNullable<CellObject['s']> = {
        fill: { fgColor: { rgb: zebraFill } },
        font: {
          name: 'Calibri',
          sz: 10,
          bold: c === 2,
          color: { rgb: c === 2 ? '0F172A' : '334155' },
        },
        alignment: {
          horizontal:
            c === 0 || c === 1 || c === 6 || c === 9 || c === 10
              ? 'center'
              : 'left',
          vertical: 'center',
          wrapText: c === 11,
        },
        border: GRID_BORDER,
      }

      if (c === 1) {
        style.fill = { fgColor: { rgb: 'F1F5F9' } }
        style.font = { name: 'Calibri', sz: 9.5, bold: true, color: { rgb: '475569' } }
      } else if (c === 5 && lead.city) {
        style.fill = { fgColor: { rgb: 'E0F2FE' } }
        style.font = { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0369A1' } }
      } else if (c === 6 && lead.platform) {
        const tone = getPlatformExcelTone(lead.platform)
        style.fill = { fgColor: { rgb: tone.fill } }
        style.font = { name: 'Calibri', sz: 10, bold: true, color: { rgb: tone.font } }
      } else if (c === 7 && val !== '—') {
        style.fill = { fgColor: { rgb: 'F5F3FF' } }
        style.font = { name: 'Calibri', sz: 10, bold: true, color: { rgb: '5B21B6' } }
      } else if (c === 8) {
        const tone = getTimelineExcelTone(lead.start_your_project)
        if (tone) {
          style.fill = { fgColor: { rgb: tone.fill } }
          style.font = { name: 'Calibri', sz: 10, bold: true, color: { rgb: tone.font } }
        }
      } else if (c === 10) {
        const tone = STATUS_EXCEL_TONES[lead.status] ?? STATUS_EXCEL_TONES.Pending
        style.fill = { fgColor: { rgb: tone.fill } }
        style.font = { name: 'Calibri', sz: 10, bold: true, color: { rgb: tone.font } }
      }

      setStyledCell(ws, addr, val, style)
    })
  })

  // Footer summary row
  const footerRowIndex = 7 + rows.length
  for (let c = 0; c < REPORT_COLUMNS.length; c += 1) {
    const val = c === 2 ? 'TOTAL EXPORTED LEADS' : c === 3 ? rows.length : ''
    setStyledCell(ws, XLSX.utils.encode_cell({ r: footerRowIndex, c }), val, {
      fill: { fgColor: { rgb: 'EEF2FF' } },
      font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: '312E81' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: {
        top: { style: 'medium', color: { rgb: '6366F1' } },
        bottom: { style: 'thin', color: { rgb: 'C7D2FE' } },
      },
    })
  }

  const maxLengths = REPORT_COLUMNS.map((h) => h.length + 4)
  rows.forEach((lead, idx) => {
    normalizeRowValues(lead, idx, sources).forEach((v, c) => {
      maxLengths[c] = Math.max(maxLengths[c], String(v ?? '').length + 4)
    })
  })
  ws['!cols'] = maxLengths.map((len, idx) => ({
    wch: Math.min(idx === 11 ? 40 : 30, Math.max(idx === 0 ? 9 : 14, len)),
  }))
  ws['!rows'] = [
    { hpt: 36 },
    { hpt: 22 },
    { hpt: 8 },
    { hpt: 20 },
    { hpt: 24 },
    { hpt: 10 },
    { hpt: 28 },
    ...rows.map(() => ({ hpt: 23 })),
    { hpt: 26 },
  ]

  // ---------- SHEET 2: EXECUTIVE SUMMARY ----------
  const platformRows = getTopPlatforms(rows, 10)
  const sourceRows = groupFieldCounts(rows, (l) => resolveSourceName(l, sources))
  const cityRows = groupFieldCounts(rows, (l) => l.city ?? '')

  const statusBreakdownRows: Array<{ label: string; count: number }> = [
    { label: 'Pending', count: counts.Pending },
    { label: 'Ongoing', count: counts.Ongoing },
    { label: 'Approved', count: counts.Approved },
    { label: 'Completed', count: counts.Completed },
    { label: 'Cancel', count: counts.Cancel },
  ]

  const summarySheetData: Array<Array<string | number>> = [
    ['MAC LEAD CRM  •  ANALYTICS & BREAKDOWN SUMMARY'],
    [`Scope: ${rangeText}   |   Total Leads: ${counts.All}   |   Generated: ${generatedAt}`],
    [],
    ['STATUS DISTRIBUTION', 'Lead Count', 'Share (%)', 'Visual Volume'],
    ...statusBreakdownRows.map((s) => [
      s.label,
      s.count,
      formatShare(s.count, rows.length),
      buildTextBar(s.count, rows.length),
    ]),
    ['Total', counts.All, '100%', '██████████ 100%'],
    [],
    ['PLATFORM BREAKDOWN', 'Lead Count', 'Share (%)', 'Visual Volume'],
    ...platformRows.map(([platform, count]) => [
      formatPlatformLabel(platform),
      count,
      formatShare(count, rows.length),
      buildTextBar(count, rows.length),
    ]),
    [],
    ['SOURCE BREAKDOWN', 'Lead Count', 'Share (%)', 'Visual Volume'],
    ...sourceRows.map(([src, count]) => [
      src,
      count,
      formatShare(count, rows.length),
      buildTextBar(count, rows.length),
    ]),
    [],
    ['TOP CITIES', 'Lead Count', 'Share (%)', 'Visual Volume'],
    ...cityRows.map(([city, count]) => [
      city,
      count,
      formatShare(count, rows.length),
      buildTextBar(count, rows.length),
    ]),
  ]

  const summaryWs = XLSX.utils.aoa_to_sheet(summarySheetData)
  summaryWs['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } },
  ]
  for (let c = 0; c < 4; c += 1) {
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r: 0, c }),
      c === 0 ? 'MAC LEAD CRM  •  ANALYTICS & BREAKDOWN SUMMARY' : '',
      {
        fill: { fgColor: { rgb: '4338CA' } },
        font: { name: 'Calibri', sz: 14, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
      },
    )
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r: 1, c }),
      c === 0
        ? `Scope: ${rangeText}   |   Total Leads: ${counts.All}   |   Generated: ${generatedAt}`
        : '',
      {
        fill: { fgColor: { rgb: 'EEF2FF' } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '3730A3' } },
        alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
      },
    )
  }

  const styleSummaryHeader = (rowIndex: number, headers: string[]) => {
    headers.forEach((h, c) => {
      setStyledCell(summaryWs, XLSX.utils.encode_cell({ r: rowIndex, c }), h, {
        fill: { fgColor: { rgb: '312E81' } },
        font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: c === 0 || c === 3 ? 'left' : 'center', vertical: 'center' },
        border: GRID_BORDER,
      })
    })
  }

  // Section 1: Status (header row 3, rows 4..8, total row 9)
  styleSummaryHeader(3, ['STATUS DISTRIBUTION', 'Lead Count', 'Share (%)', 'Visual Volume'])
  statusBreakdownRows.forEach((s, idx) => {
    const r = 4 + idx
    const tone = STATUS_EXCEL_TONES[s.label] ?? STATUS_EXCEL_TONES.Pending
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 0 }), s.label, {
      fill: { fgColor: { rgb: tone.fill } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: tone.font } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: GRID_BORDER,
    })
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 1 }), s.count, {
      fill: { fgColor: { rgb: 'FFFFFF' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: GRID_BORDER,
    })
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r, c: 2 }),
      formatShare(s.count, rows.length),
      {
        fill: { fgColor: { rgb: 'FFFFFF' } },
        font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: GRID_BORDER,
      },
    )
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r, c: 3 }),
      buildTextBar(s.count, rows.length),
      {
        fill: { fgColor: { rgb: 'F8FAFC' } },
        font: { name: 'Consolas', sz: 9.5, bold: true, color: { rgb: tone.font } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: GRID_BORDER,
      },
    )
  })
  ;(['Total', counts.All, '100%', '██████████ 100%'] as const).forEach((val, c) => {
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r: 9, c }), val, {
      fill: { fgColor: { rgb: 'EEF2FF' } },
      font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: '312E81' } },
      alignment: { horizontal: c === 0 || c === 3 ? 'left' : 'center', vertical: 'center' },
      border: GRID_BORDER,
    })
  })

  // Section 2: Platforms (starts at row 11)
  const platHeaderRow = 11
  styleSummaryHeader(platHeaderRow, ['PLATFORM BREAKDOWN', 'Lead Count', 'Share (%)', 'Visual Volume'])
  platformRows.forEach(([platform, count], idx) => {
    const r = platHeaderRow + 1 + idx
    const tone = getPlatformExcelTone(platform)
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r, c: 0 }),
      formatPlatformLabel(platform),
      {
        fill: { fgColor: { rgb: tone.fill } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: tone.font } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: GRID_BORDER,
      },
    )
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 1 }), count, {
      fill: { fgColor: { rgb: 'FFFFFF' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: GRID_BORDER,
    })
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r, c: 2 }),
      formatShare(count, rows.length),
      {
        fill: { fgColor: { rgb: 'FFFFFF' } },
        font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: GRID_BORDER,
      },
    )
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r, c: 3 }),
      buildTextBar(count, rows.length),
      {
        fill: { fgColor: { rgb: 'F8FAFC' } },
        font: { name: 'Consolas', sz: 9.5, bold: true, color: { rgb: tone.font } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: GRID_BORDER,
      },
    )
  })

  // Section 3: Sources
  const srcHeaderRow = platHeaderRow + 1 + platformRows.length + 1
  styleSummaryHeader(srcHeaderRow, ['SOURCE BREAKDOWN', 'Lead Count', 'Share (%)', 'Visual Volume'])
  sourceRows.forEach(([src, count], idx) => {
    const r = srcHeaderRow + 1 + idx
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 0 }), src, {
      fill: { fgColor: { rgb: 'F5F3FF' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '5B21B6' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: GRID_BORDER,
    })
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 1 }), count, {
      fill: { fgColor: { rgb: 'FFFFFF' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: GRID_BORDER,
    })
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r, c: 2 }),
      formatShare(count, rows.length),
      {
        fill: { fgColor: { rgb: 'FFFFFF' } },
        font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: GRID_BORDER,
      },
    )
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r, c: 3 }),
      buildTextBar(count, rows.length),
      {
        fill: { fgColor: { rgb: 'F8FAFC' } },
        font: { name: 'Consolas', sz: 9.5, bold: true, color: { rgb: '6D28D9' } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: GRID_BORDER,
      },
    )
  })

  // Section 4: Top Cities
  const cityHeaderRow = srcHeaderRow + 1 + sourceRows.length + 1
  styleSummaryHeader(cityHeaderRow, ['TOP CITIES', 'Lead Count', 'Share (%)', 'Visual Volume'])
  cityRows.forEach(([city, count], idx) => {
    const r = cityHeaderRow + 1 + idx
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 0 }), city, {
      fill: { fgColor: { rgb: 'E0F2FE' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0369A1' } },
      alignment: { horizontal: 'left', vertical: 'center' },
      border: GRID_BORDER,
    })
    setStyledCell(summaryWs, XLSX.utils.encode_cell({ r, c: 1 }), count, {
      fill: { fgColor: { rgb: 'FFFFFF' } },
      font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: GRID_BORDER,
    })
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r, c: 2 }),
      formatShare(count, rows.length),
      {
        fill: { fgColor: { rgb: 'FFFFFF' } },
        font: { name: 'Calibri', sz: 10, color: { rgb: '475569' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: GRID_BORDER,
      },
    )
    setStyledCell(
      summaryWs,
      XLSX.utils.encode_cell({ r, c: 3 }),
      buildTextBar(count, rows.length),
      {
        fill: { fgColor: { rgb: 'F8FAFC' } },
        font: { name: 'Consolas', sz: 9.5, bold: true, color: { rgb: '0284C7' } },
        alignment: { horizontal: 'left', vertical: 'center' },
        border: GRID_BORDER,
      },
    )
  })

  summaryWs['!cols'] = [{ wch: 26 }, { wch: 15 }, { wch: 13 }, { wch: 26 }]
  summaryWs['!rows'] = [{ hpt: 34 }, { hpt: 22 }]

  // ---------- SHEET 3: FOLLOW-UP ACTION SHEET ----------
  const actionableLeads = rows.filter(
    (l) => l.status === 'Pending' || l.status === 'Ongoing',
  )
  const followUpHeaders = [
    'Priority',
    'Lead Code',
    'Full Name',
    'Phone Number',
    'City',
    'Platform',
    'Lead Date',
    'Current Status',
    'Existing Remarks',
    'Next Follow-up Notes',
  ]
  const followUpRows: Array<Array<string | number>> = [
    ['FOLLOW-UP CALL SHEET  •  ACTIVE PIPELINE (PENDING & ONGOING)'],
    [`Active Leads Requiring Action: ${actionableLeads.length}   |   Scope: ${rangeText}`],
    [],
    followUpHeaders,
    ...actionableLeads.map((lead) => [
      lead.status === 'Ongoing' ? 'High (Active)' : 'Normal (New)',
      formatLeadCode(lead.id),
      lead.full_name || '—',
      lead.phone_number || '—',
      lead.city || '—',
      formatPlatformLabel(lead.platform),
      formatExportDate(lead.lead_date),
      lead.status,
      lead.remarks?.trim() || '—',
      '',
    ]),
  ]

  const followWs = XLSX.utils.aoa_to_sheet(followUpRows)
  followWs['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: followUpHeaders.length - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: followUpHeaders.length - 1 } },
  ]
  for (let c = 0; c < followUpHeaders.length; c += 1) {
    setStyledCell(
      followWs,
      XLSX.utils.encode_cell({ r: 0, c }),
      c === 0 ? 'FOLLOW-UP CALL SHEET  •  ACTIVE PIPELINE (PENDING & ONGOING)' : '',
      {
        fill: { fgColor: { rgb: '0F766E' } },
        font: { name: 'Calibri', sz: 14, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
      },
    )
    setStyledCell(
      followWs,
      XLSX.utils.encode_cell({ r: 1, c }),
      c === 0
        ? `Active Leads Requiring Action: ${actionableLeads.length}   |   Scope: ${rangeText}`
        : '',
      {
        fill: { fgColor: { rgb: 'CCFBF1' } },
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '115E59' } },
        alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
      },
    )
    setStyledCell(
      followWs,
      XLSX.utils.encode_cell({ r: 3, c }),
      followUpHeaders[c],
      {
        fill: { fgColor: { rgb: '134E4A' } },
        font: { name: 'Calibri', sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: c === 0 || c === 1 || c === 6 || c === 7 ? 'center' : 'left', vertical: 'center' },
        border: GRID_BORDER,
      },
    )
  }

  actionableLeads.forEach((lead, idx) => {
    const r = 4 + idx
    const isHigh = lead.status === 'Ongoing'
    const rowVals = followUpRows[r]
    rowVals.forEach((val, c) => {
      const style: NonNullable<CellObject['s']> = {
        fill: { fgColor: { rgb: c === 9 ? 'FFFBEB' : idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF' } },
        font: { name: 'Calibri', sz: 10, bold: c === 2, color: { rgb: '1E293B' } },
        alignment: { horizontal: c === 0 || c === 1 || c === 6 || c === 7 ? 'center' : 'left', vertical: 'center' },
        border: GRID_BORDER,
      }
      if (c === 0) {
        style.fill = { fgColor: { rgb: isHigh ? 'FEE2E2' : 'FEF3C7' } }
        style.font = { name: 'Calibri', sz: 10, bold: true, color: { rgb: isHigh ? 'B91C1C' : 'B45309' } }
      } else if (c === 7) {
        const tone = STATUS_EXCEL_TONES[lead.status] ?? STATUS_EXCEL_TONES.Pending
        style.fill = { fgColor: { rgb: tone.fill } }
        style.font = { name: 'Calibri', sz: 10, bold: true, color: { rgb: tone.font } }
      }
      setStyledCell(followWs, XLSX.utils.encode_cell({ r, c }), val, style)
    })
  })
  followWs['!cols'] = [
    { wch: 16 },
    { wch: 13 },
    { wch: 24 },
    { wch: 18 },
    { wch: 16 },
    { wch: 15 },
    { wch: 15 },
    { wch: 16 },
    { wch: 30 },
    { wch: 30 },
  ]
  followWs['!rows'] = [{ hpt: 34 }, { hpt: 22 }, { hpt: 8 }, { hpt: 26 }]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Lead Report')
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Executive Summary')
  XLSX.utils.book_append_sheet(wb, followWs, 'Follow-up Sheet')

  const safeFilename = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`
  XLSX.writeFile(wb, safeFilename)
}

interface ServerExportParams {
  format: 'excel' | 'csv'
  sources: ActiveSource[]
  filename: string
  title?: string
  scopeLabel?: string
  statusFilter?: string
  selectedRows?: LeadRecord[]
  query?: Omit<LeadsQueryParams, 'page' | 'per_page'>
}

/** Exports either selected rows or all server-matched leads (up to 1000) in Excel or CSV format. */
export async function exportServerLeads({
  format,
  sources,
  filename,
  title,
  scopeLabel,
  statusFilter,
  selectedRows,
  query,
}: ServerExportParams): Promise<number> {
  const rows =
    selectedRows && selectedRows.length > 0
      ? selectedRows
      : (
          await leadApi.getLeads({
            page: 1,
            per_page: 1000,
            search: query?.search,
            source_id: query?.source_id,
            status: query?.status,
          })
        ).items

  if (rows.length === 0) return 0

  const options: ExportLeadsOptions = {
    rows,
    sources,
    filename,
    title,
    scopeLabel,
    statusFilter,
  }
  if (format === 'excel') {
    await exportLeadsExcel(options)
  } else {
    exportLeadsCsv(options)
  }
  return rows.length
}
