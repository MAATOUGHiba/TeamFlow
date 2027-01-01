import { useEffect, useState } from 'react'
import api from '../api.js'
import PageHeading from '../components/PageHeading.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

function MyTasks() {
  const [tasks, setTasks] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadTasks() {
    try {
      const { data } = await api.get('/tasks')
      setTasks(data)
    } catch {
      setError('Impossible de charger les tâches.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadTasks() }, [])

  async function changeStatus(taskId, status) {
    setError('')
    try {
      await api.patch(`/tasks/${taskId}/status`, { status })
      await loadTasks()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Mise à jour du statut impossible.')
    }
  }

  return (
    <>
      <PageHeading eyebrow="SUIVI PERSONNEL" title="Mes tâches" description="Mets à jour le statut des tâches qui te sont assignées." />
      {error && <p className="message message-error">{error}</p>}
      {loading ? <p className="loading-state">Chargement des tâches…</p> : tasks.length === 0 ? <div className="panel empty-state">Aucune tâche ne t’est assignée.</div> : <section className="panel task-list">{tasks.map((task) => <article className="task-list-item" key={task._id}><div className="task-list-copy"><div className="task-list-title"><h2>{task.title}</h2><StatusBadge value={task.priority} /></div><p>{task.description}</p><span>{task.project?.title || 'Projet'} · Échéance {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'non définie'}</span></div><label className="status-select-label">Statut<select value={task.status} onChange={(event) => changeStatus(task._id, event.target.value)}><option value="todo">À faire</option><option value="in_progress">En cours</option><option value="done">Terminée</option></select></label></article>)}</section>}
    </>
  )
}

export default MyTasks
