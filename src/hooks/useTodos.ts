import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export interface Todo {
  id: string
  title: string
  completed: boolean
  user_id: string
  created_at: string
  due_date: string | null
  priority: 'low' | 'medium' | 'high'
}

export function useTodos(userId: string) {
  const [todos, setTodos] = useState<Todo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchTodos()

    // Realtime subscription
    const channel = supabase
      .channel('todos-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'todos', filter: `user_id=eq.${userId}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setTodos(prev => [...prev, payload.new as Todo])
          } else if (payload.eventType === 'UPDATE') {
            setTodos(prev => prev.map(t => t.id === payload.new.id ? payload.new as Todo : t))
          } else if (payload.eventType === 'DELETE') {
            setTodos(prev => prev.filter(t => t.id !== payload.old.id))
          }
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [userId])

  const fetchTodos = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) setError(error.message)
    else setTodos(data ?? [])
    setLoading(false)
  }

  const addTodo = async (title: string, priority: Todo['priority'] = 'medium', dueDate?: string) => {
    const { data, error } = await supabase
      .from('todos')
      .insert({ title, user_id: userId, completed: false, priority, due_date: dueDate ?? null })
      .select()
      .single()

    if (error) throw error
    return data
  }

  const toggleTodo = async (id: string, completed: boolean) => {
    const { error } = await supabase
      .from('todos')
      .update({ completed })
      .eq('id', id)

    if (error) throw error
  }

  const deleteTodo = async (id: string) => {
    const { error } = await supabase
      .from('todos')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  const getHighPriorityTodos = async () => {
    const { data, error } = await supabase
      .from('todos')
      .select('id, title, due_date')
      .eq('user_id', userId)
      .eq('priority', 'high')
      .eq('completed', false)
      .order('due_date', { ascending: true })

    if (error) throw error
    return data
  }

  return { todos, loading, error, addTodo, toggleTodo, deleteTodo, getHighPriorityTodos }
}
