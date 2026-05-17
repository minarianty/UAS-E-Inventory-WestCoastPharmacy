import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import { getToken, removeToken } from '../utils/authStorage';
import Swal from 'sweetalert2';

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

function normalizeArrayResponse(responseOrPayload) {
  const payload = responseOrPayload?.data ?? responseOrPayload;
  const raw =
    payload?.data ??
    payload?.items ??
    payload?.categories ??
    payload;

  if (Array.isArray(raw)) {
    return raw;
  }

  if (Array.isArray(raw?.data)) {
    return raw.data;
  }

  return [];
}

function getItemId(item) {
  return item?.id ?? item?.item_id ?? item?.itemId ?? null;
}

function getCategoryId(category) {
  return category?.id ?? category?.category_id ?? category?.categoryId ?? null;
}

function normalizeSearchText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function formatRupiah(value) {
  const numberValue = Number(value || 0);

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(numberValue);
}

export default function ItemsPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [itemSearch, setItemSearch] = useState('');

  const [user, setUser] = useState({
    name: '',
    email: '',
    role: '',
  });

  const [form, setForm] = useState({
    code: '',
    name: '',
    category_id: '',
    unit: '',
    stock: '',
    min_stock: '',
    price: '',
    description: '',
  });

  const [editingId, setEditingId] = useState(null);

  const [editingForm, setEditingForm] = useState({
    code: '',
    name: '',
    category_id: '',
    unit: '',
    stock: '',
    min_stock: '',
    price: '',
    description: '',
  });

  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 1;

  const filteredItems = items.filter((item) => {
    const keyword = normalizeSearchText(itemSearch);

    if (!keyword) {
      return true;
    }

    const itemId = getItemId(item);

    const foundCategory = categories.find(
      (category) => String(getCategoryId(category)) === String(item?.category_id)
    );

    const categoryName = item?.category?.name || foundCategory?.name || '';
    const categoryCode = item?.category?.code || foundCategory?.code || '';

    const searchableText = [
      itemId,
      `id${itemId}`,
      `id:${itemId}`,
      `id ${itemId}`,
      item?.code,
      item?.name,
      categoryName,
      categoryCode,
      item?.unit,
      item?.stock,
      item?.min_stock,
      item?.price,
      item?.description,
    ]
      .map((value) => normalizeSearchText(value))
      .join('');

    return searchableText.includes(keyword);
  });

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedItems = filteredItems.slice(startIndex, endIndex);

  const shownStart = filteredItems.length === 0 ? 0 : startIndex + 1;
  const shownEnd = Math.min(endIndex, filteredItems.length);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showLogo, setShowLogo] = useState(true);

  const logoImage = '/west.png';

  const roleText = String(user.role || '').toLowerCase();
  const canManageItems = roleText === 'admin' || roleText === 'kasir';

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

  const resetForm = () => {
    setForm({
      code: '',
      name: '',
      category_id: '',
      unit: '',
      stock: '',
      min_stock: '',
      price: '',
      description: '',
    });
  };

  const resetEditingForm = () => {
    setEditingId(null);
    setEditingForm({
      code: '',
      name: '',
      category_id: '',
      unit: '',
      stock: '',
      min_stock: '',
      price: '',
      description: '',
    });
  };

  const fetchItems = async () => {
    if (!checkToken()) {
      return;
    }

    try {
      const response = await axios.get('/api/items', authConfig());
      const itemList = normalizeArrayResponse(response);

      setItems(itemList);
    } catch (err) {
      if (err?.response?.status === 401) {
        removeToken();
        navigate('/');
        return;
      }

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Gagal memuat ulang data item.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    }
  };

  const fetchPageData = async () => {
    if (!checkToken()) {
      return;
    }

    try {
      setLoading(true);

      const [itemsResponse, categoriesResponse, meResponse] = await Promise.all([
        axios.get('/api/items', authConfig()),
        axios.get('/api/categories', authConfig()),
        axios.get('/api/me', authConfig()),
      ]);

      const itemList = normalizeArrayResponse(itemsResponse);
      const categoryList = normalizeArrayResponse(categoriesResponse);

      const meRaw =
        meResponse?.data?.data ||
        meResponse?.data?.user ||
        meResponse?.data ||
        {};

      const meData = meRaw?.user || meRaw || {};

      setItems(itemList);
      setCategories(categoryList);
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

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Gagal memuat data item. Periksa koneksi backend.',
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
    const nextTotalPages = Math.max(
      1,
      Math.ceil(filteredItems.length / itemsPerPage)
    );

    if (currentPage > nextTotalPages) {
      setCurrentPage(nextTotalPages);
    }
  }, [filteredItems.length, currentPage]);

  const handleLogout = async () => {
    const token = getToken();

    try {
      if (token) {
        await axios.post(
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

  const handleInputChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleEditingInputChange = (field, value) => {
    setEditingForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSearchChange = (event) => {
    setItemSearch(event.target.value);
    setCurrentPage(1);
    resetEditingForm();
  };

  const clearSearch = () => {
    setItemSearch('');
    setCurrentPage(1);
    resetEditingForm();
  };

  const validateItemForm = (data) => {
    if (
      !String(data.code).trim() ||
      !String(data.name).trim() ||
      !data.category_id ||
      !String(data.unit).trim() ||
      data.stock === '' ||
      data.min_stock === '' ||
      data.price === ''
    ) {
      return 'Code, nama item, kategori, unit, stock, min stock, dan price wajib diisi.';
    }

    if (Number(data.stock) < 0) {
      return 'Stock tidak boleh kurang dari 0.';
    }

    if (Number(data.min_stock) < 0) {
      return 'Min stock tidak boleh kurang dari 0.';
    }

    if (Number(data.price) < 0) {
      return 'Price tidak boleh kurang dari 0.';
    }

    return '';
  };

  const getValidationMessage = (err, fallbackMessage) => {
    const validationErrors = err?.response?.data?.errors;
    const firstValidationError = validationErrors
      ? Object.values(validationErrors)?.[0]?.[0]
      : null;

    return firstValidationError || err?.response?.data?.message || fallbackMessage;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!checkToken()) {
      return;
    }

    if (!canManageItems) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Role kamu belum diizinkan untuk mengelola item.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const validationMessage = validateItemForm(form);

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
        '/api/items',
        {
          code: form.code.trim(),
          name: form.name.trim(),
          category_id: Number(form.category_id),
          unit: form.unit.trim(),
          stock: Number(form.stock),
          min_stock: Number(form.min_stock),
          price: Number(form.price),
          description: form.description.trim() || null,
        },
        authConfig()
      );

      resetForm();
      setCurrentPage(1);

      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Item berhasil ditambahkan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });

      await fetchItems();
    } catch (err) {
      if (err?.response?.status === 401) {
        removeToken();
        navigate('/');
        return;
      }

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: getValidationMessage(err, 'Gagal menambahkan item.'),
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (item) => {
    const itemId = getItemId(item);

    if (!itemId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID item tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    setEditingId(itemId);
    setEditingForm({
      code: item?.code ?? '',
      name: item?.name ?? '',
      category_id: item?.category_id ? String(item.category_id) : '',
      unit: item?.unit ?? '',
      stock: item?.stock ?? '',
      min_stock: item?.min_stock ?? '',
      price: item?.price ?? '',
      description: item?.description ?? '',
    });
  };

  const cancelEdit = () => {
    resetEditingForm();
  };

  const saveEdit = async (item) => {
    if (!checkToken()) {
      return;
    }

    if (!canManageItems) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Role kamu belum diizinkan untuk mengelola item.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const itemId = getItemId(item);

    if (!itemId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID item tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const validationMessage = validateItemForm(editingForm);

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
        `/api/items/${itemId}`,
        {
          code: editingForm.code.trim(),
          name: editingForm.name.trim(),
          category_id: Number(editingForm.category_id),
          unit: editingForm.unit.trim(),
          stock: Number(editingForm.stock),
          min_stock: Number(editingForm.min_stock),
          price: Number(editingForm.price),
          description: editingForm.description.trim() || null,
        },
        authConfig()
      );

      resetEditingForm();

      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Item berhasil diupdate.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });

      await fetchItems();
    } catch (err) {
      if (err?.response?.status === 401) {
        removeToken();
        navigate('/');
        return;
      }

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: getValidationMessage(err, 'Gagal mengupdate item.'),
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item) => {
    if (!checkToken()) {
      return;
    }

    if (!canManageItems) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Role kamu belum diizinkan untuk mengelola item.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const itemId = getItemId(item);

    if (!itemId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID item tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Apakah Anda yakin?',
      text: `Yakin mau hapus item "${item?.name || '-'}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#2e4053',
      confirmButtonText: 'Ya, hapus!',
      cancelButtonText: 'Batal',
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      setSubmitting(true);

      await axios.delete(`/api/items/${itemId}`, authConfig());

      if (String(editingId) === String(itemId)) {
        resetEditingForm();
      }

      Swal.fire({
        icon: 'success',
        title: 'Terhapus!',
        text: 'Item berhasil dihapus.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
        timer: 2000,
        showConfirmButton: false,
      });

      await fetchItems();
    } catch (err) {
      if (err?.response?.status === 401) {
        removeToken();
        navigate('/');
        return;
      }

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: getValidationMessage(err, 'Gagal menghapus item. Pastikan item tidak sedang dipakai transaksi.'),
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getCategoryName = (item) => {
    if (item?.category?.name) {
      return item.category.name;
    }

    const found = categories.find(
      (category) => String(getCategoryId(category)) === String(item?.category_id)
    );

    return found?.name || '-';
  };

  const goToPreviousPage = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
    resetEditingForm();
  };

  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
    resetEditingForm();
  };

  const goToPage = (pageNumber) => {
    setCurrentPage(pageNumber);
    resetEditingForm();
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

        .items-page {
          width: 100%;
          min-height: 100vh;
          background: #d9dee4;
          padding: 20px;
        }

        .items-card {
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

        /* ========== STYLE UNTUK LOADING BOX (SAMA KAYAK CATEGORIES) ========== */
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
        /* ================================================================ */

        .items-content {
          display: grid;
          grid-template-columns: 390px minmax(0, 1fr);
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

        .item-form {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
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
        .form-textarea:focus,
        .search-input:focus {
          border-color: #5f86a1;
          box-shadow: 0 0 0 3px rgba(95, 134, 161, 0.18);
        }

        .form-input::placeholder,
        .form-textarea::placeholder {
          color: rgba(45, 58, 73, 0.48);
        }

        .submit-button,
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

        .edit-button,
        .save-button,
        .pagination-button,
        .page-number-button {
          background: #2e4053;
        }

        .delete-button {
          background: #9b3f3f;
        }

        .cancel-button {
          background: #6f7b87;
        }

        .submit-button:hover,
        .edit-button:hover,
        .delete-button:hover,
        .save-button:hover,
        .cancel-button:hover,
        .pagination-button:hover,
        .page-number-button:hover {
          transform: translateY(-1px);
        }

        .submit-button:active,
        .edit-button:active,
        .delete-button:active,
        .save-button:active,
        .cancel-button:active,
        .pagination-button:active,
        .page-number-button:active {
          transform: translateY(0);
          opacity: 0.85;
        }

        .submit-button:disabled,
        .edit-button:disabled,
        .delete-button:disabled,
        .save-button:disabled,
        .cancel-button:disabled,
        .pagination-button:disabled,
        .page-number-button:disabled,
        .form-input:disabled,
        .form-select:disabled,
        .form-textarea:disabled {
          cursor: not-allowed;
          opacity: 0.65;
          transform: none;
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

        .item-display {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .item-heading {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          text-align: center;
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

        .stock-safe {
          background: #d9e8df;
        }

        .item-actions {
          display: flex;
          gap: 12px;
          justify-content: center;
          align-items: center;
          flex-wrap: wrap;
          margin-top: 4px;
        }

        .edit-button,
        .delete-button,
        .save-button,
        .cancel-button {
          min-width: 100px;
          min-height: 38px;
          padding: 8px 16px;
        }

        .edit-form {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .edit-actions {
          display: flex;
          gap: 10px;
          justify-content: center;
          flex-wrap: wrap;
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
          .items-card {
            padding: 18px 24px 30px;
          }

          .page-header {
            grid-template-columns: minmax(0, 1fr) 340px;
            gap: 22px;
          }

          .items-content {
            grid-template-columns: 360px minmax(0, 1fr);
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

          .items-content {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 700px) {
          .items-page {
            padding: 14px;
          }

          .items-card {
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
          .item-info-grid {
            grid-template-columns: 1fr;
          }

          .wide-field,
          .info-box.full-box {
            grid-column: auto;
          }

          .item-name {
            font-size: 18px;
          }

          .edit-button,
          .delete-button,
          .save-button,
          .cancel-button {
            flex: 1;
          }

          .pagination-controls {
            width: 100%;
          }

          .pagination-button {
            flex: 1;
          }
        }

        @media (max-width: 420px) {
          .items-page {
            padding: 10px;
          }

          .items-card {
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
            padding: 14px;
          }

          .info-box {
            min-height: 58px;
            padding: 10px 12px;
          }
        }
      `}</style>

      <div className="items-page">
        <div className="items-card">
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
                className={`nav-link ${item.path === '/items' ? 'active' : ''}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <h1 className="page-title">Kelola Item Obat</h1>
          <p className="page-subtitle">
            Tambah, ubah, hapus, dan pantau data item obat beserta stoknya.
          </p>

          {loading ? (
            <div className="status-box loading-box">Memuat data item...</div>
          ) : (
            <div className="items-content">
              <div className="form-panel">
                <h2 className="panel-title">Tambah Item</h2>
                <p className="panel-subtitle">
                  Isi data item obat. Code, nama, kategori, unit, stock, min
                  stock, dan price wajib diisi.
                </p>

                <form className="item-form" onSubmit={handleSubmit}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="code" className="form-label">
                        Code
                      </label>
                      <input
                        id="code"
                        type="text"
                        className="form-input"
                        placeholder="Contoh: OBT001"
                        value={form.code}
                        onChange={(event) =>
                          handleInputChange('code', event.target.value)
                        }
                        disabled={!canManageItems || submitting}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="name" className="form-label">
                        Nama Item
                      </label>
                      <input
                        id="name"
                        type="text"
                        className="form-input"
                        placeholder="Contoh: Paracetamol"
                        value={form.name}
                        onChange={(event) =>
                          handleInputChange('name', event.target.value)
                        }
                        disabled={!canManageItems || submitting}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="category_id" className="form-label">
                        Kategori
                      </label>
                      <select
                        id="category_id"
                        className="form-select"
                        value={form.category_id}
                        onChange={(event) =>
                          handleInputChange('category_id', event.target.value)
                        }
                        disabled={!canManageItems || submitting}
                      >
                        <option value="">Pilih kategori</option>
                        {categories.map((category, index) => {
                          const categoryId = getCategoryId(category);

                          return (
                            <option
                              key={categoryId || category?.name || index}
                              value={categoryId || ''}
                            >
                              {category?.code
                                ? `${category.code} - ${category.name}`
                                : category?.name || 'Kategori tanpa nama'}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="unit" className="form-label">
                        Unit
                      </label>
                      <input
                        id="unit"
                        type="text"
                        className="form-input"
                        placeholder="Contoh: Strip"
                        value={form.unit}
                        onChange={(event) =>
                          handleInputChange('unit', event.target.value)
                        }
                        disabled={!canManageItems || submitting}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="stock" className="form-label">
                        Stock
                      </label>
                      <input
                        id="stock"
                        type="number"
                        min="0"
                        className="form-input"
                        placeholder="0"
                        value={form.stock}
                        onChange={(event) =>
                          handleInputChange('stock', event.target.value)
                        }
                        disabled={!canManageItems || submitting}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="min_stock" className="form-label">
                        Min Stock
                      </label>
                      <input
                        id="min_stock"
                        type="number"
                        min="0"
                        className="form-input"
                        placeholder="0"
                        value={form.min_stock}
                        onChange={(event) =>
                          handleInputChange('min_stock', event.target.value)
                        }
                        disabled={!canManageItems || submitting}
                      />
                    </div>

                    <div className="form-group wide-field">
                      <label htmlFor="price" className="form-label">
                        Price
                      </label>
                      <input
                        id="price"
                        type="number"
                        min="0"
                        className="form-input"
                        placeholder="Contoh: 10000"
                        value={form.price}
                        onChange={(event) =>
                          handleInputChange('price', event.target.value)
                        }
                        disabled={!canManageItems || submitting}
                      />
                    </div>

                    <div className="form-group wide-field">
                      <label htmlFor="description" className="form-label">
                        Description
                      </label>
                      <textarea
                        id="description"
                        className="form-textarea"
                        placeholder="Masukkan deskripsi item"
                        value={form.description}
                        onChange={(event) =>
                          handleInputChange('description', event.target.value)
                        }
                        disabled={!canManageItems || submitting}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="submit-button"
                    disabled={!canManageItems || submitting}
                  >
                    {submitting ? 'MENYIMPAN...' : 'TAMBAH ITEM'}
                  </button>
                </form>

                <p className="permission-note">
                  {canManageItems
                    ? 'Role admin dan kasir bisa menambah, mengubah, dan menghapus item.'
                    : 'Role kamu saat ini belum diizinkan untuk mengelola item.'}
                </p>
              </div>

              <div className="list-panel">
                <h2 className="panel-title">Daftar Item</h2>
                <p className="panel-subtitle">
                  Total item terdaftar: {items.length}
                </p>

                <div className="search-wrapper">
                  <label className="search-label" htmlFor="item-search">
                    Search Item
                  </label>

                  <div className="search-row">
                    <input
                      id="item-search"
                      type="text"
                      className="search-input"
                      placeholder="Cari ID, code, nama, kategori, unit, stok, harga..."
                      value={itemSearch}
                      onChange={handleSearchChange}
                    />

                    <button
                      type="button"
                      className="clear-search-button"
                      onClick={clearSearch}
                      disabled={!itemSearch.trim()}
                    >
                      RESET
                    </button>
                  </div>

                  <p className="search-result-text">
                    {itemSearch.trim()
                      ? `Hasil pencarian: ${filteredItems.length} dari ${items.length} item`
                      : 'Ketik keyword untuk mencari item yang sudah ada.'}
                  </p>
                </div>

                {filteredItems.length > 0 ? (
                  <>
                    <div className="item-list">
                      {paginatedItems.map((item, index) => {
                        const itemId = getItemId(item);
                        const isEditing = String(editingId) === String(itemId);
                        const isLowStock =
                          Number(item?.stock ?? 0) <= Number(item?.min_stock ?? 0);

                        return (
                          <div
                            key={itemId || item?.code || index}
                            className="item-card"
                          >
                            {isEditing ? (
                              <div className="edit-form">
                                <div className="form-grid">
                                  <div className="form-group">
                                    <label className="form-label">Code</label>
                                    <input
                                      type="text"
                                      className="form-input"
                                      value={editingForm.code}
                                      onChange={(event) =>
                                        handleEditingInputChange(
                                          'code',
                                          event.target.value
                                        )
                                      }
                                      disabled={submitting}
                                    />
                                  </div>

                                  <div className="form-group">
                                    <label className="form-label">Nama Item</label>
                                    <input
                                      type="text"
                                      className="form-input"
                                      value={editingForm.name}
                                      onChange={(event) =>
                                        handleEditingInputChange(
                                          'name',
                                          event.target.value
                                        )
                                      }
                                      disabled={submitting}
                                    />
                                  </div>

                                  <div className="form-group">
                                    <label className="form-label">Kategori</label>
                                    <select
                                      className="form-select"
                                      value={editingForm.category_id}
                                      onChange={(event) =>
                                        handleEditingInputChange(
                                          'category_id',
                                          event.target.value
                                        )
                                      }
                                      disabled={submitting}
                                    >
                                      <option value="">Pilih kategori</option>
                                      {categories.map((category, categoryIndex) => {
                                        const categoryId = getCategoryId(category);

                                        return (
                                          <option
                                            key={
                                              categoryId ||
                                              category?.name ||
                                              categoryIndex
                                            }
                                            value={categoryId || ''}
                                          >
                                            {category?.code
                                              ? `${category.code} - ${category.name}`
                                              : category?.name ||
                                                'Kategori tanpa nama'}
                                          </option>
                                        );
                                      })}
                                    </select>
                                  </div>

                                  <div className="form-group">
                                    <label className="form-label">Unit</label>
                                    <input
                                      type="text"
                                      className="form-input"
                                      value={editingForm.unit}
                                      onChange={(event) =>
                                        handleEditingInputChange(
                                          'unit',
                                          event.target.value
                                        )
                                      }
                                      disabled={submitting}
                                    />
                                  </div>

                                  <div className="form-group">
                                    <label className="form-label">Stock</label>
                                    <input
                                      type="number"
                                      min="0"
                                      className="form-input"
                                      value={editingForm.stock}
                                      onChange={(event) =>
                                        handleEditingInputChange(
                                          'stock',
                                          event.target.value
                                        )
                                      }
                                      disabled={submitting}
                                    />
                                  </div>

                                  <div className="form-group">
                                    <label className="form-label">Min Stock</label>
                                    <input
                                      type="number"
                                      min="0"
                                      className="form-input"
                                      value={editingForm.min_stock}
                                      onChange={(event) =>
                                        handleEditingInputChange(
                                          'min_stock',
                                          event.target.value
                                        )
                                      }
                                      disabled={submitting}
                                    />
                                  </div>

                                  <div className="form-group wide-field">
                                    <label className="form-label">Price</label>
                                    <input
                                      type="number"
                                      min="0"
                                      className="form-input"
                                      value={editingForm.price}
                                      onChange={(event) =>
                                        handleEditingInputChange(
                                          'price',
                                          event.target.value
                                        )
                                      }
                                      disabled={submitting}
                                    />
                                  </div>

                                  <div className="form-group wide-field">
                                    <label className="form-label">Description</label>
                                    <textarea
                                      className="form-textarea"
                                      value={editingForm.description}
                                      onChange={(event) =>
                                        handleEditingInputChange(
                                          'description',
                                          event.target.value
                                        )
                                      }
                                      disabled={submitting}
                                    />
                                  </div>
                                </div>

                                <div className="edit-actions">
                                  <button
                                    type="button"
                                    className="save-button"
                                    onClick={() => saveEdit(item)}
                                    disabled={submitting}
                                  >
                                    SIMPAN
                                  </button>

                                  <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={cancelEdit}
                                    disabled={submitting}
                                  >
                                    BATAL
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="item-display">
                                <div className="item-heading">
                                  <h3 className="item-name">
                                    {item?.name || 'Item tanpa nama'}
                                  </h3>
                                  <span className="item-code">
                                    ID: {itemId || '-'} | Code: {item?.code || '-'}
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

                                  <div
                                    className={`info-box ${
                                      isLowStock ? 'stock-warning' : 'stock-safe'
                                    }`}
                                  >
                                    <span className="info-label">Stock</span>
                                    <span className="info-value">
                                      {item?.stock ?? 0}
                                    </span>
                                  </div>

                                  <div className="info-box">
                                    <span className="info-label">Min Stock</span>
                                    <span className="info-value">
                                      {item?.min_stock ?? 0}
                                    </span>
                                  </div>

                                  <div className="info-box full-box">
                                    <span className="info-label">Price</span>
                                    <span className="info-value">
                                      {formatRupiah(item?.price ?? 0)}
                                    </span>
                                  </div>

                                  <div className="info-box full-box">
                                    <span className="info-label">Description</span>
                                    <span className="info-value">
                                      {item?.description || '-'}
                                    </span>
                                  </div>
                                </div>

                                {canManageItems ? (
                                  <div className="item-actions">
                                    <button
                                      type="button"
                                      className="edit-button"
                                      onClick={() => startEdit(item)}
                                      disabled={submitting}
                                    >
                                      EDIT
                                    </button>

                                    <button
                                      type="button"
                                      className="delete-button"
                                      onClick={() => handleDelete(item)}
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
                        Menampilkan {shownStart}-{shownEnd} dari{' '}
                        {filteredItems.length} item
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
                    {itemSearch.trim()
                      ? 'Item tidak ditemukan. Coba cari dengan ID, code, nama, kategori, atau keyword lain.'
                      : 'Belum ada data item. Tambahkan item baru lewat form di sebelah kiri.'}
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