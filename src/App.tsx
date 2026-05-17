import { useEffect, useState } from 'react'
import { useAuth } from './hooks/useAuth'
import Auth from './components/Auth'
import Dashboard from './pages/Dashboard'

export default function App() {
  const { user, loading } = useAuth()

  if (loading) return <div className="loading">Loading...</div>
  if (!user) return <Auth />
  return <Dashboard userId={user.id} />
}
