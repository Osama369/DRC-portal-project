import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/authStore';
import { ToastProvider } from './components/ui/ToastProvider';

// Import pages
import LoginPage from './pages/auth/LoginPage';
import RetailerLoginPage from './pages/auth/RetailerLoginPage';
import AdminDashboard from './pages/admin/Dashboard';
import AdminRetailersPage from './pages/admin/Retailers';
import AdminCitizenApplications from './pages/admin/CitizenApplications';
import AdminTransactions from './pages/admin/Transactions.tsx';
import RetailerDashboard from './pages/retailer/Dashboard';
import RetailerRegisterPage from './pages/retailer/Register';
import RetailerCitizensPage from './pages/retailer/Citizens';
import RetailerTransactionsPage from './pages/retailer/Transactions';
import PublicRetailerRegistration from './pages/PublicRetailerRegistration';

// Import components
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function App() {
  const { isAuthenticated, user } = useAuthStore();

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Routes>
            {/* Public routes */}
            <Route 
              path="/login" 
              element={
                isAuthenticated ? (
                  <Navigate to={`/${user?.role}`} replace />
                ) : (
                  <LoginPage />
                )
              } 
            />
            <Route
              path="/login-retailer"
              element={
                isAuthenticated ? (
                  <Navigate to="/retailer" replace />
                ) : (
                  <RetailerLoginPage />
                )
              }
            />
            
            <Route 
              path="/register/retailer" 
              element={<PublicRetailerRegistration />}
            />

            {/* Protected routes */}
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute requiredRole="admin">
                  <Layout userRole="admin">
                    <Routes>
                      <Route index element={<AdminDashboard />} />
                      <Route path="dashboard" element={<AdminDashboard />} />
                      <Route path="retailers" element={<AdminRetailersPage />} />
                      <Route path="citizen-applications" element={<AdminCitizenApplications />} />
                      {/* Add more admin routes here */}
                      <Route path="transactions" element={<AdminTransactions />} />
                    </Routes>
                  </Layout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/retailer/*"
              element={
                <ProtectedRoute requiredRole="retailer">
                  <Layout userRole="retailer">
                    <Routes>
                      <Route index element={<RetailerDashboard />} />
                      <Route path="dashboard" element={<RetailerDashboard />} />
                      <Route path="register" element={<RetailerRegisterPage />} />
                      <Route path="citizens" element={<RetailerCitizensPage />} />
                      <Route path="transactions" element={<RetailerTransactionsPage />} />
                      {/* Add more retailer routes here */}
                    </Routes>
                  </Layout>
                </ProtectedRoute>
              }
            />

            {/* Citizen-facing panel removed — citizens register via retailers and are managed by admins/retailers */}

            {/* Redirect root to appropriate dashboard */}
            <Route
              path="/"
              element={
                isAuthenticated ? (
                  <Navigate to={`/${user?.role}`} replace />
                ) : (
                  // Make retailer login the default public entry point
                  <Navigate to="/login-retailer" replace />
                )
              }
            />

            {/* Catch all route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
