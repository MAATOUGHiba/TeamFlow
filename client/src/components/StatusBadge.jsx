const labels = { todo: 'À faire', in_progress: 'En cours', done: 'Terminée', low: 'Basse', medium: 'Moyenne', high: 'Haute' }

function StatusBadge({ value }) {
  return <span className={`status-badge status-${value}`}>{labels[value] || value}</span>
}

export default StatusBadge
