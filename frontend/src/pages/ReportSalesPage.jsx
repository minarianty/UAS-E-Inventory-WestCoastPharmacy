import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getSalesReportApi } from '../api/report';
import { getToken, removeToken } from '../utils/authStorage';
import api from '../api/axios';

const menuItems = [
  { label: 'Dashboard', path: '/dashboard' },
  { label: 'Categories', path: '/categories' },
  { label: 'Distributors', path: '/distributors' },
  { label: 'Items', path: '/items' },
  { label: 'Stock In', path: '/stock-in' },
  { label: 'Sales', path: '/sales' },
  { label: 'Summary', path: '/reports/summary' },
  { label: 'Low Stock', path: '/reports/low-stock' },
  { label: 'Report Stock In', path: '/reports/stock-in' },
  { label: 'Report Sales', path: '/reports/sales' },
];

function getStoredUser() {
  const possibleKeys = ['user', 'auth_user', 'apotek_user', 'logged_user'];

  for (const key of possibleKeys) {
    const localValue = localStorage.getItem(key);
    const sessionValue = sessionStorage.getItem(key);

    if (localValue) {
      try {
        return JSON.parse(localValue);
      } catch {
        // ignore invalid stored user
      }
    }

    if (sessionValue) {
      try {
        return JSON.parse(sessionValue);
      } catch {
        // ignore invalid stored user
      }
    }
  }

  return {
    name: '-',
    email: '-',
    role: '-',
  };
}

function normalizeSalesReportData(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.sales)) return payload.sales;
  if (Array.isArray(payload?.transactions)) return payload.transactions;
  if (Array.isArray(payload?.reports)) return payload.reports;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.data?.sales)) return payload.data.sales;
  if (Array.isArray(payload?.data?.transactions)) return payload.data.transactions;
  if (Array.isArray(payload?.data?.reports)) return payload.data.reports;

  return [];
}

function normalizePriceValue(value) {
  const rawNumber = Number(value || 0);

  if (rawNumber > 0 && rawNumber < 1000) {
    return rawNumber * 1000;
  }

  return rawNumber;
}

function formatCurrency(value) {
  const amount = normalizePriceValue(value);

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(amount);
}

