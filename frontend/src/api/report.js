import api from './axios'

export const getSummaryReportApi = (token) => {
  return api.get('/api/reports/summary', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}

export const getLowStockReportApi = (token) => {
  return api.get('/api/reports/low-stock', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}

export const getStockInReportApi = (token) => {
  return api.get('/api/reports/stock-in', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}

export const getSalesReportApi = (token) => {
  return api.get('/api/reports/sales', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}