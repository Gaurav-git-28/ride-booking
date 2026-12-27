import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export const errorText = (err) =>
  err.response?.data?.message || 'Could not reach the server. Check your connection and try again.'

export default api
