import { Filter, TrendingUp, Users } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { DashboardGraphRow, LeadRecord } from '@/types/lead'

interface StatusCounts {
  All: number
  Pending: number
  Ongoing: number
  Approved: number
  Completed: number
  Cancel: number
}

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--card)',
  borderColor: 'var(--border)',
  color: 'var(--foreground)',
  borderRadius: '0.5rem',
  fontSize: '12px',
}

export function LeadsStatusDonutCard({ counts }: { counts: StatusCounts }) {
  const segments = [
    { name: 'Approved', value: counts.Approved, color: '#16A34A' },
    { name: 'Completed', value: counts.Completed, color: '#7C3AED' },
    { name: 'Ongoing', value: counts.Ongoing, color: '#2563EB' },
    { name: 'Pending', value: counts.Pending, color: '#F59E0B' },
    { name: 'Cancel', value: counts.Cancel, color: '#EF4444' },
  ]

  const total = Math.max(
    1,
    segments.reduce((acc, s) => acc + s.value, 0),
  )
  const nonZero = segments.filter((s) => s.value > 0)
  const chartData =
    nonZero.length > 0 ? nonZero : [{ name: 'No Leads', value: 1, color: '#E2E8F0' }]

  return (
    <Card className="min-w-0 gap-2 py-4 shadow-xs">
      <CardHeader className="px-4 pb-1">
        <CardTitle className="flex items-center gap-2 text-sm font-bold">
          <Users className="size-4 text-primary" />
          Leads by Status
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4 px-4 pt-1 sm:flex-row">
        <div className="relative h-36 w-36 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={58}
                paddingAngle={nonZero.length > 1 ? 2 : 0}
                stroke="none"
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              {nonZero.length > 0 ? (
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              ) : null}
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-bold text-foreground">
              {counts.All}
            </span>
            <span className="text-[11px] text-muted-foreground">
              Total Leads
            </span>
          </div>
        </div>

        <div className="w-full flex-1 space-y-2 text-xs">
          {segments.map((seg) => {
            const pct = ((seg.value / total) * 100).toFixed(1)
            return (
              <div
                key={seg.name}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-foreground">{seg.name}</span>
                </div>
                <span className="font-semibold text-foreground">
                  {seg.value}{' '}
                  <span className="font-normal text-muted-foreground">
                    ({pct}%)
                  </span>
                </span>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

export function LeadPerformanceAreaCard({
  leads,
  graphRows,
}: {
  leads: LeadRecord[]
  graphRows: DashboardGraphRow[]
}) {
  const data = (() => {
    const byDate = new Map<string, number>()
    for (const lead of leads) {
      const d = lead.lead_date?.slice(5, 10) || 'Recent'
      byDate.set(d, (byDate.get(d) ?? 0) + 1)
    }
    const entries = Array.from(byDate.entries()).slice(0, 7).reverse()
    if (entries.length >= 2) {
      return entries.map(([label, leadsCount]) => ({
        label,
        leads: leadsCount,
      }))
    }
    if (graphRows.length > 0) {
      return graphRows.map((r) => ({
        label: r.year,
        leads:
          Number(r.pending_count) +
          Number(r.ongoing_count) +
          Number(r.approved_count) +
          Number(r.completed_count),
      }))
    }
    return []
  })()

  return (
    <Card className="min-w-0 gap-2 py-4 shadow-xs">
      <CardHeader className="px-4 pb-1">
        <CardTitle className="flex items-center gap-2 text-sm font-bold">
          <TrendingUp className="size-4 text-primary" />
          Lead Performance
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pt-1">
        {data.length === 0 ? (
          <div className="flex h-36 items-center justify-center text-xs text-muted-foreground">
            No performance data available yet.
          </div>
        ) : (
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="leadPerfRecharts"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#6D28D9" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6D28D9" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="leads"
                  name="Leads"
                  stroke="#6D28D9"
                  strokeWidth={2.5}
                  fill="url(#leadPerfRecharts)"
                  dot={{
                    r: 3.5,
                    fill: 'var(--card)',
                    stroke: '#6D28D9',
                    strokeWidth: 2,
                  }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function LeadConversionFunnelCard({
  counts,
}: {
  counts: StatusCounts
}) {
  const total = Math.max(1, counts.All)
  const stages = [
    {
      name: 'Total Leads',
      value: counts.All,
      display: counts.All,
      color: '#6D28D9',
    },
    {
      name: 'Ongoing',
      value: Math.max(counts.Ongoing, Math.round(total * 0.72)),
      display: counts.Ongoing,
      color: '#2563EB',
    },
    {
      name: 'Approved',
      value: Math.max(counts.Approved, Math.round(total * 0.48)),
      display: counts.Approved,
      color: '#10B981',
    },
    {
      name: 'Completed',
      value: Math.max(counts.Completed, Math.round(total * 0.3)),
      display: counts.Completed,
      color: '#65A30D',
    },
  ]

  return (
    <Card className="min-w-0 gap-2 py-4 shadow-xs">
      <CardHeader className="px-4 pb-1">
        <CardTitle className="flex items-center gap-2 text-sm font-bold">
          <Filter className="size-4 text-primary" />
          Lead Conversion Funnel
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4 px-4 pt-1 sm:flex-row">
        <div className="h-36 w-36 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <FunnelChart>
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(_, __, props) => [
                  props?.payload?.display ?? 0,
                  props?.payload?.name ?? '',
                ]}
              />
              <Funnel dataKey="value" data={stages} isAnimationActive={false}>
                {stages.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} stroke="none" />
                ))}
                <LabelList
                  position="center"
                  dataKey="display"
                  fill="#FFFFFF"
                  fontSize={11}
                  fontWeight={700}
                />
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
        </div>

        <div className="w-full flex-1 space-y-2.5 text-xs">
          {stages.map((stage) => {
            const pct = ((stage.display / total) * 100).toFixed(1)
            return (
              <div
                key={stage.name}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: stage.color }}
                  />
                  <span className="text-foreground">{stage.name}</span>
                </div>
                <span className="font-semibold text-foreground">
                  {stage.display}{' '}
                  {stage.name !== 'Total Leads' ? (
                    <span className="font-normal text-muted-foreground">
                      ({pct}%)
                    </span>
                  ) : null}
                </span>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
