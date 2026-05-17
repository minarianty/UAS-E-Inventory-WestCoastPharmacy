import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getSummaryReportApi } from '../api/report';
import {
  clearAuthStorage,
  getRole,
  getToken,
  getUser,
  saveUser,
} from '../utils/authStorage';
import api from '../api/axios';

const menuItems = [
  { label: 'Dashboard', path: '/dashboard', roles: ['admin', 'kasir'] },
  { label: 'Categories', path: '/categories', roles: ['admin'] },
  { label: 'Distributors', path: '/distributors', roles: ['admin'] },
  { label: 'Items', path: '/items', roles: ['admin'] },
  { label: 'Stock In', path: '/stock-in', roles: ['admin'] },
  { label: 'Sales', path: '/sales', roles: ['admin', 'kasir'] },
  { label: 'Summary', path: '/reports/summary', roles: ['admin', 'kasir'] },
  { label: 'Low Stock', path: '/reports/low-stock', roles: ['admin'] },
  { label: 'Report Stock In', path: '/reports/stock-in', roles: ['admin'] },
  { label: 'Report Sales', path: '/reports/sales', roles: ['admin'] },
];

function getStoredUser() {
  const user = getUser();

  if (user) {
    return user;
  }

  return {
    name: '-',
    email: '-',
    role: '-',
  };
}

function toSafeCount(value) {
  if (Array.isArray(value)) {
    return value.length;
  }

  if (value === null || value === undefined || value === '') {
    return 0;
  }

  const parsed = Number(value);

  if (Number.isNaN(parsed)) {
    return 0;
  }

  return parsed;
}

function normalizeSummaryData(payload) {
  const source =
    payload?.data?.summary ||
    payload?.summary ||
    payload?.data?.data ||
    payload?.data ||
    payload ||
    {};

  return {
    total_items: toSafeCount(
      source?.total_items ??
        source?.totalItems ??
        source?.items_total ??
        source?.item_total
    ),
    total_stock_in_transactions: toSafeCount(
      source?.total_stock_in_transactions ??
        source?.totalStockInTransactions ??
        source?.stock_in_transactions ??
        source?.stock_in_total_transactions ??
        source?.total_stock_in
    ),
    total_sales_transactions: toSafeCount(
      source?.total_sales_transactions ??
        source?.totalSalesTransactions ??
        source?.sales_transactions ??
        source?.sales_total_transactions ??
        source?.total_sales
    ),
    low_stock_items: toSafeCount(
      source?.low_stock_items ??
        source?.lowStockItems ??
        source?.total_low_stock_items ??
        source?.low_stock_total
    ),
  };
}

function formatNumber(value) {
  return new Intl.NumberFormat('id-ID').format(Number(value || 0));
}

