import { PageHeader } from '@/components/shared/PageHeader'

export function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Analyze lead conversion, source ROI and team performance."
      />
      <div className="card border border-base-300 bg-base-200 shadow-sm">
        <div className="card-body">
          <h2 className="card-title text-base">Lead Analytics & Exports</h2>
          <p className="text-sm opacity-70">Reports module ready.</p>
        </div>
      </div>
    </div>
  )
}
