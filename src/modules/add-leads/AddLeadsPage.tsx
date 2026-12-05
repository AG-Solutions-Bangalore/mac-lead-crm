import { useState, type ChangeEvent, type FormEvent } from 'react'
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Save,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { CUSTOM_EXCEL_FORMAT_URL } from '@/config/base-url'
import { getStatusStyle } from '@/lib/status-config'
import { cn } from '@/lib/utils'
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
  const { data: leads = [] } = useLeadsQuery()
  const createLeadMutation = useCreateLeadMutation()
  const deleteMutation = useDeleteLeadMutation()
  const importCustomMutation = useImportCustomExcelMutation()
  const importAutoMutation = useImportAutoExcelMutation()

  // Manual Entry Form State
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

  // Bulk Upload Form State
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
      toast.error(
        'Please fill Source, Lead Date, Full Name, and Phone Number.',
      )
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
      toast.error('Bulk import failed. Please verify the file format and try again.')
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

      <Tabs
        value={activeTab}
        onValueChange={(value) =>
          setSearchParams(value === 'bulk' ? { tab: 'bulk' } : {})
        }
      >
        <TabsList>
          <TabsTrigger value="manual">Manual Entry</TabsTrigger>
          <TabsTrigger value="bulk">Bulk Upload (Excel)</TabsTrigger>
        </TabsList>

        {/* Manual Entry */}
        <TabsContent value="manual" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Lead Details</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleManualSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>
                        Source <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={sourceId}
                        onValueChange={(val) => setSourceId(val ?? '')}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select Source" />
                        </SelectTrigger>
                        <SelectContent>
                          {sources.map((s) => (
                            <SelectItem key={String(s.id)} value={String(s.id)}>
                              {s.source_name ??
                                s.name ??
                                s.title ??
                                `Source ${s.id}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="lead_date">
                        Lead Date <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="lead_date"
                        type="date"
                        value={leadDate}
                        onChange={(e) => setLeadDate(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="full_name">
                        Full Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="full_name"
                        placeholder="Enter full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="phone_number">
                        Phone Number <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="phone_number"
                        placeholder="Enter phone number"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        placeholder="Enter city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                      id="address"
                      rows={2}
                      placeholder="Enter complete address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="platform">Platform</Label>
                      <Input
                        id="platform"
                        placeholder="e.g., Website, Google, Referral"
                        value={platform}
                        onChange={(e) => setPlatform(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label>Start Your Project</Label>
                      <Select
                        value={startYourProject}
                        onValueChange={(val) =>
                          setStartYourProject(val ?? '')
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select timeline" />
                        </SelectTrigger>
                        <SelectContent>
                          {START_PROJECT_OPTIONS.map((opt) => (
                            <SelectItem key={opt} value={opt}>
                              {opt}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="remarks">Remarks</Label>
                    <Textarea
                      id="remarks"
                      rows={2}
                      placeholder="Enter remarks (optional)"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetManualForm}
                      className="gap-2 sm:w-36"
                    >
                      <X className="size-4" />
                      Clear
                    </Button>
                    <Button
                      type="submit"
                      disabled={createLeadMutation.isPending}
                      className="bg-brand-gradient flex-1 gap-2 text-white shadow-sm hover:opacity-95"
                    >
                      {createLeadMutation.isPending ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Saving Lead...
                        </>
                      ) : (
                        <>
                          <Save className="size-4" />
                          Save Lead
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Recent Leads Sidebar */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Recent Leads</CardTitle>
                <Link
                  to="/leads"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'text-xs',
                  )}
                >
                  View All
                </Link>
              </CardHeader>
              <CardContent className="space-y-3">
                {recentLeads.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No leads added yet.
                  </p>
                ) : (
                  recentLeads.map((lead) => (
                    <div
                      key={String(lead.id)}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar className="size-8 shrink-0">
                          <AvatarFallback className="bg-brand-soft text-xs font-semibold text-primary">
                            {(lead.full_name || 'L').charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {lead.full_name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {lead.phone_number}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge
                          variant="secondary"
                          className={getStatusStyle(lead.status).badge}
                        >
                          {lead.status}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-destructive hover:text-destructive"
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
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Bulk Upload (Excel) */}
        <TabsContent value="bulk" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">
                  Import Leads via Excel / CSV
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleBulkUpload} className="space-y-5">
                  {/* Import Mode Selector */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setImportType('custom')}
                      className={cn(
                        'rounded-xl border p-4 text-left transition-all',
                        importType === 'custom'
                          ? 'border-primary bg-brand-soft ring-2 ring-primary/20'
                          : 'border-border bg-card hover:bg-muted/60',
                      )}
                    >
                      <p className="text-sm font-semibold text-foreground">
                        Custom Import
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Upload using the standard Mac Lead Excel template.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setImportType('auto')}
                      className={cn(
                        'rounded-xl border p-4 text-left transition-all',
                        importType === 'auto'
                          ? 'border-primary bg-brand-soft ring-2 ring-primary/20'
                          : 'border-border bg-card hover:bg-muted/60',
                      )}
                    >
                      <p className="text-sm font-semibold text-foreground">
                        Auto Lead
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Automatically map columns from your lead export sheet.
                      </p>
                    </button>
                  </div>

                  {/* Active Source Select */}
                  <div className="space-y-1.5">
                    <Label>
                      Lead Source <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={bulkSourceId}
                      onValueChange={(val) => setBulkSourceId(val ?? '')}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select Source" />
                      </SelectTrigger>
                      <SelectContent>
                        {sources.map((s) => (
                          <SelectItem key={String(s.id)} value={String(s.id)}>
                            {s.source_name ??
                              s.name ??
                              s.title ??
                              `Source ${s.id}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* File Dropzone */}
                  <label
                    htmlFor="excel-file-input"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-brand-border bg-brand-soft/40 px-6 py-10 text-center transition-colors hover:bg-brand-soft/70"
                  >
                    <UploadCloud className="size-10 text-primary" />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                      {selectedFile
                        ? selectedFile.name
                        : 'Click to choose Excel or CSV file'}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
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

                  <Button
                    type="submit"
                    disabled={isUploading}
                    className="bg-brand-gradient h-10 w-full gap-2 text-white shadow-sm hover:opacity-95"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Uploading & Importing...
                      </>
                    ) : (
                      <>
                        <FileSpreadsheet className="size-4" />
                        Upload{' '}
                        {importType === 'custom' ? 'Custom Import' : 'Auto Lead'}
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Right Column: Format Download & Guidelines */}
            <div className="space-y-4">
              {importType === 'custom' ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Download Custom Format
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Use the official Custom Import Excel template so all
                      columns match cleanly.
                    </p>
                    <a
                      href={CUSTOM_EXCEL_FORMAT_URL}
                      target="_blank"
                      rel="noreferrer"
                      download
                      className={cn(
                        buttonVariants(),
                        'bg-brand-gradient w-full gap-2 text-white hover:opacity-95',
                      )}
                    >
                      <Download className="size-4" />
                      Download Format (.xls)
                    </a>
                  </CardContent>
                </Card>
              ) : null}

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Import Guidelines</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs text-muted-foreground">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-status-approved" />
                    <span>Select an active Lead Source before uploading.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-status-approved" />
                    <span>
                      For Custom Import, keep column names matching the
                      downloaded `.xls` template.
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-status-approved" />
                    <span>
                      Mandatory fields: Full Name and Phone Number.
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
