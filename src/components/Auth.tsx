import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'

export default function Auth() {
  const { signIn, signUp, signInWithGoogle, resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      if (mode === 'signin') {
        await signIn(email, password)
      } else if (mode === 'signup') {
        await signUp(email, password)
        setMessage('Check your email to confirm your account.')
      } else {
        await resetPassword(email)
        setMessage('Password reset email sent.')
      }
    } catch (err: any) {
      setError(err.message)
    }
  }

  return (
    <div className="auth-container">
      <h2>{mode === 'signin' ? 'Sign In' : mode === 'signup' ? 'Sign Up' : 'Reset Password'}</h2>
      {error && <p className="error">{error}</p>}
      {message && <p className="message">{message}</p>}
      <form onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
        />
        {mode !== 'reset' && (
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
        )}
        <button type="submit">
          {mode === 'signin' ? 'Sign In' : mode === 'signup' ? 'Sign Up' : 'Send Reset Email'}
        </button>
      </form>
      <button onClick={signInWithGoogle}>Continue with Google</button>
      <div className="auth-links">
        {mode !== 'signin' && <button onClick={() => setMode('signin')}>Sign In</button>}
        {mode !== 'signup' && <button onClick={() => setMode('signup')}>Create Account</button>}
        {mode !== 'reset' && <button onClick={() => setMode('reset')}>Forgot Password?</button>}
      </div>
    </div>
  )
}
