import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import { clearAuthStorage, getRole, getToken, saveUser } from '../utils/authStorage';
import Swal from 'sweetalert2';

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

const emptyDetail = {
  item_id: '',
  qty: '',
  price: '',
};

function normalizeArrayResponse(responseOrPayload) {
  const payload = responseOrPayload?.data ?? responseOrPayload;
  const raw =
    payload?.data ??
    payload?.sales ??
    payload?.transactions ??
    payload?.items ??
    payload;

  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;

  return [];
}

function getItemId(item) {
  return item?.id ?? item?.item_id ?? item?.itemId ?? null;
}

function getSaleId(sale) {
  return sale?.id ?? sale?.sale_id ?? sale?.saleId ?? null;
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
  if (!value) return '-';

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

function toInputDate(value) {
  if (!value) {
    return new Date().toISOString().slice(0, 10);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value).slice(0, 10);
  }

  return date.toISOString().slice(0, 10);
}

function normalizeSearchText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function getCreatorName(sale) {
  return (
    sale?.creator?.name ||
    sale?.user?.name ||
    sale?.created_by?.name ||
    sale?.createdBy?.name ||
    '-'
  );
}

function getItemNameFromSale(detail, itemsList) {
  if (detail?.item?.name) {
    return detail?.item?.code
      ? `${detail.item.code} - ${detail.item.name}`
      : detail.item.name;
  }

  const found = itemsList.find(
    (item) => String(getItemId(item)) === String(detail?.item_id)
  );

  if (!found) return '-';

  return `${found?.code || '-'} - ${found?.name || '-'}`;
}

function getItemCodeFromSale(detail, itemsList) {
  if (detail?.item?.code) {
    return detail.item.code;
  }

  const found = itemsList.find(
    (item) => String(getItemId(item)) === String(detail?.item_id)
  );

  return found?.code || '';
}

function getDetailSubtotal(detail) {
  if (detail?.subtotal !== undefined && detail?.subtotal !== null) {
    return normalizePriceValue(detail.subtotal);
  }

  return Number(detail?.qty || 0) * normalizePriceValue(detail?.price || 0);
}

function getTransactionTotal(sale) {
  if (sale?.total !== undefined && sale?.total !== null) {
    return normalizePriceValue(sale.total);
  }

  if (!Array.isArray(sale?.details)) {
    return 0;
  }

  return sale.details.reduce((acc, detail) => acc + getDetailSubtotal(detail), 0);
}

