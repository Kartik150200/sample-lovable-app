import { useState } from 'react'
import { useTodos } from '../hooks/useTodos'

interface Props {
  userId: string
}

export default function TodoList({ userId }: Props) {
  const { todos, loading, error, addTodo, toggleTodo, deleteTodo } = useTodos(userId)
  const [newTitle, setNewTitle] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    try {
      await addTodo(newTitle.trim(), priority)
      setNewTitle('')
    } catch (err: any) {
      console.error('Failed to add todo:', err.message)
    }
  }

  if (loading) return <p>Loading todos...</p>
  if (error) return <p className="error">{error}</p>

  return (
    <div className="todo-list">
      <h2>My Todos</h2>
      <form onSubmit={handleAdd}>
        <input
          value={newTitle}
          onChange={e => setNewTitle(e.target.value)}
          placeholder="New todo..."
        />
        <select value={priority} onChange={e => setPriority(e.target.value as any)}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <button type="submit">Add</button>
      </form>
      <ul>
        {todos.map(todo => (
          <li key={todo.id} className={todo.completed ? 'completed' : ''}>
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={e => toggleTodo(todo.id, e.target.checked)}
            />
            <span>{todo.title}</span>
            <span className={`badge ${todo.priority}`}>{todo.priority}</span>
            <button onClick={() => deleteTodo(todo.id)}>✕</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
