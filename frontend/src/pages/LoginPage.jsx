import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginApi } from '../api/auth';
import { saveToken, saveUser, clearAuthStorage } from '../utils/authStorage';

export default function LoginPage() {
  const navigate = useNavigate();

  // Menyimpan input email dan password
  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  // Mengatur loading saat proses login
  const [loading, setLoading] = useState(false);

  // Menyimpan pesan error login
  const [error, setError] = useState('');

  // Mengatur password terlihat atau tersembunyi
  const [showPassword, setShowPassword] = useState(false);

  // Mengatur fallback jika logo gagal dimuat
  const [showLogo, setShowLogo] = useState(true);

  // File gambar dari folder public
  const logoImage = '/west.png';
  const sideImage = '/inside.png';

  // Mengubah isi form sesuai input user
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Proses submit login ke backend
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.email || !form.password) {
      setError('Email dan password wajib diisi.');
      return;
    }

    try {
      setLoading(true);
      clearAuthStorage();

      const response = await loginApi(form);

      const token =
        response?.token ||
        response?.access_token ||
        response?.data?.token ||
        response?.data?.access_token;

      const user =
        response?.user ||
        response?.data?.user ||
        response?.data?.data?.user;

      if (!token) {
        console.log('LOGIN RESPONSE:', response);
        setError('Token tidak ditemukan dari server. Cek response login di console browser.');
        return;
      }

      if (!user || !user.role) {
        console.log('LOGIN RESPONSE:', response);
        setError('Data user atau role tidak ditemukan dari server. Cek response login di console browser.');
        return;
      }

      saveToken(token);
      saveUser(user);

      navigate('/dashboard');
    } catch (err) {
      console.log('LOGIN ERROR:', err);

      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Login gagal. Periksa email, password, atau koneksi backend.';

      setError(message);
    } finally {
      setLoading(false);
    }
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
          height: 100%;
          margin: 0;
          padding: 0;
          overflow: hidden;
        }

        body {
          background: #d9dee4;
        }

        .login-page {
          width: 100vw;
          height: 100svh;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: #d9dee4;
        }

        .login-card {
          width: min(100%, 1120px);
          height: min(640px, calc(100svh - 40px));
          overflow: hidden;
          display: grid;
          grid-template-columns: 0.86fr 1.14fr;
          gap: 30px;
          padding: 30px 32px;
          border-radius: 24px;
          background: #5f86a1;
          box-shadow: 0 18px 45px rgba(31, 45, 58, 0.16);
        }

        .login-left {
          min-width: 0;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .login-left-inner {
          width: 100%;
          max-width: 360px;
        }

        .logo-box {
          width: 100%;
          margin-bottom: 26px;
        }

        .logo-image {
          width: min(100%, 315px);
          max-height: 82px;
          object-fit: contain;
          object-position: left center;
          display: block;
        }

        .logo-fallback {
          margin: 0;
          color: #ffffff;
          font-size: 24px;
          font-weight: 800;
          line-height: 1.2;
        }

        .welcome-title {
          margin: 0 0 6px 0;
          color: #ffffff;
          font-size: clamp(32px, 3vw, 44px);
          font-weight: 900;
          line-height: 1.05;
          letter-spacing: -0.5px;
          text-align: center;
        }

        .welcome-text {
          margin: 0 0 22px 0;
          color: rgba(255, 255, 255, 0.96);
          font-size: 13px;
          font-weight: 600;
          line-height: 1.45;
          text-align: center;
        }

        .error-box {
          margin-bottom: 12px;
          padding: 9px 12px;
          border-radius: 10px;
          color: #ffffff;
          background: rgba(180, 38, 38, 0.22);
          border: 1px solid rgba(255, 255, 255, 0.22);
          font-size: 13px;
          font-weight: 600;
          line-height: 1.5;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
        }

        .form-label {
          margin-bottom: 7px;
          color: #ffffff;
          font-size: 16px;
          font-weight: 700;
          text-align: center;
          letter-spacing: 0.2px;
        }

        .input-wrap {
          width: 100%;
          position: relative;
        }

        .form-input {
          width: 100%;
          height: 42px;
          border: none;
          outline: none;
          border-radius: 9px;
          padding: 0 14px;
          background: #edf1f5;
          color: #344454;
          font-size: 13px;
          font-weight: 500;
          box-shadow: 0 4px 8px rgba(24, 42, 56, 0.18);
        }

        .form-input::placeholder {
          color: #7f8790;
          font-size: 13px;
          font-weight: 500;
        }

        .form-input:focus {
          box-shadow:
            0 0 0 3px rgba(255, 255, 255, 0.28),
            0 4px 8px rgba(24, 42, 56, 0.18);
        }

        .password-input {
          padding-right: 48px;
        }

        .password-toggle {
          position: absolute;
          top: 50%;
          right: 12px;
          transform: translateY(-50%);
          width: 28px;
          height: 28px;
          padding: 0;
          border: none;
          background: transparent;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .password-toggle svg {
          width: 23px;
          height: 23px;
          stroke: #111827;
        }

        .login-button-wrap {
          margin-top: 20px;
        }

        .login-button {
          width: 100%;
          height: 46px;
          border: none;
          border-radius: 9px;
          background: #2e4053;
          color: #ffffff;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: 1px;
          cursor: pointer;
          box-shadow: 0 6px 10px rgba(24, 42, 56, 0.22);
          transition: transform 0.2s ease, opacity 0.2s ease;
        }

        .login-button:hover {
          transform: translateY(-1px);
        }

        .login-button:disabled {
          opacity: 0.72;
          cursor: not-allowed;
          transform: none;
        }

        .copyright {
          margin: 6px 0 0 0;
          text-align: center;
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
        }

        .login-right {
          width: 100%;
          height: 100%;
          min-width: 0;
          overflow: hidden;
          border-radius: 18px;
          background: #8ca9bc;
        }

        .side-image {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          object-position: center;
        }

        @media (max-width: 1100px) {
          html,
          body,
          #root {
            overflow: auto;
          }

          .login-page {
            height: auto;
            min-height: 100svh;
            overflow: auto;
            padding: 18px;
          }

          .login-card {
            height: auto;
            grid-template-columns: 1fr;
            padding: 24px;
          }

          .login-left-inner {
            max-width: 100%;
          }

          .logo-box {
            margin-bottom: 24px;
          }

          .logo-image {
            max-width: 300px;
          }

          .login-right {
            height: 280px;
          }
        }

        @media (max-width: 768px) {
          .login-card {
            border-radius: 20px;
            gap: 20px;
          }

          .welcome-title {
            font-size: 34px;
          }

          .welcome-text {
            font-size: 13px;
          }

          .login-right {
            height: 240px;
            border-radius: 16px;
          }
        }

        @media (max-width: 480px) {
          .login-page {
            padding: 14px;
          }

          .login-card {
            padding: 18px;
            border-radius: 18px;
          }

          .logo-image {
            max-width: 270px;
            max-height: 76px;
          }

          .welcome-title {
            font-size: 30px;
          }

          .form-label {
            font-size: 15px;
          }

          .form-input {
            height: 40px;
            font-size: 13px;
          }

          .login-button {
            height: 44px;
            font-size: 20px;
          }

          .copyright {
            font-size: 11px;
          }
        }
      `}</style>

      <div className="login-page">
        <div className="login-card">
          <div className="login-left">
            <div className="login-left-inner">
              <div className="logo-box">
                {showLogo ? (
                  <img
                    src={logoImage}
                    alt="West Coast Pharmacy Logo"
                    className="logo-image"
                    onError={() => setShowLogo(false)}
                  />
                ) : (
                  <h1 className="logo-fallback">MR APOTEK</h1>
                )}
              </div>

              <h2 className="welcome-title">Welcome Back!</h2>

              <p className="welcome-text">
                Enter your email and Password to access your account
                <br />
                :D
              </p>

              {error ? <div className="error-box">{error}</div> : null}

              <form onSubmit={handleSubmit} className="login-form">
                <div className="form-group">
                  <label htmlFor="email" className="form-label">
                    Email
                  </label>

                  <div className="input-wrap">
                    <input
                      id="email"
                      type="email"
                      name="email"
                      className="form-input"
                      placeholder="Enter your Email"
                      value={form.email}
                      onChange={handleChange}
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="password" className="form-label">
                    Password
                  </label>

                  <div className="input-wrap">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      className="form-input password-input"
                      placeholder="Enter your Password"
                      value={form.password}
                      onChange={handleChange}
                      autoComplete="current-password"
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    >
                      {showPassword ? (
                        <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                          <path d="M3 3L21 21" />
                          <path d="M10.58 10.58A2 2 0 0 0 12 14a2 2 0 0 0 1.42-.58" />
                          <path d="M9.88 4.24A10.94 10.94 0 0 1 12 4c5 0 9.27 3.11 11 8c-.59 1.66-1.62 3.16-2.96 4.38" />
                          <path d="M6.61 6.61C4.62 7.95 3.1 9.82 2 12c1.73 4.89 6 8 10 8c1.85 0 3.63-.43 5.2-1.2" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                          <path d="M1 12C2.73 7.11 7 4 12 4s9.27 3.11 11 8c-1.73 4.89-6 8-11 8S2.73 16.89 1 12Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className="login-button-wrap">
                  <button type="submit" className="login-button" disabled={loading}>
                    {loading ? 'LOADING...' : 'LOGIN'}
                  </button>

                  <p className="copyright">© Kelompok 8</p>
                </div>
              </form>
            </div>
          </div>

          <div className="login-right">
            <img
              src={sideImage}
              alt="Pharmacy Interior"
              className="side-image"
            />
          </div>
        </div>
      </div>
    </>
  );
}