export default function SalesPage() {
  const navigate = useNavigate();

  const [sales, setSales] = useState([]);
  const [items, setItems] = useState([]);
  const [user, setUser] = useState({
    name: '',
    email: '',
    role: '',
  });

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    status: 'selesai',
    note: '',
    details: [{ ...emptyDetail }],
  });

  const [editingId, setEditingId] = useState(null);
  const [editingForm, setEditingForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    status: 'selesai',
    note: '',
    details: [{ ...emptyDetail }],
  });

  const [salesSearch, setSalesSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 1;

  const filteredSales = sales.filter((sale) => {
    const keyword = normalizeSearchText(salesSearch);

    if (!keyword) {
      return true;
    }

    const saleId = getSaleId(sale);
    const invoiceNumber = String(sale?.invoice_number ?? '');
    const status = String(sale?.status ?? '');
    const creatorName = getCreatorName(sale);
    const total = String(getTransactionTotal(sale) ?? '');
    const note = String(sale?.note ?? '');
    const dateFormatted = formatDate(sale?.date);
    const rawDate = String(sale?.date ?? '');

    const details = Array.isArray(sale?.details) ? sale.details : [];
    const detailSearchText = details
      .map((detail) =>
        [
          getItemNameFromSale(detail, items),
          getItemCodeFromSale(detail, items),
          detail?.qty,
          detail?.price,
        ]
          .map((value) => normalizeSearchText(value))
          .join('')
      )
      .join('');

    const searchableText = [
      saleId,
      `id${saleId}`,
      `id:${saleId}`,
      `id ${saleId}`,
      invoiceNumber,
      status,
      creatorName,
      total,
      note,
      dateFormatted,
      rawDate,
      detailSearchText,
    ]
      .map((value) => normalizeSearchText(value))
      .join('');

    return searchableText.includes(keyword);
  });

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedSales = filteredSales.slice(startIndex, endIndex);

  const shownStart = filteredSales.length === 0 ? 0 : startIndex + 1;
  const shownEnd = Math.min(endIndex, filteredSales.length);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showLogo, setShowLogo] = useState(true);

  const logoImage = '/west.png';

  const roleText = String(user.role || getRole() || '').toLowerCase();
  const canManageSales = roleText === 'admin' || roleText === 'kasir';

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

  const checkToken = () => {
    const token = getToken();

    if (!token) {
      navigate('/');
      return false;
    }

    return true;
  };

  const sortSales = (list) => {
    return [...list].sort(
      (a, b) => new Date(b?.date || 0) - new Date(a?.date || 0)
    );
  };

  const getValidationMessage = (err, fallbackMessage) => {
    const validationErrors = err?.response?.data?.errors;
    const firstValidationError = validationErrors
      ? Object.values(validationErrors)?.[0]?.[0]
      : null;

    return firstValidationError || err?.response?.data?.message || fallbackMessage;
  };

  const validateSalesForm = (data) => {
    if (!data.date || !data.status) {
      return 'Tanggal dan status wajib diisi.';
    }

    const hasInvalidDetail = data.details.some(
      (detail) =>
        !detail.item_id ||
        detail.qty === '' ||
        Number(detail.qty) <= 0 ||
        detail.price === '' ||
        Number(detail.price) < 0
    );

    if (hasInvalidDetail) {
      return 'Setiap detail wajib memiliki item, qty, dan harga jual yang valid.';
    }

    return '';
  };

  const fetchSales = async () => {
    if (!checkToken()) return;

    try {
      const response = await axios.get('/api/sales', authConfig());
      const saleList = normalizeArrayResponse(response);

      setSales(sortSales(saleList));
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAuthStorage();
        navigate('/');
        return;
      }

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: err?.response?.data?.message || 'Gagal memuat ulang data sales.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    }
  };

  const fetchPageData = async () => {
    if (!checkToken()) return;

    try {
      setLoading(true);

      const [salesResponse, itemsResponse, meResponse] = await Promise.all([
        axios.get('/api/sales', authConfig()),
        axios.get('/api/items', authConfig()),
        axios.get('/api/me', authConfig()),
      ]);

      const saleList = normalizeArrayResponse(salesResponse);
      const itemList = normalizeArrayResponse(itemsResponse);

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

      setSales(sortSales(saleList));
      setItems(itemList);
      setUser(nextUser);
      saveUser(nextUser);
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAuthStorage();
        navigate('/');
        return;
      }

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text:
          err?.response?.data?.message ||
          'Gagal mengambil data sales. Periksa koneksi backend.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPageData();
  }, []);

  useEffect(() => {
    const nextTotalPages = Math.max(1, Math.ceil(filteredSales.length / itemsPerPage));

    if (currentPage > nextTotalPages) {
      setCurrentPage(nextTotalPages);
    }
  }, [filteredSales.length, currentPage]);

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

  const handleSearchChange = (event) => {
    setSalesSearch(event.target.value);
    setCurrentPage(1);
    setEditingId(null);
  };

  const clearSearch = () => {
    setSalesSearch('');
    setCurrentPage(1);
    setEditingId(null);
  };

  const handleHeaderChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleDetailChange = (index, field, value) => {
    setForm((prev) => {
      const newDetails = [...prev.details];

      newDetails[index] = {
        ...newDetails[index],
        [field]: value,
      };

      return {
        ...prev,
        details: newDetails,
      };
    });
  };

  const addDetailRow = () => {
    setForm((prev) => ({
      ...prev,
      details: [...prev.details, { ...emptyDetail }],
    }));
  };

  const removeDetailRow = (index) => {
    setForm((prev) => {
      const filtered = prev.details.filter((_, i) => i !== index);

      return {
        ...prev,
        details: filtered.length > 0 ? filtered : [{ ...emptyDetail }],
      };
    });
  };

  const resetForm = () => {
    setForm({
      date: new Date().toISOString().slice(0, 10),
      status: 'selesai',
      note: '',
      details: [{ ...emptyDetail }],
    });
  };

  const resetEditingForm = () => {
    setEditingId(null);
    setEditingForm({
      date: new Date().toISOString().slice(0, 10),
      status: 'selesai',
      note: '',
      details: [{ ...emptyDetail }],
    });
  };

  const handleEditingHeaderChange = (event) => {
    const { name, value } = event.target;

    setEditingForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleEditingDetailChange = (index, field, value) => {
    setEditingForm((prev) => {
      const newDetails = [...prev.details];

      newDetails[index] = {
        ...newDetails[index],
        [field]: value,
      };

      return {
        ...prev,
        details: newDetails,
      };
    });
  };

  const addEditingDetailRow = () => {
    setEditingForm((prev) => ({
      ...prev,
      details: [...prev.details, { ...emptyDetail }],
    }));
  };

  const removeEditingDetailRow = (index) => {
    setEditingForm((prev) => {
      const filtered = prev.details.filter((_, i) => i !== index);

      return {
        ...prev,
        details: filtered.length > 0 ? filtered : [{ ...emptyDetail }],
      };
    });
  };

  const getItemName = (detail) => {
    return getItemNameFromSale(detail, items);
  };

  const getItemLabelForSelect = (item) => {
    return `${item?.code || '-'} - ${item?.name || '-'} (stok: ${
      item?.stock ?? 0
    })`;
  };

  const getFormEstimatedTotal = () => {
    return form.details.reduce((acc, detail) => {
      return acc + Number(detail?.qty || 0) * normalizePriceValue(detail?.price || 0);
    }, 0);
  };

  const getEditingEstimatedTotal = () => {
    return editingForm.details.reduce((acc, detail) => {
      return acc + Number(detail?.qty || 0) * normalizePriceValue(detail?.price || 0);
    }, 0);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!checkToken()) return;

    if (!canManageSales) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Role kamu belum diizinkan untuk menambah sales.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const validationMessage = validateSalesForm(form);

    if (validationMessage) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: validationMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    try {
      setSubmitting(true);

      await axios.post(
        '/api/sales',
        {
          date: form.date,
          status: form.status,
          note: form.note.trim() || null,
          details: form.details.map((detail) => ({
            item_id: Number(detail.item_id),
            qty: Number(detail.qty),
            price: normalizePriceValue(detail.price),
          })),
        },
        authConfig()
      );

      resetForm();
      setCurrentPage(1);

      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Sales berhasil disimpan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });

      await fetchSales();
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAuthStorage();
        navigate('/');
        return;
      }

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: getValidationMessage(err, 'Gagal menyimpan sales.'),
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const startEditSale = (sale) => {
    const saleId = getSaleId(sale);

    if (!saleId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID sales tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const details = Array.isArray(sale?.details)
      ? sale.details.map((detail) => ({
          item_id: detail?.item_id ?? detail?.item?.id ?? detail?.itemId ?? '',
          qty: detail?.qty ?? '',
          price:
            detail?.price !== undefined && detail?.price !== null
              ? String(normalizePriceValue(detail.price))
              : '',
        }))
      : [{ ...emptyDetail }];

    setEditingId(saleId);
    setEditingForm({
      date: toInputDate(sale?.date),
      status: sale?.status || 'selesai',
      note: sale?.note || '',
      details: details.length > 0 ? details : [{ ...emptyDetail }],
    });
  };

  const cancelEditSale = () => {
    resetEditingForm();
  };

  const saveEditSale = async (sale) => {
    if (!checkToken()) return;

    if (!canManageSales) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Role kamu belum diizinkan untuk mengubah sales.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const saleId = getSaleId(sale);

    if (!saleId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID sales tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const validationMessage = validateSalesForm(editingForm);

    if (validationMessage) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: validationMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    try {
      setSubmitting(true);

      await axios.put(
        `/api/sales/${saleId}`,
        {
          date: editingForm.date,
          status: editingForm.status,
          note: editingForm.note.trim() || null,
          details: editingForm.details.map((detail) => ({
            item_id: Number(detail.item_id),
            qty: Number(detail.qty),
            price: normalizePriceValue(detail.price),
          })),
        },
        authConfig()
      );

      resetEditingForm();

      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Sales berhasil diupdate.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });

      await fetchSales();
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAuthStorage();
        navigate('/');
        return;
      }

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: getValidationMessage(err, 'Gagal mengupdate sales.'),
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSale = async (sale) => {
    if (!checkToken()) return;

    if (!canManageSales) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Role kamu belum diizinkan untuk menghapus sales.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const saleId = getSaleId(sale);

    if (!saleId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID sales tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Apakah Anda yakin?',
      text: `Yakin mau hapus sales "${sale?.invoice_number || `Sales #${saleId}`}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#2e4053',
      confirmButtonText: 'Ya, hapus!',
      cancelButtonText: 'Batal',
    });

    if (!result.isConfirmed) return;

    try {
      setSubmitting(true);

      await axios.delete(`/api/sales/${saleId}`, authConfig());

      if (String(editingId) === String(saleId)) {
        resetEditingForm();
      }

      Swal.fire({
        icon: 'success',
        title: 'Terhapus!',
        text: 'Sales berhasil dihapus.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
        timer: 2000,
        showConfirmButton: false,
      });

      await fetchSales();
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAuthStorage();
        navigate('/');
        return;
      }

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: getValidationMessage(err, 'Gagal menghapus sales.'),
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const goToPreviousPage = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
    setEditingId(null);
  };

  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
    setEditingId(null);
  };

  const goToPage = (pageNumber) => {
    setCurrentPage(pageNumber);
    setEditingId(null);
  };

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

        .sales-page {
          width: 100%;
          min-height: 100vh;
          background: #d9dee4;
          padding: 20px;
        }

        .sales-card {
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

        .loading-box {
          background: rgba(255, 255, 255, 0.16);
          border: 1px solid rgba(255, 255, 255, 0.22);
          text-align: center;
        }

        .sales-content {
          display: grid;
          grid-template-columns: 430px minmax(0, 1fr);
          gap: 28px;
          align-items: start;
        }

        .form-panel,
        .list-panel {
          background: #e7edf3;
          border-radius: 14px;
          box-shadow: 0 5px 7px rgba(31, 45, 58, 0.25);
        }

        .form-panel {
          padding: 22px;
        }

        .list-panel {
          padding: 22px;
          min-width: 0;
        }

        .panel-title {
          margin: 0 0 6px;
          color: #2d3a49;
          font-size: 19px;
          font-weight: 800;
          text-align: center;
        }

        .panel-subtitle {
          margin: 0 0 18px;
          color: #526273;
          font-size: 12px;
          font-weight: 600;
          line-height: 1.5;
          text-align: center;
        }

        .search-wrapper {
          margin-bottom: 18px;
          background: rgba(143, 153, 163, 0.18);
          border-radius: 14px;
          padding: 14px;
        }

        .search-label {
          display: block;
          margin: 0 0 8px;
          color: #2d3a49;
          font-size: 13px;
          font-weight: 900;
          text-align: center;
        }

        .search-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 10px;
          align-items: center;
        }

        .search-input {
          width: 100%;
          min-height: 42px;
          border: 2px solid rgba(95, 134, 161, 0.28);
          border-radius: 999px;
          background: #ffffff;
          color: #2d3a49;
          padding: 10px 15px;
          font-size: 13px;
          font-weight: 700;
          outline: none;
          transition: border 0.2s ease, box-shadow 0.2s ease;
        }

        .search-input:focus {
          border-color: #5f86a1;
          box-shadow: 0 0 0 3px rgba(95, 134, 161, 0.18);
        }

        .search-input::placeholder {
          color: rgba(45, 58, 73, 0.48);
        }

        .clear-search-button {
          min-height: 42px;
          border: none;
          border-radius: 999px;
          padding: 9px 15px;
          background: #6f7b87;
          color: #ffffff;
          font-size: 12px;
          font-weight: 900;
          cursor: pointer;
          box-shadow: 0 4px 6px rgba(31, 45, 58, 0.22);
          transition: transform 0.2s ease, opacity 0.2s ease;
          white-space: nowrap;
        }

        .clear-search-button:hover {
          transform: translateY(-1px);
        }

        .clear-search-button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
          transform: none;
        }

        .search-result-text {
          margin: 10px 0 0;
          color: #526273;
          font-size: 12px;
          font-weight: 800;
          line-height: 1.5;
          text-align: center;
        }

        .sales-form,
        .history-edit-form {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .detail-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px 14px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        .wide-field {
          grid-column: 1 / -1;
        }

        .form-label {
          color: #2d3a49;
          font-size: 13px;
          font-weight: 800;
          text-align: center;
        }

        .form-input,
        .form-select,
        .form-textarea {
          width: 100%;
          border: 2px solid rgba(95, 134, 161, 0.28);
          border-radius: 10px;
          background: #ffffff;
          color: #2d3a49;
          padding: 10px 12px;
          font-size: 13px;
          font-weight: 600;
          outline: none;
          transition: border 0.2s ease, box-shadow 0.2s ease;
        }

        .form-input,
        .form-select {
          min-height: 42px;
        }

        .form-textarea {
          min-height: 96px;
          resize: vertical;
          line-height: 1.5;
        }

        .form-input:focus,
        .form-select:focus,
        .form-textarea:focus {
          border-color: #5f86a1;
          box-shadow: 0 0 0 3px rgba(95, 134, 161, 0.18);
        }

        .form-input::placeholder,
        .form-textarea::placeholder {
          color: rgba(45, 58, 73, 0.48);
        }

        .section-title-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-top: 6px;
        }

        .section-title-small {
          margin: 0;
          color: #2d3a49;
          font-size: 15px;
          font-weight: 900;
        }

        .submit-button,
        .secondary-button,
        .delete-line-button,
        .edit-button,
        .delete-button,
        .save-button,
        .cancel-button,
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

        .submit-button {
          width: 100%;
          min-height: 42px;
          margin-top: 4px;
          background: #2e4053;
        }

        .secondary-button,
        .edit-button,
        .save-button,
        .pagination-button,
        .page-number-button {
          min-height: 34px;
          padding: 8px 14px;
          background: #2e4053;
        }

        .delete-line-button,
        .delete-button {
          min-height: 38px;
          min-width: 128px;
          padding: 9px 18px;
          background: #9b3f3f;
        }

        .cancel-button {
          min-height: 38px;
          min-width: 110px;
          padding: 9px 18px;
          background: #6f7b87;
        }

        .submit-button:hover,
        .secondary-button:hover,
        .delete-line-button:hover,
        .edit-button:hover,
        .delete-button:hover,
        .save-button:hover,
        .cancel-button:hover,
        .pagination-button:hover,
        .page-number-button:hover,
        .clear-search-button:hover {
          transform: translateY(-1px);
        }

        .submit-button:active,
        .secondary-button:active,
        .delete-line-button:active,
        .edit-button:active,
        .delete-button:active,
        .save-button:active,
        .cancel-button:active,
        .pagination-button:active,
        .page-number-button:active,
        .clear-search-button:active {
          transform: translateY(0);
          opacity: 0.85;
        }

        .submit-button:disabled,
        .secondary-button:disabled,
        .delete-line-button:disabled,
        .edit-button:disabled,
        .delete-button:disabled,
        .save-button:disabled,
        .cancel-button:disabled,
        .pagination-button:disabled,
        .page-number-button:disabled,
        .clear-search-button:disabled,
        .form-input:disabled,
        .form-select:disabled,
        .form-textarea:disabled {
          cursor: not-allowed;
          opacity: 0.65;
          transform: none;
        }

        .button-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
          margin-top: 8px;
        }

        .detail-list {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .detail-form-card {
          background: #8f99a3;
          border-radius: 14px;
          padding: 22px 22px 24px;
          box-shadow: 0 4px 7px rgba(31, 45, 58, 0.20);
        }

        .detail-form-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .detail-form-title {
          margin: 0;
          color: #2d3a49;
          font-size: 15px;
          font-weight: 900;
        }

        .detail-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 28px;
          background: #d7e1ea;
          color: #243445;
          border-radius: 999px;
          padding: 6px 12px;
          font-size: 11px;
          font-weight: 900;
          text-align: center;
          overflow-wrap: anywhere;
        }

        .detail-actions {
          display: flex;
          justify-content: center;
          align-items: center;
          margin-top: 22px;
          padding-top: 6px;
        }

        .estimated-box {
          background: #d7e1ea;
          color: #243445;
          border-radius: 14px;
          padding: 14px 16px;
          text-align: center;
          box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.35);
        }

        .estimated-label {
          display: block;
          color: #344457;
          font-size: 12px;
          font-weight: 900;
          margin-bottom: 6px;
        }

        .estimated-value {
          margin: 0;
          color: #243445;
          font-size: 18px;
          font-weight: 900;
          overflow-wrap: anywhere;
        }

        .permission-note {
          margin: 16px 0 0;
          background: rgba(143, 153, 163, 0.25);
          color: #2d3a49;
          border-radius: 12px;
          padding: 12px 14px;
          font-size: 12px;
          font-weight: 700;
          line-height: 1.6;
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

        .history-actions {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
          margin-top: 8px;
        }

        .history-actions .edit-button,
        .history-actions .delete-button,
        .history-actions .save-button,
        .history-actions .cancel-button {
          width: 170px;
          min-width: 170px;
          min-height: 44px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 10px 20px;
          text-align: center;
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

        .pagination-button {
          min-width: 86px;
          min-height: 32px;
          padding: 7px 12px;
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
          .sales-card {
            padding: 18px 24px 30px;
          }

          .page-header {
            grid-template-columns: minmax(0, 1fr) 340px;
            gap: 22px;
          }

          .sales-content {
            grid-template-columns: 400px minmax(0, 1fr);
            gap: 22px;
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

          .sales-content {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 700px) {
          .sales-page {
            padding: 14px;
          }

          .sales-card {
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

          .form-panel,
          .list-panel {
            padding: 18px;
          }

          .search-row {
            grid-template-columns: 1fr;
          }

          .clear-search-button {
            width: 100%;
          }

          .form-grid,
          .detail-grid,
          .info-grid {
            grid-template-columns: 1fr;
          }

          .wide-field,
          .info-box.full-box {
            grid-column: auto;
          }

          .button-row {
            grid-template-columns: 1fr;
          }

          .history-title {
            font-size: 18px;
          }

          .history-actions {
            gap: 10px;
          }

          .history-actions .edit-button,
          .history-actions .delete-button,
          .history-actions .save-button,
          .history-actions .cancel-button {
            width: 100%;
            min-width: 100%;
          }

          .pagination-controls {
            width: 100%;
          }

          .pagination-button {
            flex: 1;
          }
        }

        @media (max-width: 420px) {
          .sales-page {
            padding: 10px;
          }

          .sales-card {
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

          .history-card,
          .detail-form-card {
            padding: 16px;
          }

          .info-box {
            min-height: 58px;
            padding: 10px 12px;
          }
        }
      `}</style>

      <div className="sales-page">
        <div className="sales-card">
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

                <button type="button" className="logout-button" onClick={handleLogout}>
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
                className={`nav-link ${item.path === '/sales' ? 'active' : ''}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <h1 className="page-title">Kelola Sales</h1>
          <p className="page-subtitle">
            Catat transaksi penjualan, item keluar, jumlah, harga jual, status,
            dan total penjualan.
          </p>

          {loading ? (
            <div className="status-box loading-box">Memuat data sales...</div>
          ) : (
            <div className="sales-content">
              <div className="form-panel">
                <h2 className="panel-title">Form Sales</h2>
                <p className="panel-subtitle">
                  Pilih item, masukkan qty, dan harga jual. Total akan dihitung
                  otomatis.
                </p>

                <form className="sales-form" onSubmit={handleSubmit}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="date" className="form-label">
                        Tanggal
                      </label>
                      <input
                        id="date"
                        type="date"
                        name="date"
                        className="form-input"
                        value={form.date}
                        onChange={handleHeaderChange}
                        disabled={!canManageSales || submitting}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="status" className="form-label">
                        Status
                      </label>
                      <select
                        id="status"
                        name="status"
                        className="form-select"
                        value={form.status}
                        onChange={handleHeaderChange}
                        disabled={!canManageSales || submitting}
                      >
                        <option value="selesai">Selesai</option>
                        <option value="pending">Pending</option>
                      </select>
                    </div>

                    <div className="form-group wide-field">
                      <label htmlFor="note" className="form-label">
                        Catatan
                      </label>
                      <textarea
                        id="note"
                        name="note"
                        className="form-textarea"
                        placeholder="Masukkan catatan transaksi sales"
                        value={form.note}
                        onChange={handleHeaderChange}
                        disabled={!canManageSales || submitting}
                      />
                    </div>
                  </div>

                  <div className="section-title-row">
                    <h3 className="section-title-small">Detail Barang</h3>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={addDetailRow}
                      disabled={!canManageSales || submitting}
                    >
                      + TAMBAH BARIS
                    </button>
                  </div>

                  <div className="detail-list">
                    {form.details.map((detail, index) => (
                      <div key={index} className="detail-form-card">
                        <div className="detail-form-header">
                          <h4 className="detail-form-title">Detail #{index + 1}</h4>
                          <span className="detail-badge">{getItemName(detail)}</span>
                        </div>

                        <div className="detail-grid">
                          <div className="form-group wide-field">
                            <label className="form-label">Item</label>
                            <select
                              className="form-select"
                              value={detail.item_id}
                              onChange={(event) =>
                                handleDetailChange(index, 'item_id', event.target.value)
                              }
                              disabled={!canManageSales || submitting}
                            >
                              <option value="">Pilih item</option>
                              {items.map((item, itemIndex) => {
                                const itemId = getItemId(item);

                                return (
                                  <option
                                    key={itemId || item?.code || itemIndex}
                                    value={itemId || ''}
                                  >
                                    {getItemLabelForSelect(item)}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          <div className="form-group">
                            <label className="form-label">Qty</label>
                            <input
                              type="number"
                              min="1"
                              className="form-input"
                              placeholder="0"
                              value={detail.qty}
                              onChange={(event) =>
                                handleDetailChange(index, 'qty', event.target.value)
                              }
                              disabled={!canManageSales || submitting}
                            />
                          </div>

                          <div className="form-group">
                            <label className="form-label">Harga Jual</label>
                            <input
                              type="number"
                              min="0"
                              className="form-input"
                              placeholder="Contoh: 5000"
                              value={detail.price}
                              onChange={(event) =>
                                handleDetailChange(index, 'price', event.target.value)
                              }
                              disabled={!canManageSales || submitting}
                            />
                          </div>
                        </div>

                        <div className="detail-actions">
                          <button
                            type="button"
                            className="delete-line-button"
                            onClick={() => removeDetailRow(index)}
                            disabled={!canManageSales || submitting}
                          >
                            HAPUS BARIS
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="estimated-box">
                    <span className="estimated-label">Estimasi Total</span>
                    <p className="estimated-value">
                      {formatCurrency(getFormEstimatedTotal())}
                    </p>
                  </div>

                  <div className="button-row">
                    <button
                      type="submit"
                      className="submit-button"
                      disabled={!canManageSales || submitting}
                    >
                      {submitting ? 'MENYIMPAN...' : 'SIMPAN'}
                    </button>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={resetForm}
                      disabled={!canManageSales || submitting}
                    >
                      RESET FORM
                    </button>
                  </div>
                </form>

                <p className="permission-note">
                  {canManageSales
                    ? 'Role admin dan kasir bisa menambah, mengubah, dan menghapus transaksi sales.'
                    : 'Role kamu saat ini belum diizinkan untuk mengelola transaksi sales.'}
                </p>
              </div>

              <div className="list-panel">
                <h2 className="panel-title">Riwayat Sales</h2>
                <p className="panel-subtitle">
                  Total transaksi sales: {sales.length}
                </p>

                <div className="search-wrapper">
                  <label className="search-label" htmlFor="sales-search">
                    Search Sales
                  </label>

                  <div className="search-row">
                    <input
                      id="sales-search"
                      type="text"
                      className="search-input"
                      placeholder="Cari Invoice"
                      value={salesSearch}
                      onChange={handleSearchChange}
                    />

                    <button
                      type="button"
                      className="clear-search-button"
                      onClick={clearSearch}
                      disabled={!salesSearch.trim()}
                    >
                      RESET
                    </button>
                  </div>

                  <p className="search-result-text">
                    {salesSearch.trim()
                      ? `Hasil pencarian: ${filteredSales.length} dari ${sales.length} transaksi`
                      : 'Ketik keyword untuk mencari transaksi sales.'}
                  </p>
                </div>

                {filteredSales.length > 0 ? (
                  <>
                    <div className="history-list">
                      {paginatedSales.map((sale, index) => {
                        const saleId = getSaleId(sale);
                        const isEditing = String(editingId) === String(saleId);
                        const details = Array.isArray(sale?.details) ? sale.details : [];
                        const displayNumber = startIndex + index + 1;

                        return (
                          <div
                            key={saleId || sale?.invoice_number || index}
                            className="history-card"
                          >
                            {isEditing ? (
                              <div className="history-edit-form">
                                <div className="history-heading">
                                  <h3 className="history-title">
                                    Edit Sales #{displayNumber}
                                  </h3>
                                  <span className="history-date">
                                    Ubah data transaksi sales
                                  </span>
                                </div>

                                <div className="form-grid">
                                  <div className="form-group">
                                    <label className="form-label">Tanggal</label>
                                    <input
                                      type="date"
                                      name="date"
                                      className="form-input"
                                      value={editingForm.date}
                                      onChange={handleEditingHeaderChange}
                                      disabled={submitting}
                                    />
                                  </div>

                                  <div className="form-group">
                                    <label className="form-label">Status</label>
                                    <select
                                      name="status"
                                      className="form-select"
                                      value={editingForm.status}
                                      onChange={handleEditingHeaderChange}
                                      disabled={submitting}
                                    >
                                      <option value="selesai">Selesai</option>
                                      <option value="pending">Pending</option>
                                    </select>
                                  </div>

                                  <div className="form-group wide-field">
                                    <label className="form-label">Catatan</label>
                                    <textarea
                                      name="note"
                                      className="form-textarea"
                                      value={editingForm.note}
                                      onChange={handleEditingHeaderChange}
                                      disabled={submitting}
                                    />
                                  </div>
                                </div>

                                <div className="section-title-row">
                                  <h3 className="section-title-small">Detail Barang</h3>

                                  <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={addEditingDetailRow}
                                    disabled={submitting}
                                  >
                                    + TAMBAH BARIS
                                  </button>
                                </div>

                                <div className="detail-list">
                                  {editingForm.details.map((detail, detailIndex) => (
                                    <div key={detailIndex} className="detail-form-card">
                                      <div className="detail-form-header">
                                        <h4 className="detail-form-title">
                                          Detail #{detailIndex + 1}
                                        </h4>
                                        <span className="detail-badge">
                                          {getItemName(detail)}
                                        </span>
                                      </div>

                                      <div className="detail-grid">
                                        <div className="form-group wide-field">
                                          <label className="form-label">Item</label>
                                          <select
                                            className="form-select"
                                            value={detail.item_id}
                                            onChange={(event) =>
                                              handleEditingDetailChange(
                                                detailIndex,
                                                'item_id',
                                                event.target.value
                                              )
                                            }
                                            disabled={submitting}
                                          >
                                            <option value="">Pilih item</option>
                                            {items.map((item, itemIndex) => {
                                              const itemId = getItemId(item);

                                              return (
                                                <option
                                                  key={itemId || item?.code || itemIndex}
                                                  value={itemId || ''}
                                                >
                                                  {getItemLabelForSelect(item)}
                                                </option>
                                              );
                                            })}
                                          </select>
                                        </div>

                                        <div className="form-group">
                                          <label className="form-label">Qty</label>
                                          <input
                                            type="number"
                                            min="1"
                                            className="form-input"
                                            value={detail.qty}
                                            onChange={(event) =>
                                              handleEditingDetailChange(
                                                detailIndex,
                                                'qty',
                                                event.target.value
                                              )
                                            }
                                            disabled={submitting}
                                          />
                                        </div>

                                        <div className="form-group">
                                          <label className="form-label">Harga Jual</label>
                                          <input
                                            type="number"
                                            min="0"
                                            className="form-input"
                                            value={detail.price}
                                            onChange={(event) =>
                                              handleEditingDetailChange(
                                                detailIndex,
                                                'price',
                                                event.target.value
                                              )
                                            }
                                            disabled={submitting}
                                          />
                                        </div>
                                      </div>

                                      <div className="detail-actions">
                                        <button
                                          type="button"
                                          className="delete-line-button"
                                          onClick={() =>
                                            removeEditingDetailRow(detailIndex)
                                          }
                                          disabled={submitting}
                                        >
                                          HAPUS BARIS
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>

                                <div className="estimated-box">
                                  <span className="estimated-label">
                                    Estimasi Total Edit
                                  </span>
                                  <p className="estimated-value">
                                    {formatCurrency(getEditingEstimatedTotal())}
                                  </p>
                                </div>

                                <div className="history-actions">
                                  <button
                                    type="button"
                                    className="save-button"
                                    onClick={() => saveEditSale(sale)}
                                    disabled={submitting}
                                  >
                                    SIMPAN EDIT
                                  </button>

                                  <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={cancelEditSale}
                                    disabled={submitting}
                                  >
                                    BATAL
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="history-display">
                                <div className="history-heading">
                                  <h3 className="history-title">
                                    {sale?.invoice_number || `Sales #${displayNumber}`}
                                  </h3>
                                  <span className="history-date">
                                    {formatDate(sale?.date)}
                                  </span>
                                </div>

                                <div className="info-grid">
                                  <div className="info-box">
                                    <span className="info-label">Invoice</span>
                                    <span className="info-value">
                                      {sale?.invoice_number || '-'}
                                    </span>
                                  </div>

                                  <div className="info-box">
                                    <span className="info-label">Dibuat Oleh</span>
                                    <span className="info-value">
                                      {getCreatorName(sale)}
                                    </span>
                                  </div>

                                  <div className="info-box">
                                    <span className="info-label">Status</span>
                                    <span className="info-value">
                                      <span
                                        className={`status-badge ${
                                          sale?.status === 'pending'
                                            ? 'status-pending'
                                            : 'status-selesai'
                                        }`}
                                      >
                                        {sale?.status || '-'}
                                      </span>
                                    </span>
                                  </div>

                                  <div className="info-box">
                                    <span className="info-label">Total</span>
                                    <span className="info-value">
                                      {formatCurrency(getTransactionTotal(sale))}
                                    </span>
                                  </div>

                                  <div className="info-box full-box">
                                    <span className="info-label">Catatan</span>
                                    <span className="info-value">{sale?.note || '-'}</span>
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
                                          {detail?.item?.name || getItemName(detail)}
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
                                              {formatCurrency(detail?.price)}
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
                                  <p className="empty-box">Tidak ada detail sales.</p>
                                )}

                                {canManageSales ? (
                                  <div className="history-actions">
                                    <button
                                      type="button"
                                      className="edit-button"
                                      onClick={() => startEditSale(sale)}
                                      disabled={submitting}
                                    >
                                      EDIT
                                    </button>

                                    <button
                                      type="button"
                                      className="delete-button"
                                      onClick={() => handleDeleteSale(sale)}
                                      disabled={submitting}
                                    >
                                      HAPUS
                                    </button>
                                  </div>
                                ) : null}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="pagination-wrapper">
                      <p className="pagination-info">
                        Menampilkan {shownStart}-{shownEnd} dari {filteredSales.length} transaksi
                      </p>

                      <div className="pagination-controls">
                        <button
                          type="button"
                          className="pagination-button"
                          onClick={goToPreviousPage}
                          disabled={currentPage === 1 || submitting}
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
                              disabled={submitting}
                            >
                              {pageNumber}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          className="pagination-button"
                          onClick={goToNextPage}
                          disabled={currentPage === totalPages || submitting}
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="empty-box">
                    {salesSearch.trim()
                      ? 'Transaksi sales tidak ditemukan. Coba cari dengan ID, invoice, kasir, status, atau keyword lain.'
                      : 'Belum ada data sales.'}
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