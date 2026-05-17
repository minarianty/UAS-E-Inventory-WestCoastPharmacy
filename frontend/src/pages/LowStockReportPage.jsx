import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getLowStockReportApi } from '../api/report';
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

function normalizeLowStockData(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.low_stock_items)) return payload.low_stock_items;
  if (Array.isArray(payload?.lowStockItems)) return payload.lowStockItems;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  if (Array.isArray(payload?.data?.low_stock_items)) {
    return payload.data.low_stock_items;
  }
  if (Array.isArray(payload?.data?.lowStockItems)) {
    return payload.data.lowStockItems;
  }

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

function getItemId(item) {
  return item?.id ?? item?.item_id ?? item?.itemId ?? null;
}

function getItemStock(item) {
  return Number(item?.stock ?? item?.current_stock ?? item?.currentStock ?? 0);
}

function getItemMinStock(item) {
  return Number(item?.min_stock ?? item?.minStock ?? item?.minimum_stock ?? 0);
}

function getCategoryName(item) {
  return (
    item?.category?.name ||
    item?.category_name ||
    item?.categoryName ||
    '-'
  );
}

export default function LowStockReportPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [user, setUser] = useState(getStoredUser());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showLogo, setShowLogo] = useState(true);

  const logoImage = '/west.png';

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
    fetchLowStock();
  }, []);

  const fetchLowStock = async () => {
    const token = getToken();

    if (!token) {
      navigate('/');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const [lowStockResponse, meResponse] = await Promise.all([
        getLowStockReportApi(token),
        api.get('/api/me', authConfig()),
      ]);

      const normalized = normalizeLowStockData(lowStockResponse?.data);

      const meRaw =
        meResponse?.data?.data ||
        meResponse?.data?.user ||
        meResponse?.data ||
        {};

      const meData = meRaw?.user || meRaw || {};

      setItems(normalized);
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
        setError('Akses ditolak. Role kamu belum diizinkan melihat report low stock.');
      } else {
        setError('Gagal mengambil data report low stock. Periksa koneksi backend.');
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

  const totalLowStock = items.length;
  const emptyStockCount = items.filter((item) => getItemStock(item) === 0).length;
  const criticalStockCount = items.filter((item) => {
    const stock = getItemStock(item);
    const minStock = getItemMinStock(item);

    return stock > 0 && stock <= minStock;
  }).length;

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

        .low-stock-page {
          width: 100%;
          min-height: 100vh;
          background: #d9dee4;
          padding: 20px;
        }

        .low-stock-main-card {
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
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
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
          font-size: 14px;
          font-weight: 900;
          line-height: 1.35;
        }

        .stat-value {
          min-width: 72px;
          min-height: 72px;
          border-radius: 999px;
          background: #d7e1ea;
          color: #2d3a49;
          font-size: 30px;
          font-weight: 900;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px;
          box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.35);
        }

        .item-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .item-card {
          width: 100%;
          background: #8f99a3;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 7px rgba(31, 45, 58, 0.20);
        }

        .item-heading {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          text-align: center;
          margin-bottom: 14px;
        }

        .item-name {
          margin: 0;
          color: #2d3a49;
          font-size: 21px;
          font-weight: 900;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }

        .item-code {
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

        .stock-status {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 30px;
          border-radius: 999px;
          padding: 6px 14px;
          font-size: 12px;
          font-weight: 900;
        }

        .stock-empty {
          background: #ead7d7;
          color: #743131;
        }

        .stock-low {
          background: #eee2c7;
          color: #634b19;
        }

        .item-info-grid {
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

        .stock-warning {
          background: #ead7d7;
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

        @media (max-width: 1100px) {
          .low-stock-main-card {
            padding: 18px 24px 30px;
          }

          .page-header {
            grid-template-columns: minmax(0, 1fr) 340px;
            gap: 22px;
          }

          .stat-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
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

          .stat-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 700px) {
          .low-stock-page {
            padding: 14px;
          }

          .low-stock-main-card {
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

          .item-info-grid {
            grid-template-columns: 1fr;
          }

          .info-box.full-box {
            grid-column: auto;
          }

          .item-name {
            font-size: 18px;
          }
        }

        @media (max-width: 420px) {
          .low-stock-page {
            padding: 10px;
          }

          .low-stock-main-card {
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

          .item-card {
            padding: 16px;
          }

          .stat-value {
            min-width: 64px;
            min-height: 64px;
            font-size: 26px;
          }
        }
      `}</style>

      <div className="low-stock-page">
        <div className="low-stock-main-card">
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
                  item.path === '/reports/low-stock' ? 'active' : ''
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <h1 className="page-title">Low Stock Report</h1>
          <p className="page-subtitle">
            Pantau item yang stoknya sudah mencapai batas minimum agar restock
            bisa dilakukan lebih cepat.
          </p>

          {loading ? (
            <div className="status-box loading-box">
              Memuat report low stock...
            </div>
          ) : error ? (
            <div className="status-box error-box">{error}</div>
          ) : (
            <div className="report-panel">
              <h2 className="panel-title">Daftar Item Low Stock</h2>
              <p className="panel-subtitle">
                Total item yang perlu diperhatikan berdasarkan stok saat ini dan
                batas minimal stok.
              </p>

              <div className="stat-grid">
                <div className="stat-card">
                  <p className="stat-label">Total Item Low Stock</p>
                  <div className="stat-value">{totalLowStock}</div>
                </div>

                <div className="stat-card">
                  <p className="stat-label">Item Dengan Stok 0</p>
                  <div className="stat-value">{emptyStockCount}</div>
                </div>

                <div className="stat-card">
                  <p className="stat-label">Perlu Restock</p>
                  <div className="stat-value">{criticalStockCount}</div>
                </div>
              </div>

              {items.length > 0 ? (
                <div className="item-list">
                  {items.map((item, index) => {
                    const stock = getItemStock(item);
                    const minStock = getItemMinStock(item);
                    const isEmpty = stock === 0;

                    return (
                      <div
                        key={getItemId(item) || item?.code || index}
                        className="item-card"
                      >
                        <div className="item-heading">
                          <h3 className="item-name">
                            {item?.name || 'Item tanpa nama'}
                          </h3>

                          <span className="item-code">
                            Code: {item?.code || '-'}
                          </span>

                          <span
                            className={`stock-status ${
                              isEmpty ? 'stock-empty' : 'stock-low'
                            }`}
                          >
                            {isEmpty ? 'STOK HABIS' : 'LOW STOCK'}
                          </span>
                        </div>

                        <div className="item-info-grid">
                          <div className="info-box">
                            <span className="info-label">Kategori</span>
                            <span className="info-value">
                              {getCategoryName(item)}
                            </span>
                          </div>

                          <div className="info-box">
                            <span className="info-label">Unit</span>
                            <span className="info-value">
                              {item?.unit || '-'}
                            </span>
                          </div>

                          <div className="info-box stock-warning">
                            <span className="info-label">Stock Saat Ini</span>
                            <span className="info-value">{stock}</span>
                          </div>

                          <div className="info-box">
                            <span className="info-label">Min Stock</span>
                            <span className="info-value">{minStock}</span>
                          </div>

                          <div className="info-box full-box">
                            <span className="info-label">Price</span>
                            <span className="info-value">
                              {formatCurrency(item?.price)}
                            </span>
                          </div>

                          <div className="info-box full-box">
                            <span className="info-label">Description</span>
                            <span className="info-value">
                              {item?.description || '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="empty-box">
                  Tidak ada item low stock saat ini.
                </p>
              )}

              <div className="warning-note">
                Report ini membantu admin dan kasir memantau item yang perlu
                diprioritaskan untuk restock berdasarkan stok saat ini dan batas
                minimal stok.
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}