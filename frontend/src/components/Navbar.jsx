import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { getToken, removeToken } from '../utils/authStorage'

export default function Navbar() {
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      const token = getToken()

      if (token) {
        await api.post(
          '/api/logout',
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
      }
    } catch (err) {
      console.error(err)
    } finally {
      removeToken()
      navigate('/')
    }
  }

  return (
    <div
      style={{
        marginBottom: '20px',
        padding: '12px',
        border: '1px solid #ccc',
        backgroundColor: '#f8f8f8',
      }}
    >
      <div style={{ marginBottom: '10px', fontWeight: 'bold' }}>
        E-Inventory Apotek
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        <Link to="/reports/sales">Report Sales</Link>
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/distributors">Distributors</Link>
        <Link to="/items">Items</Link>
        <Link to="/stock-in">Stock In</Link>
        <Link to="/categories">Categories</Link>
        <Link to="/sales">Sales</Link>
        <Link to="/reports/summary">Report Summary</Link>
        <Link to="/reports/low-stock">Report Low Stock</Link>
        <Link to="/reports/stock-in">Report Stock In</Link>
        

        <button
          type="button"
          onClick={handleLogout}
          style={{
            padding: '4px 10px',
            cursor: 'pointer',
          }}
        >
          Logout
        </button>
      </div>
    </div>
  )
}