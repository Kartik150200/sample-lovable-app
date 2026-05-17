import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import TodoList from '../components/TodoList'
import FileUpload from '../components/FileUpload'
import RealtimeChat from '../components/RealtimeChat'

interface Profile {
  id: string
  username: string
  avatar_url: string | null
  bio: string | null
  plan: 'free' | 'pro' | 'enterprise'
}

interface Stats {
  total_todos: number
  completed_todos: number
  files_uploaded: number
}

interface Props {
  userId: string
}

export default function Dashboard({ userId }: Props) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [activeTab, setActiveTab] = useState<'todos' | 'files' | 'chat'>('todos')

  useEffect(() => {
    // Fetch profile
    supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
      .then(({ data }) => setProfile(data))

    // Fetch stats via RPC
    supabase
      .rpc('get_user_stats', { p_user_id: userId })
      .then(({ data }) => setStats(data))
  }, [userId])

  const updateProfile = async (updates: Partial<Profile>) => {
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)

    if (error) throw error
    setProfile(prev => prev ? { ...prev, ...updates } : null)
  }

  const sendWelcomeEmail = async () => {
    // Call edge function
    const { data, error } = await supabase.functions.invoke('send-email', {
      body: {
        to: profile?.username,
        subject: 'Welcome!',
        template: 'welcome',
      },
    })
    if (error) throw error
    return data
  }

  const generateReport = async () => {
    const { data, error } = await supabase.functions.invoke('generate-report', {
      body: { user_id: userId, format: 'pdf' },
    })
    if (error) throw error
    return data
  }

  return (
    <div className="dashboard">
      <header>
        <h1>Welcome, {profile?.username ?? 'User'}</h1>
        <span className="plan-badge">{profile?.plan}</span>
      </header>

      {stats && (
        <div className="stats">
          <div className="stat">
            <span>{stats.total_todos}</span>
            <label>Total Todos</label>
          </div>
          <div className="stat">
            <span>{stats.completed_todos}</span>
            <label>Completed</label>
          </div>
          <div className="stat">
            <span>{stats.files_uploaded}</span>
            <label>Files</label>
          </div>
        </div>
      )}

      <div className="actions">
        <button onClick={sendWelcomeEmail}>Send Welcome Email</button>
        <button onClick={generateReport}>Generate Report</button>
      </div>

      <nav className="tabs">
        <button onClick={() => setActiveTab('todos')} className={activeTab === 'todos' ? 'active' : ''}>Todos</button>
        <button onClick={() => setActiveTab('files')} className={activeTab === 'files' ? 'active' : ''}>Files</button>
        <button onClick={() => setActiveTab('chat')} className={activeTab === 'chat' ? 'active' : ''}>Chat</button>
      </nav>

      {activeTab === 'todos' && <TodoList userId={userId} />}
      {activeTab === 'files' && <FileUpload userId={userId} />}
      {activeTab === 'chat' && (
        <RealtimeChat roomId="general" userId={userId} username={profile?.username ?? 'User'} />
      )}
    </div>
  )
}
