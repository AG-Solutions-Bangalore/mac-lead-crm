import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function AddLeadsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'bulk' ? 'bulk' : 'manual'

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
            ? 'Add multiple leads at once using an Excel or CSV file.'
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
          <TabsTrigger value="bulk">Bulk Upload</TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Lead Details</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Manual entry form (`source_id`, `lead_date`, `full_name`,
                `email`, `phone_number`, `city`, `address`, `platform`,
                `start_your_project`, `remarks`) ready to build.
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Leads</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Recent leads quick list ready to build.
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="bulk" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">
                  Upload Excel or CSV File
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                3-step uploader & drag-and-drop dropzone ready to build.
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Download Lead Template
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Template download & guidelines card ready to build.
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
