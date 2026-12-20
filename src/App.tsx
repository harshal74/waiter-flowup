import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';
import { RestaurantProvider } from './context/RestaurantContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';

import LoginPage        from './pages/LoginPage';
import SignupPage       from './pages/SignupPage';
import DashboardPage    from './pages/DashboardPage';
import KitchenPage      from './pages/KitchenPage';
import ReadyOrdersPage  from './pages/ReadyOrdersPage';
import WaiterCallsPage  from './pages/WaiterCallsPage';
import BillRequestsPage from './pages/BillRequestsPage';
import TablesPage       from './pages/TablesPage';
import ProfilePage      from './pages/ProfilePage';
import KDSPage          from './pages/KDSPage';
import InventoryPage    from './pages/InventoryPage';
import WastagePage      from './pages/WastagePage';
import StaffOrderPage   from './pages/StaffOrderPage';
import RoleRoute        from './components/layout/RoleRoute';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <NotificationProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/login"  element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            {/* Auth guard — redirects to /login if not authenticated */}
            <Route element={<ProtectedRoute />}>
              {/* App shell with sidebar */}
              <Route element={<RestaurantProvider><AppLayout /></RestaurantProvider>}>
                <Route path="/dashboard"     element={<DashboardPage />} />
                <Route path="/kitchen"       element={<KitchenPage />} />
                <Route path="/ready-orders"  element={<ReadyOrdersPage />} />
                <Route path="/waiter-calls"  element={<WaiterCallsPage />} />
                <Route path="/bill-requests" element={<BillRequestsPage />} />
                <Route path="/tables"        element={<TablesPage />} />
                <Route path="/tables/:tableNumber/order" element={<RoleRoute roles={['ADMIN','WAITER','ASSISTANT']}><StaffOrderPage /></RoleRoute>} />
                <Route path="/inventory"     element={<InventoryPage />} />
                <Route path="/wastage"       element={<RoleRoute roles={['ADMIN','ASSISTANT']}><WastagePage /></RoleRoute>} />
                <Route path="/kds"           element={<KDSPage />} />
                <Route path="/profile"       element={<ProfilePage />} />
                <Route path="/"              element={<Navigate to="/dashboard" replace />} />
              </Route>
            </Route>

            {/* Any unknown path → dashboard (which will redirect to login if not authed) */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>

          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3000,
              style: {
                background: '#1f2937',
                color: '#f9fafb',
                borderRadius: '12px',
                border: '1px solid #374151',
              },
              success: { iconTheme: { primary: '#10B981', secondary: '#fff' } },
              error:   { iconTheme: { primary: '#EF4444', secondary: '#fff' } },
            }}
          />
          </NotificationProvider>
        </SocketProvider>
      </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
