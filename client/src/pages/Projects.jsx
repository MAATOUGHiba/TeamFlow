import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../api.js'
import PageHeading from '../components/PageHeading.jsx'

function Projects() {
  const isAdmin = useSelector((state) => state.auth.user?.role === 'admin')
  const [projects, setProjects] = useState([])
  const [form, setForm] = useState({ title: '', description: '', deadline: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadProjects() {
    try {
      const { data } = await api.get('/projects')
      setProjects(data)
    } catch {
      setError('Impossible de charger les projets.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadProjects() }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    try {
      await api.post('/projects', form)
      setForm({ title: '', description: '', deadline: '' })
      await loadProjects()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Création du projet impossible.')
    }
  }

  return (
    <>
      <PageHeading eyebrow="ORGANISATION" title="Projets" description="Retrouve les projets auxquels tu participes." />
      {error && <p className="message message-error">{error}</p>}
      {isAdmin && <section className="panel form-panel"><div className="panel-heading"><div><p className="eyebrow">ADMINISTRATION</p><h2>Créer un projet</h2></div></div><form className="inline-form project-create-form" onSubmit={handleSubmit}><label>Nom du projet<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></label><label>Description<input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></label><label>Échéance<input type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} required /></label><button className="button button-primary">Créer le projet</button></form></section>}
      {loading ? <p className="loading-state">Chargement des projets…</p> : projects.length === 0 ? <div className="panel empty-state">Aucun projet à afficher pour le moment.</div> : <section className="project-cards">{projects.map((project) => <article className="project-card" key={project._id}><div className="project-card-top"><div className="project-row-icon">{project.title.charAt(0).toUpperCase()}</div><span className="project-member-count">{project.members.length} membre(s)</span></div><h2>{project.title}</h2><p>{project.description}</p><div className="project-card-footer"><span>Échéance : {new Date(project.deadline).toLocaleDateString()}</span><Link className="text-link" to={`/projects/${project._id}`}>Ouvrir →</Link></div></article>)}</section>}
    </>
  )
}

export default Projects
