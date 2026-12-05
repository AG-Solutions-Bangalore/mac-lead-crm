import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AddLeadsPage } from '@/modules/add-leads'
import { DashboardPage } from '@/modules/dashboard'
import { AllLeadsPage } from '@/modules/leads'
import { ReportsPage } from '@/modules/reports'
import { SettingsPage } from '@/modules/settings'

export function App() {
  return (
    <TooltipProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="leads" element={<AllLeadsPage />} />
            <Route path="add-leads" element={<AddLeadsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </TooltipProvider>
  )
}

export default App
