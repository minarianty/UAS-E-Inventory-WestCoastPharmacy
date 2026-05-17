import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CategoriesPage from './pages/CategoriesPage';
import DistributorsPage from './pages/DistributorsPage';
import ItemsPage from './pages/ItemsPage';
import StockInPage from './pages/StockInPage';
import SalesPage from './pages/SalesPage';
import SummaryPage from './pages/SummaryPage';
import LowStockReportPage from './pages/LowStockReportPage';
import ReportStockInPage from './pages/ReportStockInPage';
import ReportSalesPage from './pages/ReportSalesPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />

        {/* Dashboard boleh admin dan kasir */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin', 'kasir']}>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Categories hanya admin */}
        <Route
          path="/categories"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <CategoriesPage />
            </ProtectedRoute>
          }
        />

        {/* Distributors hanya admin */}
        <Route
          path="/distributors"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DistributorsPage />
            </ProtectedRoute>
          }
        />

        {/* Items hanya admin */}
        <Route
          path="/items"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ItemsPage />
            </ProtectedRoute>
          }
        />

        {/* Stock In hanya admin */}
        <Route
          path="/stock-in"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <StockInPage />
            </ProtectedRoute>
          }
        />

        {/* Sales boleh admin dan kasir */}
        <Route
          path="/sales"
          element={
            <ProtectedRoute allowedRoles={['admin', 'kasir']}>
              <SalesPage />
            </ProtectedRoute>
          }
        />

        {/* Summary boleh admin dan kasir */}
        <Route
          path="/reports/summary"
          element={
            <ProtectedRoute allowedRoles={['admin', 'kasir']}>
              <SummaryPage />
            </ProtectedRoute>
          }
        />

        {/* Low Stock hanya admin */}
        <Route
          path="/reports/low-stock"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <LowStockReportPage />
            </ProtectedRoute>
          }
        />

        {/* Report Stock In hanya admin */}
        <Route
          path="/reports/stock-in"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ReportStockInPage />
            </ProtectedRoute>
          }
        />

        {/* Report Sales hanya admin */}
        <Route
          path="/reports/sales"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <ReportSalesPage />
            </ProtectedRoute>
          }
        />

        {/* Kalau route tidak ditemukan, arahkan ke dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;