import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import { clearAuthStorage, getRole, getToken, saveUser } from '../utils/authStorage';

const menuItems = [
  { label: 'Report Sales', path: '/reports/sales', roles: ['admin'] },
  { label: 'Dashboard', path: '/dashboard', roles: ['admin', 'kasir'] },
  { label: 'Distributors', path: '/distributors', roles: ['admin'] },
  { label: 'Items', path: '/items', roles: ['admin'] },
  { label: 'Stock In', path: '/stock-in', roles: ['admin'] },
  { label: 'Categories', path: '/categories', roles: ['admin'] },
  { label: 'Sales', path: '/sales', roles: ['admin', 'kasir'] },
  { label: 'Summary', path: '/reports/summary', roles: ['admin', 'kasir'] },
  { label: 'Low Stock', path: '/reports/low-stock', roles: ['admin'] },
  { label: 'Report Stock In', path: '/reports/stock-in', roles: ['admin'] },
  
];

export default function DashboardPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState({
    name: '',
    email: '',
    role: '',
  });

  const [dashboard, setDashboard] = useState({
    total_categories: 0,
    total_distributors: 0,
    total_items: 0,
    total_stock: 0,
    total_stock_in_transactions: 0,
    total_sales_transactions: 0,
    low_stock_items: [],
  });

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [distributors, setDistributors] = useState([]);
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showLogo, setShowLogo] = useState(true);

  const logoImage = '/west.png';

  const currentRole = user.role || getRole() || '';
  const isAdmin = currentRole === 'admin';

  const visibleMenuItems = menuItems.filter((item) =>
    item.roles.includes(currentRole)
  );

  const lowStockItems = Array.isArray(dashboard.low_stock_items)
    ? dashboard.low_stock_items
    : [];

  const keyword = search.trim().toLowerCase();

  const filteredCategories = categories.filter((item) => {
    if (!keyword) return false;

    return (
      String(item?.id ?? '').toLowerCase().includes(keyword) ||
      String(item?.code ?? '').toLowerCase().includes(keyword) ||
      String(item?.name ?? '').toLowerCase().includes(keyword)
    );
  });

  const filteredItems = items.filter((item) => {
    if (!keyword) return false;

    return (
      String(item?.id ?? '').toLowerCase().includes(keyword) ||
      String(item?.code ?? '').toLowerCase().includes(keyword) ||
      String(item?.name ?? '').toLowerCase().includes(keyword) ||
      String(item?.category?.name ?? '').toLowerCase().includes(keyword) ||
      String(item?.distributor?.name ?? '').toLowerCase().includes(keyword)
    );
  });

  const filteredDistributors = distributors.filter((item) => {
    if (!keyword) return false;

    return (
      String(item?.id ?? '').toLowerCase().includes(keyword) ||
      String(item?.name ?? '').toLowerCase().includes(keyword) ||
      String(item?.phone ?? '').toLowerCase().includes(keyword) ||
      String(item?.address ?? '').toLowerCase().includes(keyword)
    );
  });

  const totalSearchResults = isAdmin
    ? filteredCategories.length + filteredItems.length + filteredDistributors.length
    : filteredItems.length;

  const statCards = [
    {
      label: 'Total',
      labelTwo: 'Kategori',
      value: dashboard.total_categories ?? 0,
    },
    {
      label: 'Total',
      labelTwo: 'Distributor',
      value: dashboard.total_distributors ?? 0,
    },
    {
      label: 'Total',
      labelTwo: 'Item',
      value: dashboard.total_items ?? 0,
    },
    {
      label: 'Total',
      labelTwo: 'Stok',
      value: dashboard.total_stock ?? 0,
    },
    {
      label: 'Barang',
      labelTwo: 'Masuk',
      value: dashboard.total_stock_in_transactions ?? 0,
    },
    {
      label: 'Barang',
      labelTwo: 'Keluar',
      value: dashboard.total_sales_transactions ?? 0,
    },
  ];

  const authConfig = () => {
    const token = getToken();

    return {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    };
  };

  const normalizeArrayResponse = (response) => {
    const raw = response?.data?.data || response?.data;

    if (Array.isArray(raw)) {
      return raw;
    }

    if (Array.isArray(raw?.data)) {
      return raw.data;
    }

    return [];
  };

  const fetchDashboard = async () => {
    const token = getToken();

    if (!token) {
      navigate('/');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const config = authConfig();

      const [dashboardResponse, meResponse] = await Promise.all([
        axios.get('/api/dashboard', config),
        axios.get('/api/me', config),
      ]);

      const dashboardData =
        dashboardResponse?.data?.data || dashboardResponse?.data || {};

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

      setDashboard({
        total_categories: dashboardData?.total_categories ?? 0,
        total_distributors: dashboardData?.total_distributors ?? 0,
        total_items: dashboardData?.total_items ?? 0,
        total_stock: dashboardData?.total_stock ?? 0,
        total_stock_in_transactions:
          dashboardData?.total_stock_in_transactions ?? 0,
        total_sales_transactions: dashboardData?.total_sales_transactions ?? 0,
        low_stock_items: Array.isArray(dashboardData?.low_stock_items)
          ? dashboardData.low_stock_items
          : [],
      });

      setUser(nextUser);
      saveUser(nextUser);

      if (nextUser.role === 'admin') {
        const [categoriesResponse, itemsResponse, distributorsResponse] =
          await Promise.all([
            axios.get('/api/categories', config),
            axios.get('/api/items', config),
            axios.get('/api/distributors', config),
          ]);

        setCategories(normalizeArrayResponse(categoriesResponse));
        setItems(normalizeArrayResponse(itemsResponse));
        setDistributors(normalizeArrayResponse(distributorsResponse));
      } else {
        setCategories([]);
        setDistributors([]);

        try {
          const itemsResponse = await axios.get('/api/items', config);
          setItems(normalizeArrayResponse(itemsResponse));
        } catch (itemError) {
          console.log('ITEM SEARCH ERROR:', itemError);
          setItems([]);
        }
      }
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAuthStorage();
        navigate('/');
        return;
      }

      if (err?.response?.status === 403) {
        setError('Akses ditolak. Role user tidak memiliki izin untuk membuka data ini.');
        return;
      }

      const message =
        err?.response?.data?.message ||
        'Gagal memuat dashboard. Periksa koneksi backend.';

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleLogout = async () => {
    const token = getToken();

    try {
      if (token) {
        await axios.post('/api/logout', {}, authConfig());
      }
    } catch (err) {
      console.log('LOGOUT ERROR:', err);
    } finally {
      clearAuthStorage();
      navigate('/');
    }
  };

  const formattedRole =
    user.role && user.role !== '-'
      ? String(user.role).charAt(0).toUpperCase() + String(user.role).slice(1)
      : 'User';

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

        .dashboard-page {
          width: 100%;
          min-height: 100vh;
          background: #d9dee4;
          padding: 20px;
        }

        .dashboard-card {
          width: min(100%, 1230px);
          margin: 0 auto;
          background: #5f86a1;
          border-radius: 22px;
          padding: 18px 32px 32px;
          box-shadow: 0 18px 45px rgba(31, 45, 58, 0.14);
        }

        .dashboard-header {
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

        .welcome-title {
          margin: 24px 0 6px;
          color: #ffffff;
          font-size: 32px;
          font-weight: 800;
          line-height: 1.15;
          letter-spacing: 0.2px;
          text-align: center;
        }

        .welcome-subtitle {
          margin: 0 0 20px;
          color: rgba(255, 255, 255, 0.9);
          font-size: 13px;
          font-weight: 600;
          text-align: center;
        }

        .search-box {
          width: min(100%, 680px);
          margin: 0 auto 22px;
        }

        .search-input {
          width: 100%;
          border: none;
          outline: none;
          border-radius: 14px;
          padding: 13px 16px;
          background: #e7edf3;
          color: #2d3a49;
          font-size: 14px;
          font-weight: 700;
          box-shadow: 0 5px 8px rgba(31, 45, 58, 0.22);
        }

        .search-input::placeholder {
          color: #6d7b89;
          font-weight: 600;
        }

        .search-results {
          width: min(100%, 960px);
          margin: 0 auto 24px;
          background: #e7edf3;
          border-radius: 14px;
          padding: 18px;
          box-shadow: 0 5px 8px rgba(31, 45, 58, 0.22);
        }

        .search-title {
          margin: 0 0 14px;
          color: #2d3a49;
          font-size: 18px;
          font-weight: 900;
          text-align: center;
        }

        .search-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }

        .search-grid.kasir-search-grid {
          grid-template-columns: minmax(0, 1fr);
          width: min(100%, 360px);
          margin: 0 auto;
        }

        .search-section {
          background: rgba(95, 134, 161, 0.18);
          border-radius: 12px;
          padding: 13px;
          min-height: 120px;
        }

        .search-section-title {
          margin: 0 0 10px;
          color: #2d3a49;
          font-size: 14px;
          font-weight: 900;
          text-align: center;
        }

        .search-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .search-item {
          display: block;
          text-decoration: none;
          background: #ffffff;
          border-radius: 10px;
          padding: 10px;
          color: #2d3a49;
          box-shadow: 0 3px 6px rgba(31, 45, 58, 0.14);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .search-item:hover {
          transform: translateY(-1px);
          box-shadow: 0 5px 9px rgba(31, 45, 58, 0.18);
        }

        .search-item-name {
          margin: 0 0 4px;
          font-size: 12px;
          font-weight: 900;
          overflow-wrap: anywhere;
        }

        .search-item-meta {
          margin: 0;
          font-size: 11px;
          font-weight: 700;
          color: #607080;
          line-height: 1.45;
          overflow-wrap: anywhere;
        }

        .empty-search {
          margin: 0;
          color: #607080;
          font-size: 12px;
          font-weight: 700;
          text-align: center;
          line-height: 1.6;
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

        .dashboard-content {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 430px;
          gap: 32px;
          align-items: start;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .stat-card {
          min-height: 98px;
          background: #e7edf3;
          border-radius: 12px;
          padding: 16px 18px;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 12px;
          align-items: center;
          box-shadow: 0 5px 7px rgba(31, 45, 58, 0.25);
        }

        .stat-label {
          color: #2d3a49;
          font-size: 15px;
          font-weight: 800;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }

        .stat-value {
          color: #557f9d;
          font-size: clamp(34px, 4vw, 52px);
          font-weight: 900;
          line-height: 1;
          min-width: 64px;
          text-align: right;
          overflow-wrap: anywhere;
        }

        .low-stock-panel {
          width: 100%;
          background: #e7edf3;
          border-radius: 12px;
          padding: 18px 20px 20px;
          box-shadow: 0 5px 7px rgba(31, 45, 58, 0.25);
        }

        .low-stock-title {
          margin: 0 0 6px;
          color: #2d3a49;
          font-size: 18px;
          font-weight: 800;
          text-align: center;
        }

        .low-stock-subtitle {
          margin: 0 0 16px;
          color: #526273;
          font-size: 12px;
          font-weight: 600;
          text-align: center;
        }

        .low-stock-list {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .low-stock-item {
          width: 100%;
          min-height: 48px;
          background: #8f99a3;
          border-radius: 10px;
          padding: 10px 14px;
          display: grid;
          grid-template-columns: minmax(0, 1fr) 150px;
          gap: 14px;
          align-items: center;
          box-shadow: 0 4px 7px rgba(31, 45, 58, 0.20);
        }

        .low-stock-name {
          margin: 0;
          color: #2d3a49;
          font-size: 12px;
          font-weight: 800;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }

        .low-stock-meta {
          margin: 0;
          color: #2d3a49;
          font-size: 11px;
          font-weight: 800;
          line-height: 1.35;
          text-align: right;
          overflow-wrap: anywhere;
        }

        .empty-low-stock {
          margin: 0;
          color: #2d3a49;
          font-size: 13px;
          font-weight: 700;
          text-align: center;
          line-height: 1.6;
          background: rgba(143, 153, 163, 0.25);
          border-radius: 10px;
          padding: 16px;
        }

        @media (max-width: 1100px) {
          .dashboard-card {
            padding: 18px 24px 30px;
          }

          .dashboard-header {
            grid-template-columns: minmax(0, 1fr) 340px;
            gap: 22px;
          }

          .dashboard-content {
            grid-template-columns: minmax(0, 1fr) 390px;
            gap: 24px;
          }

          .brand-logo {
            width: 260px;
          }
        }

        @media (max-width: 940px) {
          .dashboard-header {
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

          .dashboard-content {
            grid-template-columns: 1fr;
          }

          .search-grid {
            grid-template-columns: 1fr;
          }

          .low-stock-panel {
            max-width: 100%;
          }
        }

        @media (max-width: 700px) {
          .dashboard-page {
            padding: 14px;
          }

          .dashboard-card {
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

          .welcome-title {
            font-size: 27px;
            margin-top: 22px;
          }

          .stats-grid {
            grid-template-columns: 1fr;
          }

          .stat-card {
            min-height: 88px;
          }

          .stat-value {
            font-size: 44px;
          }

          .low-stock-item {
            grid-template-columns: 1fr;
            gap: 6px;
          }

          .low-stock-name,
          .low-stock-meta {
            text-align: center;
          }
        }

        @media (max-width: 420px) {
          .dashboard-page {
            padding: 10px;
          }

          .dashboard-card {
            padding: 16px 14px 22px;
          }

          .brand-logo {
            width: 220px;
          }

          .welcome-title {
            font-size: 24px;
          }

          .stat-card {
            grid-template-columns: 1fr;
            text-align: center;
          }

          .stat-value {
            text-align: center;
          }

          .user-row {
            grid-template-columns: 1fr;
            gap: 1px;
          }
        }
      `}</style>

      <div className="dashboard-page">
        <div className="dashboard-card">
          <div className="dashboard-header">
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
                    <span className="user-value">{user.name || '-'}</span>
                  </div>

                  <div className="user-row">
                    <span className="user-label">Email</span>
                    <span className="user-value">{user.email || '-'}</span>
                  </div>

                  <div className="user-row">
                    <span className="user-label">Role</span>
                    <span className="user-value">{user.role || '-'}</span>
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
                  item.path === '/dashboard' ? 'active' : ''
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <h1 className="welcome-title">Welcome in, {formattedRole}!</h1>
          <p className="welcome-subtitle">
            Ringkasan data inventory apotek hari ini.
          </p>

          <div className="search-box">
            <input
              type="text"
              className="search-input"
              placeholder={
                isAdmin
                  ? 'Cari kategori, item, atau distributor...'
                  : 'Cari item obat...'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {keyword ? (
            <div className="search-results">
              <h2 className="search-title">
                Hasil Pencarian: {totalSearchResults} data ditemukan
              </h2>

              <div className={`search-grid ${isAdmin ? '' : 'kasir-search-grid'}`}>
                {isAdmin ? (
                  <div className="search-section">
                    <h3 className="search-section-title">
                      Categories ({filteredCategories.length})
                    </h3>

                    {filteredCategories.length > 0 ? (
                      <div className="search-list">
                        {filteredCategories.map((item) => (
                          <Link
                            key={`category-${item.id}`}
                            to="/categories"
                            className="search-item"
                          >
                            <p className="search-item-name">
                              {item?.name || 'Kategori tanpa nama'}
                            </p>
                            <p className="search-item-meta">
                              ID: {item?.id ?? '-'}
                              <br />
                              Code: {item?.code || '-'}
                            </p>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="empty-search">Kategori tidak ditemukan.</p>
                    )}
                  </div>
                ) : null}

                <div className="search-section">
                  <h3 className="search-section-title">
                    Items ({filteredItems.length})
                  </h3>

                  {filteredItems.length > 0 ? (
                    <div className="search-list">
                      {filteredItems.map((item) => (
                        <Link
                          key={`item-${item.id}`}
                          to={isAdmin ? '/items' : '/sales'}
                          className="search-item"
                        >
                          <p className="search-item-name">
                            {item?.name || 'Item tanpa nama'}
                          </p>
                          <p className="search-item-meta">
                            ID: {item?.id ?? '-'}
                            <br />
                            Code: {item?.code || '-'}
                            <br />
                            Stock: {item?.stock ?? 0}
                          </p>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="empty-search">Item tidak ditemukan.</p>
                  )}
                </div>

                {isAdmin ? (
                  <div className="search-section">
                    <h3 className="search-section-title">
                      Distributors ({filteredDistributors.length})
                    </h3>

                    {filteredDistributors.length > 0 ? (
                      <div className="search-list">
                        {filteredDistributors.map((item) => (
                          <Link
                            key={`distributor-${item.id}`}
                            to="/distributors"
                            className="search-item"
                          >
                            <p className="search-item-name">
                              {item?.name || 'Distributor tanpa nama'}
                            </p>
                            <p className="search-item-meta">
                              ID: {item?.id ?? '-'}
                              <br />
                              Phone: {item?.phone || '-'}
                            </p>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="empty-search">Distributor tidak ditemukan.</p>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {error ? <div className="status-box error-box">{error}</div> : null}

          {loading ? (
            <div className="status-box loading-box">
              Memuat data dashboard...
            </div>
          ) : (
            <div className="dashboard-content">
              <div className="stats-grid">
                {statCards.map((card) => (
                  <div
                    key={`${card.label}-${card.labelTwo}`}
                    className="stat-card"
                  >
                    <div className="stat-label">
                      {card.label}
                      <br />
                      {card.labelTwo}
                    </div>

                    <div className="stat-value">{card.value}</div>
                  </div>
                ))}
              </div>

              <div className="low-stock-panel">
                <h2 className="low-stock-title">Low Stock Items</h2>
                <p className="low-stock-subtitle">
                  Barang yang stoknya sudah mendekati atau melewati batas minimum.
                </p>

                {lowStockItems.length > 0 ? (
                  <div className="low-stock-list">
                    {lowStockItems.map((item, index) => (
                      <div
                        key={item?.id || item?.code || item?.name || index}
                        className="low-stock-item"
                      >
                        <p className="low-stock-name">
                          {item?.name || 'Item tanpa nama'}
                        </p>

                        <p className="low-stock-meta">
                          Stock : {item?.stock ?? 0}
                          <br />
                          Min Stock : {item?.min_stock ?? 0}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="empty-low-stock">
                    Tidak ada item low stock saat ini.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}