import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import api from '../api.js'
import { setCredentials } from '../features/auth/authSlice.js'

function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/register', form)
      const { token, ...user } = data
      dispatch(setCredentials({ user, token }))
      navigate('/dashboard')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Inscription impossible. Réessaie plus tard.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" to="/login"><span className="brand-mark">T</span><span>TeamFlow</span></Link>
        <p className="eyebrow">REJOINDRE L’ÉQUIPE</p>
        <h1>Créer un compte</h1>
        <p className="page-description">L’inscription crée un compte membre.</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>Nom<input name="name" autoComplete="name" value={form.name} onChange={handleChange} required /></label>
          <label>Email<input name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} required /></label>
          <label>Mot de passe<input name="password" type="password" autoComplete="new-password" minLength="6" value={form.password} onChange={handleChange} required /></label>
          {error && <p className="message message-error">{error}</p>}
          <button className="button button-primary button-full" disabled={loading}>{loading ? 'Création…' : 'Créer mon compte'}</button>
        </form>
        <p className="auth-switch">Déjà inscrit ? <Link to="/login">Se connecter</Link></p>
      </section>
    </main>
  )
}

export default Register
