import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

interface Message {
  id: string
  content: string
  user_id: string
  username: string
  created_at: string
  room_id: string
}

interface Props {
  roomId: string
  userId: string
  username: string
}

export default function RealtimeChat({ roomId, userId, username }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Load existing messages
    supabase
      .from('messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true })
      .limit(100)
      .then(({ data }) => setMessages(data ?? []))

    // Subscribe to new messages
    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
        (payload) => {
          setMessages(prev => [...prev, payload.new as Message])
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [roomId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return

    await supabase
      .from('messages')
      .insert({ content: input.trim(), user_id: userId, username, room_id: roomId })

    setInput('')
  }

  return (
    <div className="chat">
      <div className="messages">
        {messages.map(m => (
          <div key={m.id} className={`message ${m.user_id === userId ? 'own' : ''}`}>
            <strong>{m.username}</strong>
            <p>{m.content}</p>
            <time>{new Date(m.created_at).toLocaleTimeString()}</time>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={sendMessage}>
        <input value={input} onChange={e => setInput(e.target.value)} placeholder="Type a message..." />
        <button type="submit">Send</button>
      </form>
    </div>
  )
}
