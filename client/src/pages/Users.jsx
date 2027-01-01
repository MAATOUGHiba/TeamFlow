import { useEffect, useState } from 'react'
import api from '../api.js'
import PageHeading from '../components/PageHeading.jsx'

function Users() {
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadUsers() {
    try {
      const { data } = await api.get('/users')
      setUsers(data)
    } catch {
      setError('Impossible de charger les utilisateurs.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadUsers() }, [])

  async function updateRole(user, role) {
    setError('')
    try {
      await api.put(`/users/${user._id}`, { role })
      await loadUsers()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Modification du rôle impossible.')
    }
  }

  async function deleteUser(user) {
    if (!window.confirm(`Supprimer le compte de ${user.name} ?`)) return
    setError('')
    try {
      await api.delete(`/users/${user._id}`)
      await loadUsers()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Suppression impossible. Vérifie si cet utilisateur possède des rapports.')
    }
  }

  return (
    <>
      <PageHeading eyebrow="ADMINISTRATION" title="Utilisateurs" description="Consulte les comptes et gère leurs rôles." />
      {error && <p className="message message-error">{error}</p>}
      {loading ? <p className="loading-state">Chargement des utilisateurs…</p> : <section className="panel table-panel"><div className="table-wrap"><table><thead><tr><th>Utilisateur</th><th>Email</th><th>Rôle</th><th>Actions</th></tr></thead><tbody>{users.map((user) => <tr key={user._id}><td><strong>{user.name}</strong></td><td>{user.email}</td><td><select value={user.role} onChange={(event) => updateRole(user, event.target.value)}><option value="user">Membre</option><option value="admin">Admin</option></select></td><td><button className="button button-danger-quiet" onClick={() => deleteUser(user)} type="button">Supprimer</button></td></tr>)}</tbody></table></div></section>}
    </>
  )
}

export default Users
