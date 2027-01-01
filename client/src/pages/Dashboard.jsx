import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../api.js'
import PageHeading from '../components/PageHeading.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

const statusLabels = { planning: 'Planification', in_progress: 'En cours', completed: 'Terminé', todo: 'À faire', done: 'Terminée' }

function Dashboard() {
  const user = useSelector((state) => state.auth.user)
  const isAdmin = user?.role === 'admin'
  const [data, setData] = useState({ projects: [], tasks: [], reports: [], history: [] })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadDashboard() {
      try {
        const requests = [api.get('/projects'), api.get('/tasks'), api.get('/reports')]
        if (isAdmin) requests.push(api.get('/history'))
        const [projectsResponse, tasksResponse, reportsResponse, historyResponse] = await Promise.all(requests)
        setData({ projects: projectsResponse.data, tasks: tasksResponse.data, reports: reportsResponse.data, history: historyResponse?.data || [] })
      } catch {
        setError('Impossible de charger le tableau de bord.')
      } finally {
        setLoading(false)
      }
    }
    loadDashboard()
  }, [isAdmin])

  if (loading) return <p className="loading-state">Chargement du tableau de bord…</p>

  const doneTasks = data.tasks.filter((task) => task.status === 'done').length
  const pendingTasks = data.tasks.filter((task) => task.status === 'todo').length
  const activeProjects = data.projects.filter((project) => project.status === 'in_progress').length
  const lateTasks = data.tasks.filter((task) => task.status !== 'done' && new Date(task.dueDate) < new Date()).length
  const stats = [
    { label: 'Projets', value: data.projects.length, note: `${activeProjects} en cours`, tone: 'violet' },
    { label: 'Mes tâches', value: data.tasks.length, note: `${doneTasks} terminée(s)`, tone: 'blue' },
    { label: 'À faire', value: pendingTasks, note: 'Tâches en attente', tone: 'green' },
    { label: 'À suivre', value: data.tasks.filter((task) => task.status === 'in_progress').length, note: 'Tâches en cours', tone: 'amber' },
    { label: 'En retard', value: lateTasks, note: 'À traiter en priorité', tone: 'rose' },
  ]
  const recentActivities = data.history.slice(0, 5).map((entry) => ({
    id: entry.id,
    title: `${entry.actor?.name || 'Utilisateur'} · ${entry.entityName}`,
    detail: `${statusLabels[entry.fromStatus] || entry.fromStatus} → ${statusLabels[entry.toStatus] || entry.toStatus} · ${entry.projectTitle}`,
    date: entry.createdAt,
    path: `/projects/${entry.projectId}`,
  }))

  return (
    <>
      <PageHeading eyebrow="ESPACE PERSONNEL" title={`Bonjour ${user?.name?.split(' ')[0] || ''}`} description="Gardez le fil de vos projets, tâches et échéances." />
      {error && <p className="message message-error">{error}</p>}
      <section className="welcome-banner">
        <div className="welcome-copy"><span className="welcome-kicker">TEAMFLOW · ESPACE DE PILOTAGE</span><h2>Le travail d’équipe, en mouvement.</h2><p>Une vue claire sur les priorités du jour et l’avancement de vos projets.</p><Link className="button welcome-button" to="/projects">Explorer mes projets <span aria-hidden="true">↗</span></Link></div>
        <div className="welcome-orbit" aria-hidden="true"><span className="orbit-ring orbit-ring-one" /><span className="orbit-ring orbit-ring-two" /><span className="orbit-core"><img src="/teamflow-mark.svg" alt="" /></span><i className="orbit-dot orbit-dot-one" /><i className="orbit-dot orbit-dot-two" /><i className="orbit-dot orbit-dot-three" /></div>
        <div className="welcome-side-note"><span>ESPACE ACTIF</span><strong>{isAdmin ? 'Administration' : 'Collaboration'}</strong><small>{data.projects.length} projet(s) accessible(s)</small></div>
      </section>
      <section className="stats-grid">
        {stats.map((stat, index) => <article className={`stat-card stat-${stat.tone}`} key={stat.label}><div className="stat-topline"><span>{stat.label}</span><span className="stat-index">0{index + 1}</span></div><strong>{stat.value}</strong><small>{stat.note}</small><div className="stat-accent" /></article>)}
      </section>
      {isAdmin && <section className="panel activity-panel">
        <div className="panel-heading"><div><p className="eyebrow">JOURNAL D’ACTIVITÉ</p><h2>Derniers changements de statut</h2></div><Link className="text-link" to="/history">Tout l’historique <span aria-hidden="true">↗</span></Link></div>
        {recentActivities.length === 0 ? <p className="empty-state">Les changements de statut apparaîtront ici.</p> : recentActivities.map((activity) => <div className="task-row activity-row" key={activity.id}><span className="activity-marker" aria-hidden="true" /><div><strong>{activity.title}</strong><span>{activity.detail} · {new Date(activity.date).toLocaleString('fr-FR')}</span></div><Link className="text-link" to={activity.path}>Ouvrir</Link></div>)}
      </section>}
      <section className="dashboard-grid">
        <article className="panel"><div className="panel-heading"><div><p className="eyebrow">VUE D’ENSEMBLE</p><h2>Mes projets</h2></div><Link className="text-link" to="/projects">Tous les projets <span aria-hidden="true">↗</span></Link></div>
          {data.projects.length === 0 ? <p className="empty-state">Aucun projet pour le moment.</p> : data.projects.map((project) => {
            const progress = project.progress ?? 0
            return <Link className="project-row" key={project._id} to={`/projects/${project._id}`}><div className="project-row-icon">{project.title.charAt(0).toUpperCase()}</div><div className="project-row-main"><strong>{project.title}</strong><span>{statusLabels[project.status] || 'Planification'} · Échéance {new Date(project.deadline).toLocaleDateString()}</span><div className="progress-track"><div className="progress-value" style={{ width: `${progress}%` }} /></div></div><b>{progress}%</b></Link>
          })}
        </article>
        <article className="panel"><div className="panel-heading"><div><p className="eyebrow">À FAIRE</p><h2>Tâches récentes</h2></div><Link className="text-link" to="/tasks">Tout voir <span aria-hidden="true">↗</span></Link></div>
          {data.tasks.length === 0 ? <p className="empty-state">Aucune tâche ne vous est assignée.</p> : data.tasks.slice(0, 5).map((task) => <div className="task-row" key={task._id}><div><strong>{task.title}</strong><span>{task.project?.title || 'Projet'}</span></div><StatusBadge value={task.status} /></div>)}
        </article>
      </section>
    </>
  )
}

export default Dashboard
