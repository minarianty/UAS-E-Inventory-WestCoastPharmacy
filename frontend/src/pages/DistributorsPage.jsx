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

function getDistributorId(distributor) {
  return (
    distributor?.id ??
    distributor?.distributor_id ??
    distributor?.distributorId ??
    null
  );
}

function normalizeArrayResponse(response) {
  const raw =
    response?.data?.data || response?.data?.distributors || response?.data;

  if (Array.isArray(raw)) {
    return raw;
  }

  if (Array.isArray(raw?.data)) {
    return raw.data;
  }

  return [];
}

function normalizeSearchText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export default function DistributorsPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState({
    name: '',
    email: '',
    role: '',
  });

  const [distributors, setDistributors] = useState([]);
  const [distributorSearch, setDistributorSearch] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
  });

  const [editingId, setEditingId] = useState(null);

  const [editingForm, setEditingForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
  });

  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 1;

  const filteredDistributors = distributors.filter((distributor) => {
    const keyword = normalizeSearchText(distributorSearch);

    if (!keyword) {
      return true;
    }

    const distributorId = getDistributorId(distributor);

    const searchableText = [
      distributorId,
      `id${distributorId}`,
      `id:${distributorId}`,
      `id ${distributorId}`,
      distributor?.name,
      distributor?.phone,
      distributor?.email,
      distributor?.address,
    ]
      .map((value) => normalizeSearchText(value))
      .join('');

    return searchableText.includes(keyword);
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDistributors.length / itemsPerPage)
  );

  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedDistributors = filteredDistributors.slice(startIndex, endIndex);

  const shownStart = filteredDistributors.length === 0 ? 0 : startIndex + 1;
  const shownEnd = Math.min(endIndex, filteredDistributors.length);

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

  const fetchDistributors = async () => {
    if (!checkToken()) {
      return;
    }

    const response = await axios.get('/api/distributors', authConfig());
    const distributorList = normalizeArrayResponse(response);

    setDistributors(distributorList);
  };

  const fetchPageData = async () => {
    if (!checkToken()) {
      return;
    }

    try {
      setLoading(true);

      const [distributorsResponse, meResponse] = await Promise.all([
        axios.get('/api/distributors', authConfig()),
        axios.get('/api/me', authConfig()),
      ]);

      const distributorList = normalizeArrayResponse(distributorsResponse);

      const meRaw =
        meResponse?.data?.data ||
        meResponse?.data?.user ||
        meResponse?.data ||
        {};

      const meData = meRaw?.user || meRaw || {};

      setDistributors(distributorList);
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
        text: 'Gagal memuat data distributor. Periksa koneksi backend.',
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
      Math.ceil(filteredDistributors.length / itemsPerPage)
    );

    if (currentPage > nextTotalPages) {
      setCurrentPage(nextTotalPages);
    }
  }, [filteredDistributors.length, currentPage]);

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
    setFormData((prev) => ({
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

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      address: '',
    });
  };

  const resetEditingForm = () => {
    setEditingId(null);
    setEditingForm({
      name: '',
      phone: '',
      email: '',
      address: '',
    });
  };

  const handleSearchChange = (event) => {
    setDistributorSearch(event.target.value);
    setCurrentPage(1);
    resetEditingForm();
  };

  const clearSearch = () => {
    setDistributorSearch('');
    setCurrentPage(1);
    resetEditingForm();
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
        text: 'Nama distributor wajib diisi.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    try {
      setSubmitting(true);

      await axios.post(
        '/api/distributors',
        {
          name: formData.name.trim(),
          phone: formData.phone.trim() || null,
          email: formData.email.trim() || null,
          address: formData.address.trim() || null,
        },
        authConfig()
      );

      resetForm();
      setCurrentPage(1);

      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Distributor berhasil ditambahkan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });

      await fetchDistributors();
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
        'Gagal menambahkan distributor. Periksa data yang kamu input.';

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

  const startEdit = (distributor) => {
    const distributorId = getDistributorId(distributor);

    if (!distributorId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID distributor tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    setEditingId(distributorId);
    setEditingForm({
      name: distributor?.name ?? '',
      phone: distributor?.phone ?? '',
      email: distributor?.email ?? '',
      address: distributor?.address ?? '',
    });
  };

  const cancelEdit = () => {
    resetEditingForm();
  };

  const handleUpdate = async (distributor) => {
    if (!checkToken()) {
      return;
    }

    const distributorId = getDistributorId(distributor);

    if (!distributorId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID distributor tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    if (!editingForm.name.trim()) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'Nama distributor wajib diisi.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    try {
      setSubmitting(true);

      await axios.put(
        `/api/distributors/${distributorId}`,
        {
          name: editingForm.name.trim(),
          phone: editingForm.phone.trim() || null,
          email: editingForm.email.trim() || null,
          address: editingForm.address.trim() || null,
        },
        authConfig()
      );

      resetEditingForm();

      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Distributor berhasil diupdate.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });

      await fetchDistributors();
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
        'Gagal mengupdate distributor. Periksa data yang kamu input.';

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

  const handleDelete = async (distributor) => {
    if (!checkToken()) {
      return;
    }

    const distributorId = getDistributorId(distributor);

    if (!distributorId) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: 'ID distributor tidak ditemukan.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Apakah Anda yakin?',
      text: `Yakin mau hapus distributor "${distributor?.name || '-'}"?`,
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

      await axios.delete(`/api/distributors/${distributorId}`, authConfig());

      if (String(editingId) === String(distributorId)) {
        resetEditingForm();
      }

      Swal.fire({
        icon: 'success',
        title: 'Terhapus!',
        text: 'Distributor berhasil dihapus.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#2e4053',
        timer: 2000,
        showConfirmButton: false,
      });

      await fetchDistributors();
    } catch (err) {
      if (err?.response?.status === 401) {
        removeToken();
        navigate('/');
        return;
      }

      const message =
        err?.response?.data?.message ||
        'Gagal menghapus distributor. Pastikan distributor tidak sedang dipakai data lain.';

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

        .distributors-page {
          width: 100%;
          min-height: 100vh;
          background: #d9dee4;
          padding: 20px;
        }

        .distributors-card {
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

        .error-box {
          background: rgba(180, 38, 38, 0.28);
          border: 1px solid rgba(255, 255, 255, 0.22);
        }

        .success-box {
          background: rgba(45, 125, 80, 0.28);
          border: 1px solid rgba(255, 255, 255, 0.22);
        }
        /* ================================================================ */

        .distributors-content {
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

        .distributor-form {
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

        .form-input,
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

        .form-input {
          min-height: 42px;
        }

        .form-textarea {
          min-height: 92px;
          resize: vertical;
          line-height: 1.5;
        }

        .form-input:focus,
        .form-textarea:focus {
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
          background: #b4443f;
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

        .distributor-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .distributor-item {
          width: 100%;
          background: #8f99a3;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 7px rgba(31, 45, 58, 0.20);
        }

        .distributor-display {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .distributor-name {
          margin: 0 0 2px;
          color: #2d3a49;
          font-size: 21px;
          font-weight: 900;
          line-height: 1.35;
          text-align: center;
          overflow-wrap: anywhere;
        }

        .distributor-info-grid {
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

        .info-box.email-box,
        .info-box.address-box {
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

        .distributor-actions {
          display: flex;
          gap: 12px;
          justify-content: center;
          align-items: center;
          flex-wrap: wrap;
          padding-top: 4px;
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
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          align-items: end;
        }

        .edit-form .wide-field {
          grid-column: 1 / -1;
        }

        .edit-actions {
          grid-column: 1 / -1;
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
          .distributors-card {
            padding: 18px 24px 30px;
          }

          .page-header {
            grid-template-columns: minmax(0, 1fr) 340px;
            gap: 22px;
          }

          .distributors-content {
            grid-template-columns: 330px minmax(0, 1fr);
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

          .distributors-content {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 700px) {
          .distributors-page {
            padding: 14px;
          }

          .distributors-card {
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

          .distributor-name {
            font-size: 18px;
          }

          .distributor-info-grid {
            grid-template-columns: 1fr;
          }

          .info-box.email-box,
          .info-box.address-box {
            grid-column: auto;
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

          .edit-form .wide-field {
            grid-column: auto;
          }

          .edit-actions {
            grid-column: auto;
          }

          .pagination-controls {
            width: 100%;
          }

          .pagination-button {
            flex: 1;
          }
        }

        @media (max-width: 420px) {
          .distributors-page {
            padding: 10px;
          }

          .distributors-card {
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

          .distributor-item {
            padding: 14px;
          }

          .info-box {
            min-height: 58px;
            padding: 10px 12px;
          }
        }
      `}</style>

      <div className="distributors-page">
        <div className="distributors-card">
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
                  item.path === '/distributors' ? 'active' : ''
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <h1 className="page-title">Kelola Distributor</h1>
          <p className="page-subtitle">
            Tambah, ubah, dan hapus data distributor apotek.
          </p>

          {loading ? (
            <div className="status-box loading-box">
              Memuat data distributor...
            </div>
          ) : (
            <div className="distributors-content">
              <div className="form-panel">
                <h2 className="panel-title">Tambah Distributor</h2>
                <p className="panel-subtitle">
                  Nama distributor wajib diisi. Telepon, email, dan alamat bisa
                  disesuaikan dengan data distributor.
                </p>

                <form className="distributor-form" onSubmit={handleAddSubmit}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="distributor-name">
                      Nama Distributor
                    </label>
                    <input
                      id="distributor-name"
                      type="text"
                      className="form-input"
                      placeholder="Contoh: PT Farma Sehat"
                      value={formData.name}
                      onChange={(event) =>
                        handleInputChange('name', event.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="distributor-phone">
                      Telepon
                    </label>
                    <input
                      id="distributor-phone"
                      type="text"
                      className="form-input"
                      placeholder="Contoh: 08123456789"
                      value={formData.phone}
                      onChange={(event) =>
                        handleInputChange('phone', event.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="distributor-email">
                      Email
                    </label>
                    <input
                      id="distributor-email"
                      type="email"
                      className="form-input"
                      placeholder="Contoh: distributor@email.com"
                      value={formData.email}
                      onChange={(event) =>
                        handleInputChange('email', event.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="distributor-address">
                      Alamat
                    </label>
                    <textarea
                      id="distributor-address"
                      className="form-textarea"
                      placeholder="Contoh: Bandung"
                      value={formData.address}
                      onChange={(event) =>
                        handleInputChange('address', event.target.value)
                      }
                    />
                  </div>

                  <button
                    type="submit"
                    className="submit-button"
                    disabled={submitting}
                  >
                    {submitting ? 'MENYIMPAN...' : 'TAMBAH DISTRIBUTOR'}
                  </button>
                </form>
              </div>

              <div className="list-panel">
                <h2 className="panel-title">Daftar Distributor</h2>
                <p className="panel-subtitle">
                  Total distributor terdaftar: {distributors.length}
                </p>

                <div className="search-wrapper">
                  <label className="search-label" htmlFor="distributor-search">
                    Search Distributor
                  </label>

                  <div className="search-row">
                    <input
                      id="distributor-search"
                      type="text"
                      className="search-input"
                      placeholder="Cari ID, nama, telepon, email, atau alamat..."
                      value={distributorSearch}
                      onChange={handleSearchChange}
                    />

                    <button
                      type="button"
                      className="clear-search-button"
                      onClick={clearSearch}
                      disabled={!distributorSearch.trim()}
                    >
                      RESET
                    </button>
                  </div>

                  <p className="search-result-text">
                    {distributorSearch.trim()
                      ? `Hasil pencarian: ${filteredDistributors.length} dari ${distributors.length} distributor`
                      : 'Ketik angka ID atau keyword distributor yang sudah ada.'}
                  </p>
                </div>

                {filteredDistributors.length > 0 ? (
                  <>
                    <div className="distributor-list">
                      {paginatedDistributors.map((distributor, index) => {
                        const distributorId = getDistributorId(distributor);
                        const isEditing =
                          String(editingId) === String(distributorId);

                        return (
                          <div
                            key={distributorId || distributor?.email || index}
                            className="distributor-item"
                          >
                            {isEditing ? (
                              <div className="edit-form">
                                <div className="form-group">
                                  <label className="form-label">
                                    Nama Distributor
                                  </label>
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
                                  />
                                </div>

                                <div className="form-group">
                                  <label className="form-label">Telepon</label>
                                  <input
                                    type="text"
                                    className="form-input"
                                    value={editingForm.phone}
                                    onChange={(event) =>
                                      handleEditingInputChange(
                                        'phone',
                                        event.target.value
                                      )
                                    }
                                  />
                                </div>

                                <div className="form-group">
                                  <label className="form-label">Email</label>
                                  <input
                                    type="email"
                                    className="form-input"
                                    value={editingForm.email}
                                    onChange={(event) =>
                                      handleEditingInputChange(
                                        'email',
                                        event.target.value
                                      )
                                    }
                                  />
                                </div>

                                <div className="form-group wide-field">
                                  <label className="form-label">Alamat</label>
                                  <textarea
                                    className="form-textarea"
                                    value={editingForm.address}
                                    onChange={(event) =>
                                      handleEditingInputChange(
                                        'address',
                                        event.target.value
                                      )
                                    }
                                  />
                                </div>

                                <div className="edit-actions">
                                  <button
                                    type="button"
                                    className="save-button"
                                    disabled={submitting}
                                    onClick={() => handleUpdate(distributor)}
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
                              <div className="distributor-display">
                                <h3 className="distributor-name">
                                  {distributor?.name || 'Distributor tanpa nama'}
                                </h3>

                                <div className="distributor-info-grid">
                                  <div className="info-box">
                                    <span className="info-label">ID</span>
                                    <span className="info-value">
                                      {distributorId || '-'}
                                    </span>
                                  </div>

                                  <div className="info-box">
                                    <span className="info-label">Telepon</span>
                                    <span className="info-value">
                                      {distributor?.phone || '-'}
                                    </span>
                                  </div>

                                  <div className="info-box email-box">
                                    <span className="info-label">Email</span>
                                    <span className="info-value">
                                      {distributor?.email || '-'}
                                    </span>
                                  </div>

                                  <div className="info-box address-box">
                                    <span className="info-label">Alamat</span>
                                    <span className="info-value">
                                      {distributor?.address || '-'}
                                    </span>
                                  </div>
                                </div>

                                <div className="distributor-actions">
                                  <button
                                    type="button"
                                    className="edit-button"
                                    disabled={submitting}
                                    onClick={() => startEdit(distributor)}
                                  >
                                    EDIT
                                  </button>

                                  <button
                                    type="button"
                                    className="delete-button"
                                    disabled={submitting}
                                    onClick={() => handleDelete(distributor)}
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
                        {filteredDistributors.length} distributor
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
                    {distributorSearch.trim()
                      ? 'Distributor tidak ditemukan. Coba cari dengan ID atau keyword lain.'
                      : 'Belum ada distributor. Tambahkan distributor baru lewat form di sebelah kiri.'}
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