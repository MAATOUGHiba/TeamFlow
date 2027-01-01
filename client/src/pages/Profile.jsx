import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../api.js'
import PageHeading from '../components/PageHeading.jsx'

function Profile() {
  const user = useSelector((state) => state.auth.user)
  const [form, setForm] = useState({ bio: '', position: '', phone: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadProfile() {
      try {
        const { data } = await api.get('/profile/me')
        setForm({ bio: data.bio || '', position: data.position || '', phone: data.phone || '' })
      } catch (requestError) {
        if (requestError.response?.status !== 404) setError('Impossible de charger le profil.')
      } finally {
        setLoading(false)
      }
    }
    loadProfile()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await api.put('/profile/me', form)
      setMessage('Ton profil a été enregistré.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Enregistrement impossible.')
    }
  }

  return (
    <>
      <PageHeading eyebrow="MON ESPACE" title="Mon profil" description="Gère les informations visibles sur ton profil TeamFlow." />
      {loading ? <p className="loading-state">Chargement du profil…</p> : <section className="panel profile-panel"><div className="profile-summary"><div className="profile-avatar">{user?.name?.charAt(0).toUpperCase()}</div><div><h2>{user?.name}</h2><p>{user?.email}</p><span className="role-label">{user?.role === 'admin' ? 'Administrateur' : 'Membre'}</span></div></div><form className="form-stack profile-form" onSubmit={handleSubmit}><label>Poste<input value={form.position} onChange={(event) => setForm({ ...form, position: event.target.value })} placeholder="Ex. Développeuse web" /></label><label>Téléphone<input type="tel" inputMode="numeric" pattern="[0-9]{8}" maxLength="8" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="8 chiffres" required /></label><label>À propos<textarea rows="5" value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} /></label>{error && <p className="message message-error">{error}</p>}{message && <p className="message message-success">{message}</p>}<button className="button button-primary">Enregistrer les changements</button></form></section>}
    </>
  )
}

export default Profile
