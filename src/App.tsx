import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ThemeProvider, useTheme } from '@/lib/theme'
import { AddLeadsPage } from '@/modules/add-leads'
import {
  AuthProvider,
  ForgotPasswordPage,
  LoginPage,
  ProtectedRoute,
} from '@/modules/auth'
import { DashboardPage } from '@/modules/dashboard'
import { AllLeadsPage } from '@/modules/leads'
import { ReportsPage } from '@/modules/reports'
import { SettingsPage } from '@/modules/settings'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function ThemedToaster() {
  const { theme } = useTheme()
  return (
    <Toaster
      richColors
      closeButton
      position="top-right"
      theme={theme}
      duration={4500}
      gap={12}
      offset={20}
      visibleToasts={4}
      toastOptions={{
        classNames: {
          toast: 'font-sans !rounded-2xl',
          title: 'font-semibold',
          description: 'text-sm',
        },
      }}
    />
  )
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Auth Routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                {/* Protected CRM Routes */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route index element={<DashboardPage />} />
                    <Route path="leads" element={<AllLeadsPage />} />
                    <Route path="add-leads" element={<AddLeadsPage />} />
                    <Route path="reports" element={<ReportsPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
            <ThemedToaster />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default App
