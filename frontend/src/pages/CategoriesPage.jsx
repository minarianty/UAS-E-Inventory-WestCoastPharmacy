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

function getCategoryId(category) {
  return category?.id ?? category?.category_id ?? category?.categoryId ?? null;
}

function normalizeArrayResponse(response) {
  const raw = response?.data?.data || response?.data?.categories || response?.data;

  if (Array.isArray(raw)) {
    return raw;
  }

  if (Array.isArray(raw?.data)) {
    return raw.data;
  }

  return [];
}

export default function CategoriesPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState({
    name: '',
    email: '',
    role: '',
  });

  const [categories, setCategories] = useState([]);
  const [categorySearch, setCategorySearch] = useState('');

  const [formData, setFormData] = useState({
    code: '',
    name: '',
  });

  const [editingId, setEditingId] = useState(null);
  const [editingForm, setEditingForm] = useState({
    code: '',
    name: '',
  });

  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 2;

  const filteredCategories = categories.filter((category) => {
    const keyword = categorySearch.trim().toLowerCase();

    if (!keyword) {
      return true;
    }

    const categoryId = String(getCategoryId(category) || '').toLowerCase();
    const categoryCode = String(category?.code || '').toLowerCase();
    const categoryName = String(category?.name || '').toLowerCase();

    return (
      categoryId.includes(keyword) ||
      categoryCode.includes(keyword) ||
      categoryName.includes(keyword)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedCategories = filteredCategories.slice(startIndex, endIndex);

  const shownStart = filteredCategories.length === 0 ? 0 : startIndex + 1;
  const shownEnd = Math.min(endIndex, filteredCategories.length);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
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

  const checkToken = () => {
    const token = getToken();

    if (!token) {
      navigate('/');
      return false;
    }

    return true;
  };

  const fetchCategories = async () => {
    if (!checkToken()) {
      return;
    }

    const response = await axios.get('/api/categories', authConfig());
    const categoryList = normalizeArrayResponse(response);

    setCategories(categoryList);
  };

  const fetchPageData = async () => {
    if (!checkToken()) {
      return;
    }

    try {
      setLoading(true);

      const [categoriesResponse, meResponse] = await Promise.all([
        axios.get('/api/categories', authConfig()),
        axios.get('/api/me', authConfig()),
      ]);

      const categoryList = normalizeArrayResponse(categoriesResponse);

      const meRaw =
        meResponse?.data?.data ||
        meResponse?.data?.user ||
        meResponse?.data ||
        {};

      const meData = meRaw?.user || meRaw || {};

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
        text: 'Gagal memuat data kategori. Periksa koneksi backend.',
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
      Math.ceil(filteredCategories.length / itemsPerPage)
    );

    if (currentPage > nextTotalPages) {
      setCurrentPage(nextTotalPages);
    }
  }, [filteredCategories.length, currentPage]);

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

  const handleAddSubmit = async (event) => {
    event.preventDefault();

    if (!checkToken()) {
      return;
    }

    if (!formData.name.trim()) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Nama kategori wajib diisi.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    try {
      setSubmitting(true);

      await axios.post(
        '/api/categories',
        {
          code: formData.code.trim() || null,
          name: formData.name.trim(),
        },
        authConfig()
      );

      setFormData({
        code: '',
        name: '',
      });

      setCurrentPage(1);

      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Kategori berhasil ditambahkan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });

      await fetchCategories();
    } catch (err) {
      if (err?.response?.status === 401) {
        removeToken();
        navigate('/');
        return;
      }

      const validationErrors = err?.response?.data?.errors;
      const firstValidationError = validationErrors
        ? Object.values(validationErrors)?.[0]?.[0]
        : null;

      const message =
        firstValidationError ||
        err?.response?.data?.message ||
        'Gagal menambahkan kategori. Periksa data yang kamu input.';

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: message,
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (category) => {
    const categoryId = getCategoryId(category);

    if (!categoryId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID kategori tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    setEditingId(categoryId);
    setEditingForm({
      code: category?.code ?? '',
      name: category?.name ?? '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingForm({
      code: '',
      name: '',
    });
  };

  const handleSearchChange = (event) => {
    setCategorySearch(event.target.value);
    setCurrentPage(1);
    setEditingId(null);
    setEditingForm({
      code: '',
      name: '',
    });
  };

  const clearSearch = () => {
    setCategorySearch('');
    setCurrentPage(1);
    setEditingId(null);
    setEditingForm({
      code: '',
      name: '',
    });
  };

  const handleUpdate = async (category) => {
    if (!checkToken()) {
      return;
    }

    const categoryId = getCategoryId(category);

    if (!categoryId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID kategori tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    if (!editingForm.name.trim()) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Nama kategori wajib diisi.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    try {
      setSubmitting(true);

      await axios.put(
        `/api/categories/${categoryId}`,
        {
          code: editingForm.code.trim() || null,
          name: editingForm.name.trim(),
        },
        authConfig()
      );

      setEditingId(null);
      setEditingForm({
        code: '',
        name: '',
      });

      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Kategori berhasil diupdate.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      
      await fetchCategories();
    } catch (err) {
      if (err?.response?.status === 401) {
        removeToken();
        navigate('/');
        return;
      }

      const validationErrors = err?.response?.data?.errors;
      const firstValidationError = validationErrors
        ? Object.values(validationErrors)?.[0]?.[0]
        : null;

      const message =
        firstValidationError ||
        err?.response?.data?.message ||
        'Gagal mengupdate kategori. Periksa data yang kamu input.';

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: message,
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (category) => {
    if (!checkToken()) {
      return;
    }

    const categoryId = getCategoryId(category);

    if (!categoryId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID kategori tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Apakah Anda yakin?',
      text: `Yakin mau hapus kategori "${category?.name || '-'}"?`,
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

      await axios.delete(`/api/categories/${categoryId}`, authConfig());

      if (String(editingId) === String(categoryId)) {
        cancelEdit();
      }

      Swal.fire({
        icon: 'success',
        title: 'Terhapus!',
        text: 'Kategori berhasil dihapus.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
        timer: 2000,
        showConfirmButton: false,
      });

      await fetchCategories();
    } catch (err) {
      if (err?.response?.status === 401) {
        removeToken();
        navigate('/');
        return;
      }

      const message =
        err?.response?.data?.message ||
        'Gagal menghapus kategori. Pastikan kategori tidak sedang dipakai item.';

      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: message,
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const goToPreviousPage = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
    cancelEdit();
  };

  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
    cancelEdit();
  };

  const goToPage = (pageNumber) => {
    setCurrentPage(pageNumber);
    cancelEdit();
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

        .categories-page {
          width: 100%;
          min-height: 100vh;
          background: #d9dee4;
          padding: 20px;
        }

        .categories-card {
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

        .categories-content {
          display: grid;
          grid-template-columns: 360px minmax(0, 1fr);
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

        .category-form {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .form-label {
          color: #2d3a49;
          font-size: 13px;
          font-weight: 800;
        }

        .form-input {
          width: 100%;
          min-height: 42px;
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

        .form-input:focus {
          border-color: #5f86a1;
          box-shadow: 0 0 0 3px rgba(95, 134, 161, 0.18);
        }

        .form-input::placeholder {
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
        .page-number-button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
          transform: none;
        }

        .category-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .category-item {
          width: 100%;
          background: #8f99a3;
          border-radius: 12px;
          padding: 14px;
          box-shadow: 0 4px 7px rgba(31, 45, 58, 0.20);
        }

        .category-display {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 16px;
          align-items: center;
        }

        .category-data {
          min-width: 0;
        }

        .category-name {
          margin: 0 0 8px;
          color: #2d3a49;
          font-size: 16px;
          font-weight: 900;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }

        .category-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .meta-pill {
          display: inline-flex;
          align-items: center;
          min-height: 26px;
          background: rgba(231, 237, 243, 0.78);
          border-radius: 999px;
          color: #2d3a49;
          font-size: 11px;
          font-weight: 800;
          padding: 5px 10px;
          overflow-wrap: anywhere;
        }

        .category-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: flex-end;
        }

        .edit-button,
        .delete-button,
        .save-button,
        .cancel-button {
          min-width: 76px;
          min-height: 32px;
          padding: 7px 12px;
        }

        .edit-form {
          display: grid;
          grid-template-columns: 150px minmax(0, 1fr) auto;
          gap: 10px;
          align-items: end;
        }

        .edit-actions {
          display: flex;
          gap: 8px;
          justify-content: flex-end;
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
          .categories-card {
            padding: 18px 24px 30px;
          }

          .page-header {
            grid-template-columns: minmax(0, 1fr) 340px;
            gap: 22px;
          }

          .categories-content {
            grid-template-columns: 330px minmax(0, 1fr);
            gap: 22px;
          }

          .edit-form {
            grid-template-columns: 1fr 1fr;
          }

          .edit-actions {
            grid-column: 1 / -1;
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

          .categories-content {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 700px) {
          .categories-page {
            padding: 14px;
          }

          .categories-card {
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

          .category-display {
            grid-template-columns: 1fr;
          }

          .category-actions {
            justify-content: stretch;
          }

          .edit-button,
          .delete-button,
          .save-button,
          .cancel-button {
            flex: 1;
          }

          .edit-form {
            grid-template-columns: 1fr;
          }

          .edit-actions {
            justify-content: stretch;
          }

          .pagination-button {
            flex: 1;
          }

          .pagination-controls {
            width: 100%;
          }
        }

        @media (max-width: 420px) {
          .categories-page {
            padding: 10px;
          }

          .categories-card {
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

          .category-meta {
            flex-direction: column;
          }

          .meta-pill {
            width: 100%;
            justify-content: center;
          }
        }
      `}</style>

      <div className="categories-page">
        <div className="categories-card">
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
                className={`nav-link ${
                  item.path === '/categories' ? 'active' : ''
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <h1 className="page-title">Kelola Kategori</h1>
          <p className="page-subtitle">
            Tambah, ubah, dan hapus kategori obat. ID asli database hanya
            ditampilkan, yang diedit adalah kode dan nama kategori.
          </p>

          {loading ? (
            <div className="status-box loading-box">Memuat data kategori...</div>
          ) : (
            <div className="categories-content">
              {/* ... konten form dan daftar kategori ... */}
              <div className="form-panel">
                <h2 className="panel-title">Tambah Kategori</h2>
                <p className="panel-subtitle">
                  Masukkan kode kategori jika ada. Nama kategori wajib diisi.
                </p>

                <form className="category-form" onSubmit={handleAddSubmit}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="category-code">
                      Kode Kategori
                    </label>
                    <input
                      id="category-code"
                      type="text"
                      className="form-input"
                      placeholder="Contoh: KT001"
                      value={formData.code}
                      onChange={(event) =>
                        setFormData((prev) => ({
                          ...prev,
                          code: event.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="category-name">
                      Nama Kategori
                    </label>
                    <input
                      id="category-name"
                      type="text"
                      className="form-input"
                      placeholder="Contoh: Obat Batuk"
                      value={formData.name}
                      onChange={(event) =>
                        setFormData((prev) => ({
                          ...prev,
                          name: event.target.value,
                        }))
                      }
                    />
                  </div>

                  <button
                    type="submit"
                    className="submit-button"
                    disabled={submitting}
                  >
                    {submitting ? 'MENYIMPAN...' : 'TAMBAH KATEGORI'}
                  </button>
                </form>
              </div>

              <div className="list-panel">
                <h2 className="panel-title">Daftar Kategori</h2>
                <p className="panel-subtitle">
                  Total kategori terdaftar: {categories.length}
                </p>

                <div className="search-wrapper">
                  <label className="search-label" htmlFor="category-search">
                    Search Kategori
                  </label>

                  <div className="search-row">
                    <input
                      id="category-search"
                      type="text"
                      className="search-input"
                      placeholder="Cari nama, kode, atau ID kategori..."
                      value={categorySearch}
                      onChange={handleSearchChange}
                    />

                    <button
                      type="button"
                      className="clear-search-button"
                      onClick={clearSearch}
                      disabled={!categorySearch.trim()}
                    >
                      RESET
                    </button>
                  </div>

                  <p className="search-result-text">
                    {categorySearch.trim()
                      ? `Hasil pencarian: ${filteredCategories.length} dari ${categories.length} kategori`
                      : 'Ketik keyword untuk mencari kategori yang sudah ada.'}
                  </p>
                </div>

                {filteredCategories.length > 0 ? (
                  <>
                    <div className="category-list">
                      {paginatedCategories.map((category, index) => {
                        const categoryId = getCategoryId(category);
                        const isEditing =
                          String(editingId) === String(categoryId);

                        return (
                          <div
                            key={categoryId || category?.code || index}
                            className="category-item"
                          >
                            {isEditing ? (
                              <div className="edit-form">
                                <div className="form-group">
                                  <label className="form-label">
                                    Kode Kategori
                                  </label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={editingForm.code}
                                    onChange={(event) =>
                                      setEditingForm((prev) => ({
                                        ...prev,
                                        code: event.target.value,
                                      }))
                                    }
                                  />
                                </div>

                                <div className="form-group">
                                  <label className="form-label">
                                    Nama Kategori
                                  </label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={editingForm.name}
                                    onChange={(event) =>
                                      setEditingForm((prev) => ({
                                        ...prev,
                                        name: event.target.value,
                                      }))
                                    }
                                  />
                                </div>

                                <div className="edit-actions">
                                  <button
                                    type="button"
                                    className="save-button"
                                    disabled={submitting}
                                    onClick={() => handleUpdate(category)}
                                  >
                                    SIMPAN
                                  </button>

                                  <button
                                    type="button"
                                    className="cancel-button"
                                    disabled={submitting}
                                    onClick={cancelEdit}
                                  >
                                    BATAL
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="category-display">
                                <div className="category-data">
                                  <h3 className="category-name">
                                    {category?.name || 'Kategori tanpa nama'}
                                  </h3>

                                  <div className="category-meta">
                                    <span className="meta-pill">
                                      ID: {categoryId || '-'}
                                    </span>
                                    <span className="meta-pill">
                                      Kode: {category?.code || '-'}
                                    </span>
                                  </div>
                                </div>

                                <div className="category-actions">
                                  <button
                                    type="button"
                                    className="edit-button"
                                    disabled={submitting}
                                    onClick={() => startEdit(category)}
                                  >
                                    EDIT
                                  </button>

                                  <button
                                    type="button"
                                    className="delete-button"
                                    disabled={submitting}
                                    onClick={() => handleDelete(category)}
                                  >
                                    HAPUS
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="pagination-wrapper">
                      <p className="pagination-info">
                        Menampilkan {shownStart}-{shownEnd} dari{' '}
                        {filteredCategories.length} kategori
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
                    {categorySearch.trim()
                      ? 'Kategori tidak ditemukan. Coba cari dengan keyword lain.'
                      : 'Belum ada kategori. Tambahkan kategori baru lewat form di sebelah kiri.'}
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