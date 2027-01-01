import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api.js'
import PageHeading from '../components/PageHeading.jsx'

const statusLabels = {
  planning: 'Planification',
  in_progress: 'En cours',
  completed: 'Terminé',
  todo: 'À faire',
  done: 'Terminée',
}

function History() {
  const [activities, setActivities] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/history')
      .then(({ data }) => setActivities(data))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Impossible de charger l’historique.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
      <PageHeading eyebrow="ADMINISTRATION" title="Historique" description="Changements de statut des projets et des tâches." />
      {error && <p className="message message-error">{error}</p>}
      {loading ? <p className="loading-state">Chargement de l’historique…</p> : activities.length === 0 ? <section className="panel empty-state">Aucun changement de statut enregistré.</section> : <section className="panel">
        {activities.map((activity) => {
          const entityLabel = activity.entityType === 'task' ? 'la tâche' : 'le projet'
          return <article className="task-row" key={activity.id}>
            <div>
              <strong>{activity.actor?.name || 'Utilisateur'} a changé le statut de {entityLabel} « {activity.entityName} »</strong>
              <span>{statusLabels[activity.fromStatus] || activity.fromStatus} → {statusLabels[activity.toStatus] || activity.toStatus} · {activity.projectTitle} · {new Date(activity.createdAt).toLocaleString('fr-FR')}</span>
            </div>
            <Link className="text-link" to={`/projects/${activity.projectId}`}>Ouvrir</Link>
          </article>
        })}
      </section>}
    </>
  )
}

export default History
