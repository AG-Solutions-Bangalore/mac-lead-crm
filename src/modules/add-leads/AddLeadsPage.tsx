import { useState, type ChangeEvent, type FormEvent } from 'react'
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Save,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { CUSTOM_EXCEL_FORMAT_URL } from '@/config/base-url'
import { getStatusStyle } from '@/lib/status-config'
import {
  useActiveSourcesQuery,
  useCreateLeadMutation,
  useDeleteLeadMutation,
  useImportAutoExcelMutation,
  useImportCustomExcelMutation,
  useLeadsQuery,
} from '@/modules/leads/hooks/useLeads'

const START_PROJECT_OPTIONS = [
  'Immediately',
  'Within 1 Month',
  '1 - 3 Months',
  '3+ Months',
]

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export function AddLeadsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'bulk' ? 'bulk' : 'manual'

  const { data: sources = [] } = useActiveSourcesQuery()
  const { data: leadsData } = useLeadsQuery({ page: 1 })
  const leads = leadsData?.items ?? []
  const createLeadMutation = useCreateLeadMutation()
  const deleteMutation = useDeleteLeadMutation()
  const importCustomMutation = useImportCustomExcelMutation()
  const importAutoMutation = useImportAutoExcelMutation()

  const [sourceId, setSourceId] = useState('')
  const [leadDate, setLeadDate] = useState(todayIso)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [platform, setPlatform] = useState('')
  const [startYourProject, setStartYourProject] = useState('')
  const [remarks, setRemarks] = useState('')

  const [importType, setImportType] = useState<'custom' | 'auto'>('custom')
  const [bulkSourceId, setBulkSourceId] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const recentLeads = leads.slice(0, 5)

  const resetManualForm = () => {
    setSourceId('')
    setLeadDate(todayIso())
    setFullName('')
    setEmail('')
    setPhoneNumber('')
    setCity('')
    setAddress('')
    setPlatform('')
    setStartYourProject('')
    setRemarks('')
  }

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!sourceId || !leadDate || !fullName.trim() || !phoneNumber.trim()) {
      toast.error('Please fill Source, Lead Date, Full Name, and Phone Number.')
      return
    }

    try {
      await createLeadMutation.mutateAsync({
        source_id: sourceId,
        lead_date: leadDate,
        full_name: fullName.trim(),
        email: email.trim() || undefined,
        phone_number: phoneNumber.trim(),
        city: city.trim() || undefined,
        address: address.trim() || undefined,
        platform: platform.trim() || undefined,
        start_your_project: startYourProject || undefined,
        remarks: remarks.trim() || undefined,
      })
      toast.success('Lead created successfully!')
      resetManualForm()
    } catch {
      toast.error('Failed to create lead. Please check your inputs.')
    }
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    setSelectedFile(file)
  }

  const isUploading =
    importCustomMutation.isPending || importAutoMutation.isPending

  const handleBulkUpload = async (e: FormEvent) => {
    e.preventDefault()
    if (!bulkSourceId) {
      toast.error('Please select a Lead Source.')
      return
    }
    if (!selectedFile) {
      toast.error('Please choose an Excel or CSV file to upload.')
      return
    }

    try {
      if (importType === 'custom') {
        await importCustomMutation.mutateAsync({
          sourceId: bulkSourceId,
          file: selectedFile,
        })
      } else {
        await importAutoMutation.mutateAsync({
          sourceId: bulkSourceId,
          file: selectedFile,
        })
      }
      toast.success(
        `${importType === 'custom' ? 'Custom' : 'Auto'} Excel leads imported successfully!`,
      )
      setSelectedFile(null)
    } catch {
      toast.error(
        'Bulk import failed. Please verify the file format and try again.',
      )
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          activeTab === 'bulk'
            ? 'Bulk Upload Leads'
            : 'Add Lead (Manual Entry)'
        }
        subtitle={
          activeTab === 'bulk'
            ? 'Import multiple leads using Custom Import or Auto Lead Excel.'
            : 'Create a new lead by filling in the details below.'
        }
      />

      <div role="tablist" className="tabs tabs-boxed w-fit bg-base-200">
        <button
          type="button"
          role="tab"
          onClick={() => setSearchParams({})}
          className={`tab ${activeTab === 'manual' ? 'tab-active' : ''}`}
        >
          Manual Entry
        </button>
        <button
          type="button"
          role="tab"
          onClick={() => setSearchParams({ tab: 'bulk' })}
          className={`tab ${activeTab === 'bulk' ? 'tab-active' : ''}`}
        >
          Bulk Upload (Excel)
        </button>
      </div>

      {activeTab === 'manual' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card min-w-0 border border-base-300 bg-base-200 shadow-sm lg:col-span-2">
            <div className="card-body">
              <h2 className="card-title text-base">Lead Details</h2>
              <form onSubmit={handleManualSubmit} className="mt-2 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="form-control w-full">
                    <div className="label">
                      <span className="label-text">
                        Source <span className="text-error">*</span>
                      </span>
                    </div>
                    <select
                      value={sourceId}
                      onChange={(e) => setSourceId(e.target.value)}
                      className="select select-bordered w-full bg-base-100"
                    >
                      <option value="">Select Source</option>
                      {sources.map((s) => (
                        <option key={String(s.id)} value={String(s.id)}>
                          {s.source_name ??
                            s.name ??
                            s.title ??
                            `Source ${s.id}`}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-control w-full">
                    <div className="label">
                      <span className="label-text">
                        Lead Date <span className="text-error">*</span>
                      </span>
                    </div>
                    <input
                      type="date"
                      value={leadDate}
                      onChange={(e) => setLeadDate(e.target.value)}
                      className="input input-bordered w-full bg-base-100"
                    />
                  </label>

                  <label className="form-control w-full">
                    <div className="label">
                      <span className="label-text">
                        Full Name <span className="text-error">*</span>
                      </span>
                    </div>
                    <input
                      placeholder="Enter full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="input input-bordered w-full bg-base-100"
                    />
                  </label>

                  <label className="form-control w-full">
                    <div className="label">
                      <span className="label-text">Email</span>
                    </div>
                    <input
                      type="email"
                      placeholder="Enter email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input input-bordered w-full bg-base-100"
                    />
                  </label>

                  <label className="form-control w-full">
                    <div className="label">
                      <span className="label-text">
                        Phone Number <span className="text-error">*</span>
                      </span>
                    </div>
                    <input
                      placeholder="Enter phone number"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="input input-bordered w-full bg-base-100"
                    />
                  </label>

                  <label className="form-control w-full">
                    <div className="label">
                      <span className="label-text">City</span>
                    </div>
                    <input
                      placeholder="Enter city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="input input-bordered w-full bg-base-100"
                    />
                  </label>
                </div>

                <label className="form-control w-full">
                  <div className="label">
                    <span className="label-text">Address</span>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Enter complete address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="textarea textarea-bordered w-full bg-base-100"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="form-control w-full">
                    <div className="label">
                      <span className="label-text">Platform</span>
                    </div>
                    <input
                      placeholder="e.g., Website, Google, Referral"
                      value={platform}
                      onChange={(e) => setPlatform(e.target.value)}
                      className="input input-bordered w-full bg-base-100"
                    />
                  </label>

                  <label className="form-control w-full">
                    <div className="label">
                      <span className="label-text">Start Your Project</span>
                    </div>
                    <select
                      value={startYourProject}
                      onChange={(e) => setStartYourProject(e.target.value)}
                      className="select select-bordered w-full bg-base-100"
                    >
                      <option value="">Select timeline</option>
                      {START_PROJECT_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="form-control w-full">
                  <div className="label">
                    <span className="label-text">Remarks</span>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Enter remarks (optional)"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="textarea textarea-bordered w-full bg-base-100"
                  />
                </label>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={resetManualForm}
                    className="btn btn-outline sm:w-36"
                  >
                    <X className="size-4" />
                    Clear
                  </button>
                  <button
                    type="submit"
                    disabled={createLeadMutation.isPending}
                    className="btn btn-primary flex-1"
                  >
                    {createLeadMutation.isPending ? (
                      <>
                        <span className="loading loading-spinner loading-sm" />
                        Saving Lead...
                      </>
                    ) : (
                      <>
                        <Save className="size-4" />
                        Save Lead
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Recent Leads Sidebar */}
          <div className="card min-w-0 border border-base-300 bg-base-200 shadow-sm">
            <div className="card-body">
              <div className="flex items-center justify-between">
                <h2 className="card-title text-base">Recent Leads</h2>
                <Link to="/leads" className="btn btn-outline btn-xs">
                  View All
                </Link>
              </div>
              <div className="mt-3 space-y-3">
                {recentLeads.length === 0 ? (
                  <p className="py-6 text-center text-sm opacity-60">
                    No leads added yet.
                  </p>
                ) : (
                  recentLeads.map((lead) => (
                    <div
                      key={String(lead.id)}
                      className="flex items-center justify-between gap-2 rounded-box border border-base-300 bg-base-100 p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="avatar placeholder shrink-0">
                          <div className="w-8 rounded-full bg-primary/20 text-xs font-semibold text-primary">
                            <span>
                              {(lead.full_name || 'L').charAt(0).toUpperCase()}
                            </span>
                          </div>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {lead.full_name}
                          </p>
                          <p className="truncate text-xs opacity-60">
                            {lead.phone_number}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`badge badge-sm ${getStatusStyle(lead.status).badge}`}
                        >
                          {lead.status}
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs btn-square text-error"
                          onClick={async () => {
                            try {
                              await deleteMutation.mutateAsync(lead.id)
                              toast.success('Lead deleted.')
                            } catch {
                              toast.error('Failed to delete lead.')
                            }
                          }}
                          aria-label="Delete lead"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card min-w-0 border border-base-300 bg-base-200 shadow-sm lg:col-span-2">
            <div className="card-body">
              <h2 className="card-title text-base">
                Import Leads via Excel / CSV
              </h2>
              <form onSubmit={handleBulkUpload} className="mt-2 space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setImportType('custom')}
                    className={`rounded-box border p-4 text-left transition-all ${
                      importType === 'custom'
                        ? 'border-primary bg-primary/10 ring-2 ring-primary/30'
                        : 'border-base-300 bg-base-100 hover:border-primary/50'
                    }`}
                  >
                    <p className="text-sm font-semibold">Custom Import</p>
                    <p className="mt-1 text-xs opacity-70">
                      Upload using the standard Mac Lead Excel template.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setImportType('auto')}
                    className={`rounded-box border p-4 text-left transition-all ${
                      importType === 'auto'
                        ? 'border-primary bg-primary/10 ring-2 ring-primary/30'
                        : 'border-base-300 bg-base-100 hover:border-primary/50'
                    }`}
                  >
                    <p className="text-sm font-semibold">Auto Lead</p>
                    <p className="mt-1 text-xs opacity-70">
                      Automatically map columns from your lead export sheet.
                    </p>
                  </button>
                </div>

                <label className="form-control w-full">
                  <div className="label">
                    <span className="label-text">
                      Lead Source <span className="text-error">*</span>
                    </span>
                  </div>
                  <select
                    value={bulkSourceId}
                    onChange={(e) => setBulkSourceId(e.target.value)}
                    className="select select-bordered w-full bg-base-100"
                  >
                    <option value="">Select Source</option>
                    {sources.map((s) => (
                      <option key={String(s.id)} value={String(s.id)}>
                        {s.source_name ??
                          s.name ??
                          s.title ??
                          `Source ${s.id}`}
                      </option>
                    ))}
                  </select>
                </label>

                <label
                  htmlFor="excel-file-input"
                  className="flex w-full min-w-0 cursor-pointer flex-col items-center justify-center rounded-box border-2 border-dashed border-primary/40 bg-base-100 px-4 py-10 text-center transition-colors hover:border-primary sm:px-6"
                >
                  <UploadCloud className="size-10 shrink-0 text-primary" />
                  <p className="mt-3 max-w-full break-all text-sm font-semibold">
                    {selectedFile
                      ? selectedFile.name
                      : 'Click to choose Excel or CSV file'}
                  </p>
                  <p className="mt-1 text-xs opacity-60">
                    Supported formats: .xlsx, .xls, .csv
                  </p>
                  <input
                    id="excel-file-input"
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>

                <button
                  type="submit"
                  disabled={isUploading}
                  className="btn btn-primary w-full"
                >
                  {isUploading ? (
                    <>
                      <span className="loading loading-spinner loading-sm" />
                      Uploading & Importing...
                    </>
                  ) : (
                    <>
                      <FileSpreadsheet className="size-4" />
                      Upload{' '}
                      {importType === 'custom' ? 'Custom Import' : 'Auto Lead'}
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            {importType === 'custom' ? (
              <div className="card border border-base-300 bg-base-200 shadow-sm">
                <div className="card-body">
                  <h2 className="card-title text-base">
                    Download Custom Format
                  </h2>
                  <p className="text-xs opacity-70">
                    Use the official Custom Import Excel template so all columns
                    match cleanly.
                  </p>
                  <a
                    href={CUSTOM_EXCEL_FORMAT_URL}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="btn btn-primary btn-sm mt-2 w-full"
                  >
                    <Download className="size-4" />
                    Download Format (.xls)
                  </a>
                </div>
              </div>
            ) : null}

            <div className="card border border-base-300 bg-base-200 shadow-sm">
              <div className="card-body">
                <h2 className="card-title text-base">Import Guidelines</h2>
                <div className="mt-1 space-y-2.5 text-xs opacity-80">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                    <span>Select an active Lead Source before uploading.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                    <span>
                      For Custom Import, keep column names matching the
                      downloaded `.xls` template.
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                    <span>Mandatory fields: Full Name and Phone Number.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
