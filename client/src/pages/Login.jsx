import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import api from '../api.js'
import { setCredentials } from '../features/auth/authSlice.js'

function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', form)
      const { token, ...user } = data
      dispatch(setCredentials({ user, token }))
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Connexion impossible. Vérifie le serveur.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page auth-login-page">
      <section className="auth-story">
        <Link className="brand auth-story-brand" to="/login" aria-label="TeamFlow, accueil">
          <img className="brand-logo" src="/teamflow-logo-light.svg" alt="TeamFlow" />
        </Link>
        <div className="auth-story-copy">
          <span className="auth-story-kicker"><i /> ORGANISER · COLLABORER · AVANCER</span>
          <h1>Les bonnes idées<br /><em>vont plus loin</em><br />ensemble.</h1>
          <p>Retrouvez vos projets, vos équipes et les prochaines étapes au même endroit.</p>
        </div>
        <div className="auth-visual" aria-hidden="true">
          <div className="auth-visual-grid" />
          <div className="auth-visual-orbit auth-visual-orbit-outer" />
          <div className="auth-visual-orbit auth-visual-orbit-inner" />
          <div className="auth-visual-core"><img src="/teamflow-mark.svg" alt="" /></div>
          <span className="auth-visual-node auth-node-one">P</span><span className="auth-visual-node auth-node-two">✓</span><span className="auth-visual-node auth-node-three">+</span>
          <span className="auth-visual-caption">VOTRE ESPACE, EN MOUVEMENT</span>
        </div>
        <div className="auth-story-footer"><span>Une équipe alignée.</span><span>Un projet qui avance.</span></div>
      </section>
      <section className="auth-form-side">
        <div className="auth-mobile-brand">
          <Link className="brand auth-brand" to="/login" aria-label="TeamFlow, accueil">
            <img className="brand-logo" src="/teamflow-logo.svg" alt="TeamFlow" />
          </Link>
        </div>
        <div className="auth-card login-card">
          <div className="login-card-heading"><p className="eyebrow">HEUREUX DE TE RETROUVER</p><h2>Reprenons le fil.</h2><p className="page-description">Connecte-toi pour retrouver ton équipe et faire avancer tes projets.</p></div>
          <form className="form-stack login-form" onSubmit={handleSubmit}>
            <label>Email professionnel<input className="auth-input" name="email" type="email" autoComplete="email" placeholder="nom@exemple.fr" value={form.email} onChange={handleChange} required /></label>
            <label>Mot de passe<span className="password-field"><input className="auth-input" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Saisis ton mot de passe" value={form.password} onChange={handleChange} required /><button className="password-toggle" type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>{showPassword ? 'Masquer' : 'Afficher'}</button></span></label>
            {error && <p className="message message-error" role="alert">{error}</p>}
            <button className="button button-primary button-full login-submit" disabled={loading}>{loading ? 'Connexion…' : 'Ouvrir mon espace'}<span aria-hidden="true">↗</span></button>
          </form>
          <div className="login-card-foot"><span className="login-foot-mark">T</span><p>Pas encore de compte ? <Link to="/register">Créer un compte membre</Link></p></div>
        </div>
        <p className="auth-form-caption">TEAMFLOW <span>·</span> ESPACE DE TRAVAIL COLLABORATIF</p>
      </section>
    </main>
  )
}

export default Login
