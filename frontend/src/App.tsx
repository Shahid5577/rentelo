import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import BookingsPage from './pages/admin/BookingsPage';
import CustomersPage from './pages/admin/CustomersPage';
import AgentsPage from './pages/admin/AgentsPage';
import CategoriesPage from './pages/admin/CategoriesPage';
import CallsPage from './pages/admin/CallsPage';
import UsersPage from './pages/admin/UsersPage';
import MonitorLayout from './pages/monitor/MonitorLayout';
import MonitorDashboard from './pages/monitor/MonitorDashboard';
import MonitorCalls from './pages/monitor/MonitorCalls';
import MonitorBookings from './pages/monitor/MonitorBookings';
import CallConsolePage from './pages/CallConsolePage';

function ProtectedRoute({ children, adminOnly }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user, isAdmin } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/monitor" replace />;
  return <>{children}</>;
}

function RootRedirect() {
  const { user, isAdmin } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={isAdmin ? '/admin' : '/monitor'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<RootRedirect />} />

          {/* Admin Routes */}
          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="agents" element={<AgentsPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="calls" element={<CallsPage />} />
            <Route path="users" element={<UsersPage />} />
          </Route>

          {/* Monitor Routes */}
          <Route path="/monitor" element={<ProtectedRoute><MonitorLayout /></ProtectedRoute>}>
            <Route index element={<MonitorDashboard />} />
            <Route path="calls" element={<MonitorCalls />} />
            <Route path="bookings" element={<MonitorBookings />} />
          </Route>

          {/* Call Console */}
          <Route path="/call-console" element={<ProtectedRoute><CallConsolePage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