function formatDate(value) {
  if (!value) {
    return '-';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function getSaleId(record) {
  return record?.id ?? record?.sale_id ?? record?.saleId ?? null;
}

function getCreatorName(record) {
  return (
    record?.creator?.name ||
    record?.user?.name ||
    record?.created_by?.name ||
    record?.createdBy?.name ||
    record?.cashier?.name ||
    '-'
  );
}

function getDetailList(record) {
  if (Array.isArray(record?.details)) return record.details;
  if (Array.isArray(record?.sale_details)) return record.sale_details;
  if (Array.isArray(record?.saleDetails)) return record.saleDetails;
  if (Array.isArray(record?.items)) return record.items;

  return [];
}

function getItemName(detail) {
  if (detail?.item?.name) {
    return detail?.item?.code
      ? `${detail.item.code} - ${detail.item.name}`
      : detail.item.name;
  }

  return (
    detail?.item_name ||
    detail?.itemName ||
    detail?.name ||
    'Item tanpa nama'
  );
}

function getPrice(detail) {
  return (
    detail?.price ??
    detail?.sell_price ??
    detail?.sellPrice ??
    detail?.selling_price ??
    0
  );
}

function getDetailSubtotal(detail) {
  if (detail?.subtotal !== undefined && detail?.subtotal !== null) {
    return normalizePriceValue(detail.subtotal);
  }

  return Number(detail?.qty || 0) * normalizePriceValue(getPrice(detail));
}

function getTransactionTotal(record) {
  if (record?.total !== undefined && record?.total !== null) {
    return normalizePriceValue(record.total);
  }

  const details = getDetailList(record);

  if (!Array.isArray(details)) {
    return 0;
  }

  return details.reduce((acc, detail) => acc + getDetailSubtotal(detail), 0);
}

function getTotalQty(details) {
  if (!Array.isArray(details)) {
    return 0;
  }

  return details.reduce((acc, detail) => acc + Number(detail?.qty || 0), 0);
}

export default function SalesReportPage() {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [user, setUser] = useState(getStoredUser());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showLogo, setShowLogo] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  const logoImage = '/west.png';

  const itemsPerPage = 1;
  const totalPages = Math.max(1, Math.ceil(records.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedRecords = records.slice(startIndex, endIndex);

  const shownStart = records.length === 0 ? 0 : startIndex + 1;
  const shownEnd = Math.min(endIndex, records.length);

  const authConfig = () => {
    const token = getToken();

    return {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    };
  };

  useEffect(() => {
    fetchSalesReport();
  }, []);

  useEffect(() => {
    const nextTotalPages = Math.max(1, Math.ceil(records.length / itemsPerPage));

    if (currentPage > nextTotalPages) {
      setCurrentPage(nextTotalPages);
    }
  }, [records.length, currentPage]);

  const fetchSalesReport = async () => {
    const token = getToken();

    if (!token) {
      navigate('/');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const [salesResponse, meResponse] = await Promise.all([
        getSalesReportApi(token),
        api.get('/api/me', authConfig()),
      ]);

      const normalized = normalizeSalesReportData(salesResponse?.data);
      const sorted = [...normalized].sort(
        (a, b) => new Date(b?.date || 0) - new Date(a?.date || 0)
      );

      const meRaw =
        meResponse?.data?.data ||
        meResponse?.data?.user ||
        meResponse?.data ||
        {};

      const meData = meRaw?.user || meRaw || {};

      setRecords(sorted);
      setUser({
        name: meData?.name ?? '-',
        email: meData?.email ?? '-',
        role: meData?.role ?? '-',
      });
    } catch (err) {
      if (err?.response?.status === 401) {
        removeToken();
        navigate('/');
        return;
      }

      if (err?.response?.status === 403) {
        setError('Akses ditolak. Role kamu belum diizinkan melihat report sales.');
      } else {
        setError('Gagal mengambil data report sales. Periksa koneksi backend.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const token = getToken();

    try {
      if (token) {
        await api.post(
          '/api/logout',
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
            },
          }
        );
      }
    } catch (err) {
      console.log('LOGOUT ERROR:', err);
    } finally {
      removeToken();
      navigate('/');
    }
  };

  const goToPreviousPage = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
  };

  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
  };

  const goToPage = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const totalDetails = records.reduce((acc, record) => {
    return acc + getDetailList(record).length;
  }, 0);

  const totalQty = records.reduce((acc, record) => {
    return acc + getTotalQty(getDetailList(record));
  }, 0);

  const totalNominal = records.reduce((acc, record) => {
    return acc + getTransactionTotal(record);
  }, 0);

  const completedSales = records.filter(
    (record) => String(record?.status || '').toLowerCase() === 'selesai'
  ).length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&display=swap');

        * {
          box-sizing: border-box;
          font-family: 'Poppins', Arial, sans-serif;
        }

        html,
        body,
        #root {
          width: 100%;
          min-height: 100%;
          margin: 0;
          padding: 0;
        }

        body {
          background: #d9dee4;
        }

        .sales-report-page {
          width: 100%;
          min-height: 100vh;
          background: #d9dee4;
          padding: 20px;
        }

        .sales-report-main-card {
          width: min(100%, 1230px);
          margin: 0 auto;
          background: #5f86a1;
          border-radius: 22px;
          padding: 18px 32px 32px;
          box-shadow: 0 18px 45px rgba(31, 45, 58, 0.14);
        }

        .page-header {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 370px;
          gap: 28px;
          align-items: start;
        }

        .brand-area {
          display: flex;
          align-items: center;
          min-width: 0;
          min-height: 82px;
        }

        .brand-logo {
          width: 280px;
          max-width: 100%;
          max-height: 82px;
          object-fit: contain;
          object-position: left center;
          display: block;
        }

        .brand-fallback {
          margin: 0;
          color: #ffffff;
          font-size: 26px;
          font-weight: 800;
          letter-spacing: 0.5px;
        }

        .user-card {
          width: 100%;
          background: #e7edf3;
          border-radius: 12px;
          padding: 10px 14px 12px;
          box-shadow: 0 4px 7px rgba(31, 45, 58, 0.25);
        }

        .user-title {
          margin: 0 0 8px;
          color: #2d3a49;
          font-size: 18px;
          font-weight: 800;
          text-align: center;
        }

        .user-content {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 12px;
          align-items: end;
        }

        .user-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }

        .user-row {
          display: grid;
          grid-template-columns: 56px minmax(0, 1fr);
          gap: 8px;
          align-items: start;
          color: #2d3a49;
          font-size: 12px;
          line-height: 1.35;
        }

        .user-label {
          color: #2d3a49;
          font-weight: 800;
        }

        .user-value {
          color: #2d3a49;
          font-weight: 600;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .logout-button {
          min-width: 86px;
          min-height: 30px;
          border: none;
          border-radius: 999px;
          background: #2e4053;
          color: #ffffff;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 4px 6px rgba(31, 45, 58, 0.28);
          transition: transform 0.2s ease, opacity 0.2s ease;
        }

        .logout-button:hover {
          transform: translateY(-1px);
        }

        .logout-button:active {
          transform: translateY(0);
          opacity: 0.85;
        }

        .navbar {
          margin-top: 14px;
          background: #e7edf3;
          border-radius: 13px;
          min-height: 38px;
          padding: 7px 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          flex-wrap: wrap;
          box-shadow: 0 6px 9px rgba(31, 45, 58, 0.26);
        }

        .nav-link {
          text-decoration: none;
          color: #2d3a49;
          font-size: 13px;
          font-weight: 800;
          padding: 5px 8px;
          border-radius: 7px;
          transition: background 0.2s ease, color 0.2s ease;
          white-space: nowrap;
          text-align: center;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .nav-link:hover {
          background: rgba(95, 134, 161, 0.18);
        }

        .nav-link.active {
          background: #a9c2d4;
          color: #405b6f;
          box-shadow: inset 0 1px 2px rgba(31, 45, 58, 0.16);
        }

        .page-title {
          margin: 24px 0 6px;
          color: #ffffff;
          font-size: 32px;
          font-weight: 800;
          line-height: 1.15;
          letter-spacing: 0.2px;
          text-align: center;
        }

        .page-subtitle {
          margin: 0 0 20px;
          color: rgba(255, 255, 255, 0.9);
          font-size: 13px;
          font-weight: 600;
          line-height: 1.6;
          text-align: center;
        }

        .status-box {
          width: 100%;
          padding: 10px 14px;
          border-radius: 12px;
          margin: 0 0 16px;
          font-size: 13px;
          font-weight: 700;
          color: #ffffff;
        }

        .error-box {
          background: rgba(180, 38, 38, 0.28);
          border: 1px solid rgba(255, 255, 255, 0.22);
        }

        .loading-box {
          background: rgba(255, 255, 255, 0.16);
          border: 1px solid rgba(255, 255, 255, 0.22);
          text-align: center;
        }

        .report-panel {
          background: #e7edf3;
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 5px 7px rgba(31, 45, 58, 0.25);
        }

        .panel-title {
          margin: 0 0 6px;
          color: #2d3a49;
          font-size: 23px;
          font-weight: 900;
          text-align: center;
        }

        .panel-subtitle {
          margin: 0 0 22px;
          color: #526273;
          font-size: 13px;
          font-weight: 600;
          line-height: 1.5;
          text-align: center;
        }

        .stat-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 22px;
        }

        .stat-card {
          min-height: 130px;
          background: #8f99a3;
          border-radius: 16px;
          padding: 18px;
          box-shadow: 0 4px 7px rgba(31, 45, 58, 0.20);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          text-align: center;
        }

        .stat-label {
          margin: 0;
          color: #2d3a49;
          font-size: 13px;
          font-weight: 900;
          line-height: 1.35;
        }

        .stat-value {
          min-width: 72px;
          min-height: 72px;
          border-radius: 999px;
          background: #d7e1ea;
          color: #2d3a49;
          font-size: 25px;
          font-weight: 900;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px;
          box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.35);
          overflow-wrap: anywhere;
          text-align: center;
        }

        .history-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .history-card {
          width: 100%;
          background: #8f99a3;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 7px rgba(31, 45, 58, 0.20);
        }

        .history-display {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .history-heading {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          text-align: center;
        }

        .history-title {
          margin: 0;
          color: #2d3a49;
          font-size: 21px;
          font-weight: 900;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }

        .history-date {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 30px;
          border-radius: 999px;
          background: #d7e1ea;
          color: #243445;
          padding: 6px 14px;
          font-size: 12px;
          font-weight: 900;
          overflow-wrap: anywhere;
        }

        .info-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .info-box {
          min-height: 64px;
          background: #d7e1ea;
          border-radius: 14px;
          padding: 12px 16px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 4px;
          color: #2d3a49;
          box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.35);
          min-width: 0;
          text-align: center;
        }

        .info-box.full-box {
          grid-column: 1 / -1;
        }

        .info-label {
          font-size: 12px;
          font-weight: 900;
          line-height: 1.2;
          color: #344457;
          text-align: center;
        }

        .info-value {
          font-size: 14px;
          font-weight: 800;
          line-height: 1.35;
          overflow-wrap: anywhere;
          word-break: break-word;
          color: #243445;
          text-align: center;
        }

        .status-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          padding: 6px 12px;
          font-size: 12px;
          font-weight: 900;
          text-transform: capitalize;
        }

        .status-selesai {
          background: #d9e8df;
          color: #244634;
        }

        .status-pending {
          background: #eee2c7;
          color: #634b19;
        }

        .detail-history-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .detail-history-card {
          background: #d7e1ea;
          border-radius: 14px;
          padding: 14px;
        }

        .detail-history-title {
          margin: 0 0 10px;
          color: #243445;
          font-size: 14px;
          font-weight: 900;
          text-align: center;
          overflow-wrap: anywhere;
        }

        .pagination-wrapper {
          margin-top: 18px;
          padding-top: 16px;
          border-top: 2px solid rgba(95, 134, 161, 0.18);
          display: flex;
          flex-direction: column;
          gap: 12px;
          align-items: center;
        }

        .pagination-info {
          margin: 0;
          color: #2d3a49;
          font-size: 12px;
          font-weight: 800;
          text-align: center;
        }

        .pagination-controls {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .pagination-button,
        .page-number-button {
          border: none;
          border-radius: 999px;
          color: #ffffff;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: transform 0.2s ease, opacity 0.2s ease, background 0.2s ease;
          box-shadow: 0 4px 6px rgba(31, 45, 58, 0.22);
        }

        .pagination-button {
          min-width: 86px;
          min-height: 32px;
          padding: 7px 12px;
          background: #2e4053;
        }

        .page-number-button {
          min-width: 32px;
          min-height: 32px;
          padding: 7px 10px;
          background: #6f7b87;
        }

        .page-number-button.active {
          background: #a9c2d4;
          color: #2d3a49;
        }

        .pagination-button:hover,
        .page-number-button:hover {
          transform: translateY(-1px);
        }

        .pagination-button:disabled,
        .page-number-button:disabled {
          cursor: not-allowed;
          opacity: 0.65;
          transform: none;
        }

        .empty-box {
          margin: 0;
          color: #2d3a49;
          font-size: 13px;
          font-weight: 700;
          line-height: 1.7;
          text-align: center;
          background: rgba(143, 153, 163, 0.25);
          border-radius: 12px;
          padding: 18px;
        }

        .warning-note {
          margin: 22px 0 0;
          background: rgba(143, 153, 163, 0.25);
          color: #2d3a49;
          border-radius: 14px;
          padding: 16px 18px;
          font-size: 13px;
          font-weight: 700;
          line-height: 1.7;
          text-align: center;
        }

        @media (max-width: 1100px) {
          .sales-report-main-card {
            padding: 18px 24px 30px;
          }

          .page-header {
            grid-template-columns: minmax(0, 1fr) 340px;
            gap: 22px;
          }

          .stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 940px) {
          .page-header {
            grid-template-columns: 1fr;
          }

          .brand-area {
            justify-content: center;
            min-height: auto;
          }

          .brand-logo {
            object-position: center;
          }

          .user-card {
            max-width: 520px;
            margin: 0 auto;
          }
        }

        @media (max-width: 700px) {
          .sales-report-page {
            padding: 14px;
          }

          .sales-report-main-card {
            border-radius: 18px;
            padding: 18px;
          }

          .brand-logo {
            width: 250px;
            max-height: 90px;
          }

          .user-content {
            grid-template-columns: 1fr;
          }

          .logout-button {
            width: 100%;
          }

          .navbar {
            gap: 7px;
            padding: 8px;
          }

          .nav-link {
            font-size: 12px;
            padding: 5px 7px;
          }

          .page-title {
            font-size: 27px;
            margin-top: 22px;
          }

          .report-panel {
            padding: 18px;
          }

          .stat-grid,
          .info-grid {
            grid-template-columns: 1fr;
          }

          .info-box.full-box {
            grid-column: auto;
          }

          .history-title {
            font-size: 18px;
          }

          .pagination-controls {
            width: 100%;
          }

          .pagination-button {
            flex: 1;
          }
        }

        @media (max-width: 420px) {
          .sales-report-page {
            padding: 10px;
          }

          .sales-report-main-card {
            padding: 16px 14px 22px;
          }

          .brand-logo {
            width: 220px;
          }

          .page-title {
            font-size: 24px;
          }

          .user-row {
            grid-template-columns: 1fr;
            gap: 1px;
          }

          .history-card {
            padding: 16px;
          }

          .info-box {
            min-height: 58px;
            padding: 10px 12px;
          }

          .stat-value {
            min-width: 64px;
            min-height: 64px;
            font-size: 22px;
          }
        }
      `}</style>

      <div className="sales-report-page">
        <div className="sales-report-main-card">
          <div className="page-header">
            <div className="brand-area">
              {showLogo ? (
                <img
                  src={logoImage}
                  alt="West Coast Pharmacy Logo"
                  className="brand-logo"
                  onError={() => setShowLogo(false)}
                />
              ) : (
                <h1 className="brand-fallback">MR APOTEK</h1>
              )}
            </div>

            <div className="user-card">
              <h2 className="user-title">User Information</h2>

              <div className="user-content">
                <div className="user-info">
                  <div className="user-row">
                    <span className="user-label">Name</span>
                    <span className="user-value">{user?.name || '-'}</span>
                  </div>

                  <div className="user-row">
                    <span className="user-label">Email</span>
                    <span className="user-value">{user?.email || '-'}</span>
                  </div>

                  <div className="user-row">
                    <span className="user-label">Role</span>
                    <span className="user-value">{user?.role || '-'}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="logout-button"
                  onClick={handleLogout}
                >
                  LOGOUT
                </button>
              </div>
            </div>
          </div>

          <nav className="navbar">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${
                  item.path === '/reports/sales' ? 'active' : ''
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <h1 className="page-title">Report Sales</h1>
          <p className="page-subtitle">
            Laporan riwayat penjualan, invoice, item terjual, status transaksi,
            subtotal, dan total nominal penjualan.
          </p>

          {loading ? (
            <div className="status-box loading-box">
              Memuat report sales...
            </div>
          ) : error ? (
            <div className="status-box error-box">{error}</div>
          ) : (
            <div className="report-panel">
              <h2 className="panel-title">Riwayat Penjualan</h2>
              <p className="panel-subtitle">
                Total transaksi sales: {records.length}
              </p>

              <div className="stat-grid">
                <div className="stat-card">
                  <p className="stat-label">Total Transaksi</p>
                  <div className="stat-value">{records.length}</div>
                </div>

                <div className="stat-card">
                  <p className="stat-label">Transaksi Selesai</p>
                  <div className="stat-value">{completedSales}</div>
                </div>

                <div className="stat-card">
                  <p className="stat-label">Total Qty Terjual</p>
                  <div className="stat-value">{totalQty}</div>
                </div>

                <div className="stat-card">
                  <p className="stat-label">Total Penjualan</p>
                  <div className="stat-value">{formatCurrency(totalNominal)}</div>
                </div>
              </div>

              {records.length > 0 ? (
                <>
                  <div className="history-list">
                    {paginatedRecords.map((record, index) => {
                      const details = getDetailList(record);

                      return (
                        <div
                          key={getSaleId(record) || record?.invoice_number || index}
                          className="history-card"
                        >
                          <div className="history-display">
                            <div className="history-heading">
                              <h3 className="history-title">
                                {record?.invoice_number || `Sales #${startIndex + index + 1}`}
                              </h3>

                              <span className="history-date">
                                {formatDate(record?.date)}
                              </span>
                            </div>

                            <div className="info-grid">
                              <div className="info-box">
                                <span className="info-label">Invoice</span>
                                <span className="info-value">
                                  {record?.invoice_number || '-'}
                                </span>
                              </div>

                              <div className="info-box">
                                <span className="info-label">Dibuat Oleh</span>
                                <span className="info-value">
                                  {getCreatorName(record)}
                                </span>
                              </div>

                              <div className="info-box">
                                <span className="info-label">Status</span>
                                <span className="info-value">
                                  <span
                                    className={`status-badge ${
                                      String(record?.status || '').toLowerCase() === 'pending'
                                        ? 'status-pending'
                                        : 'status-selesai'
                                    }`}
                                  >
                                    {record?.status || '-'}
                                  </span>
                                </span>
                              </div>

                              <div className="info-box">
                                <span className="info-label">Total</span>
                                <span className="info-value">
                                  {formatCurrency(getTransactionTotal(record))}
                                </span>
                              </div>

                              <div className="info-box full-box">
                                <span className="info-label">Catatan</span>
                                <span className="info-value">
                                  {record?.note || '-'}
                                </span>
                              </div>
                            </div>

                            {details.length > 0 ? (
                              <div className="detail-history-list">
                                {details.map((detail, detailIndex) => (
                                  <div
                                    key={detail?.id || detailIndex}
                                    className="detail-history-card"
                                  >
                                    <h4 className="detail-history-title">
                                      {getItemName(detail)}
                                    </h4>

                                    <div className="info-grid">
                                      <div className="info-box">
                                        <span className="info-label">Qty</span>
                                        <span className="info-value">
                                          {detail?.qty ?? 0}
                                        </span>
                                      </div>

                                      <div className="info-box">
                                        <span className="info-label">Harga</span>
                                        <span className="info-value">
                                          {formatCurrency(getPrice(detail))}
                                        </span>
                                      </div>

                                      <div className="info-box">
                                        <span className="info-label">Subtotal</span>
                                        <span className="info-value">
                                          {formatCurrency(getDetailSubtotal(detail))}
                                        </span>
                                      </div>

                                      <div className="info-box">
                                        <span className="info-label">
                                          Stok Saat Ini
                                        </span>
                                        <span className="info-value">
                                          {detail?.item?.stock ?? '-'}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="empty-box">
                                Tidak ada detail sales.
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pagination-wrapper">
                    <p className="pagination-info">
                      Menampilkan {shownStart}-{shownEnd} dari {records.length} transaksi
                    </p>

                    <div className="pagination-controls">
                      <button
                        type="button"
                        className="pagination-button"
                        onClick={goToPreviousPage}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </button>

                      {Array.from({ length: totalPages }, (_, index) => {
                        const pageNumber = index + 1;

                        return (
                          <button
                            key={pageNumber}
                            type="button"
                            className={`page-number-button ${
                              currentPage === pageNumber ? 'active' : ''
                            }`}
                            onClick={() => goToPage(pageNumber)}
                          >
                            {pageNumber}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        className="pagination-button"
                        onClick={goToNextPage}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <p className="empty-box">
                  Belum ada data report sales.
                </p>
              )}

              <div className="warning-note">
                Report ini membantu admin dan kasir memantau histori penjualan,
                total transaksi, qty item terjual, status sales, dan total
                nominal penjualan.
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}