export default function ReportSummaryPage() {
  const navigate = useNavigate();

  const [data, setData] = useState({
    total_items: 0,
    total_stock_in_transactions: 0,
    total_sales_transactions: 0,
    low_stock_items: 0,
  });

  const [user, setUser] = useState(getStoredUser());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showLogo, setShowLogo] = useState(true);

  const logoImage = '/west.png';

  const roleText = String(user?.role || getRole() || '').toLowerCase();

  const visibleMenuItems = menuItems.filter((item) =>
    item.roles.includes(roleText)
  );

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
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    const token = getToken();

    if (!token) {
      navigate('/');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const [summaryResponse, meResponse] = await Promise.all([
        getSummaryReportApi(token),
        api.get('/api/me', authConfig()),
      ]);

      const normalized = normalizeSummaryData(summaryResponse?.data);

      const meRaw =
        meResponse?.data?.data ||
        meResponse?.data?.user ||
        meResponse?.data ||
        {};

      const meData = meRaw?.user || meRaw || {};

      const nextUser = {
        name: meData?.name ?? '-',
        email: meData?.email ?? '-',
        role: meData?.role ?? getRole() ?? '-',
      };

      setData(normalized);
      setUser(nextUser);
      saveUser(nextUser);
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAuthStorage();
        navigate('/');
        return;
      }

      if (err?.response?.status === 403) {
        setError('Akses ditolak. Role kamu belum diizinkan melihat report summary.');
      } else {
        setError('Gagal mengambil data report summary. Periksa koneksi backend.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const token = getToken();

    try {
      if (token) {
        await api.post('/api/logout', {}, authConfig());
      }
    } catch (err) {
      console.log('LOGOUT ERROR:', err);
    } finally {
      clearAuthStorage();
      navigate('/');
    }
  };

  const summaryCards = [
    {
      label: 'Total',
      labelTwo: 'Item',
      value: data.total_items,
      note: 'Jumlah semua item obat yang terdaftar.',
    },
    {
      label: 'Transaksi',
      labelTwo: 'Barang Masuk',
      value: data.total_stock_in_transactions,
      note: 'Total transaksi stock in yang sudah dicatat.',
    },
    {
      label: 'Transaksi',
      labelTwo: 'Barang Keluar',
      value: data.total_sales_transactions,
      note: 'Total transaksi sales atau barang keluar.',
    },
    {
      label: 'Low Stock',
      labelTwo: 'Items',
      value: data.low_stock_items,
      note: 'Jumlah item yang stoknya sudah menipis.',
    },
  ];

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

        .summary-page {
          width: 100%;
          min-height: 100vh;
          background: #d9dee4;
          padding: 20px;
        }

        .summary-main-card {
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

        .summary-panel {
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

        .summary-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
        }

        .summary-card {
          min-height: 170px;
          background: #8f99a3;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 7px rgba(31, 45, 58, 0.20);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 10px;
        }

        .summary-label {
          margin: 0;
          color: #2d3a49;
          font-size: 16px;
          font-weight: 900;
          line-height: 1.35;
        }

        .summary-value {
          min-width: 84px;
          min-height: 84px;
          border-radius: 999px;
          background: #d7e1ea;
          color: #2d3a49;
          font-size: 34px;
          font-weight: 900;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px;
          box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.35);
        }

        .summary-note {
          margin: 0;
          color: #2d3a49;
          font-size: 11px;
          font-weight: 700;
          line-height: 1.5;
          max-width: 190px;
        }

        .summary-description {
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
          .summary-main-card {
            padding: 18px 24px 30px;
          }

          .page-header {
            grid-template-columns: minmax(0, 1fr) 340px;
            gap: 22px;
          }

          .summary-grid {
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
          .summary-page {
            padding: 14px;
          }

          .summary-main-card {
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

          .summary-panel {
            padding: 18px;
          }

          .summary-grid {
            grid-template-columns: 1fr;
          }

          .summary-card {
            min-height: 150px;
          }
        }

        @media (max-width: 420px) {
          .summary-page {
            padding: 10px;
          }

          .summary-main-card {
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

          .summary-value {
            min-width: 76px;
            min-height: 76px;
            font-size: 30px;
          }
        }
      `}</style>

      <div className="summary-page">
        <div className="summary-main-card">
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
            {visibleMenuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${
                  item.path === '/reports/summary' ? 'active' : ''
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <h1 className="page-title">Report Summary</h1>
          <p className="page-subtitle">
            Ringkasan utama sistem inventory apotek untuk memantau item,
            transaksi barang masuk, transaksi sales, dan low stock.
          </p>

          {loading ? (
            <div className="status-box loading-box">
              Memuat report summary...
            </div>
          ) : error ? (
            <div className="status-box error-box">{error}</div>
          ) : (
            <div className="summary-panel">
              <h2 className="panel-title">Ringkasan Sistem</h2>
              <p className="panel-subtitle">
                Data berikut diambil dari laporan backend dan ditampilkan dalam
                bentuk ringkas.
              </p>

              <div className="summary-grid">
                {summaryCards.map((card) => (
                  <div
                    key={`${card.label}-${card.labelTwo}`}
                    className="summary-card"
                  >
                    <p className="summary-label">
                      {card.label}
                      <br />
                      {card.labelTwo}
                    </p>

                    <div className="summary-value">
                      {formatNumber(card.value)}
                    </div>

                    <p className="summary-note">{card.note}</p>
                  </div>
                ))}
              </div>

              <div className="summary-description">
                Halaman ini membantu admin atau kasir melihat kondisi inventori
                secara cepat sebelum membuka report detail lainnya.
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}