import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../api.js'
import PageHeading from '../components/PageHeading.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

function ProjectDetail() {
  const { id } = useParams()
  const isAdmin = useSelector((state) => state.auth.user?.role === 'admin')
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [reports, setReports] = useState([])
  const [availableUsers, setAvailableUsers] = useState([])
  const [memberToAdd, setMemberToAdd] = useState('')
  const [isEditingProject, setIsEditingProject] = useState(false)
  const [editForm, setEditForm] = useState({ title: '', description: '', deadline: '' })
  const [taskForm, setTaskForm] = useState({ title: '', description: '', assignedTo: '', dueDate: '', priority: 'medium' })
  const [editingTaskId, setEditingTaskId] = useState('')
  const [taskEditForm, setTaskEditForm] = useState({ title: '', description: '', assignedTo: '', dueDate: '', priority: 'medium', status: 'todo' })
  const [reportForm, setReportForm] = useState({ title: '', content: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [projectStatus, setProjectStatus] = useState('planning')

  async function loadProject() {
    try {
      const requests = [api.get(`/projects/${id}`), api.get('/tasks'), api.get('/reports')]
      if (isAdmin) requests.push(api.get('/users'))
      const [projectResponse, tasksResponse, reportsResponse, usersResponse] = await Promise.all(requests)
      setProject(projectResponse.data)
      setProjectStatus(projectResponse.data.status || 'planning')
      setTasks(tasksResponse.data.filter((task) => task.project?._id === id))
      setReports(reportsResponse.data.filter((report) => report.project?._id === id))
      setAvailableUsers(isAdmin ? usersResponse.data.filter((user) => user.role === 'user') : [])
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Impossible de charger le projet.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadProject() }, [id])

  async function updateProjectStatus(event) {
    const status = event.target.value
    setProjectStatus(status)
    setError('')
    setNotice('')
    try {
      const { data } = await api.patch(`/projects/${id}/status`, { status })
      setProject(data)
      setNotice('Statut du projet enregistré.')
    } catch (requestError) {
      setProjectStatus(project.status || 'planning')
      setError(requestError.response?.data?.message || 'Modification du statut impossible.')
    }
  }

  async function addProjectMember(event) {
    event.preventDefault()
    if (!memberToAdd) return
    setError('')
    setNotice('')
    try {
      await api.post(`/projects/${id}/members`, { userId: memberToAdd })
      setMemberToAdd('')
      setNotice('Membre ajouté au projet.')
      await loadProject()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Ajout du membre impossible.')
    }
  }

  async function removeProjectMember(member) {
    if (!window.confirm(`Retirer ${member.name} du projet ? Ses tâches seront désassignées.`)) return
    setError('')
    setNotice('')
    try {
      await api.delete(`/projects/${id}/members/${member._id}`)
      setNotice('Membre retiré du projet.')
      await loadProject()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Retrait du membre impossible.')
    }
  }

  function startProjectEdit() {
    setEditForm({
      title: project.title,
      description: project.description,
      deadline: project.deadline ? new Date(project.deadline).toISOString().slice(0, 10) : '',
    })
    setError('')
    setNotice('')
    setIsEditingProject(true)
  }

  async function updateProject(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    try {
      const { data } = await api.put(`/projects/${id}`, editForm)
      setProject(data)
      setIsEditingProject(false)
      setNotice('Projet modifié avec succès.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Modification du projet impossible.')
    }
  }

  function startTaskEdit(task) {
    setEditingTaskId(task._id)
    setTaskEditForm({
      title: task.title,
      description: task.description,
      assignedTo: task.assignedTo?._id || '',
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : '',
      priority: task.priority,
      status: task.status,
    })
    setError('')
    setNotice('')
  }

  async function updateTask(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    try {
      await api.put(`/tasks/${editingTaskId}`, {
        ...taskEditForm,
        project: id,
        assignedTo: taskEditForm.assignedTo || null,
      })
      setEditingTaskId('')
      setNotice('Tâche modifiée avec succès.')
      await loadProject()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Modification de la tâche impossible.')
    }
  }

  async function createTask(event) {
    event.preventDefault()
    setError('')
    try {
      await api.post('/tasks', { ...taskForm, project: id, assignedTo: taskForm.assignedTo || undefined })
      setTaskForm({ title: '', description: '', assignedTo: '', dueDate: '', priority: 'medium' })
      await loadProject()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Création de la tâche impossible.')
    }
  }

  async function createReport(event) {
    event.preventDefault()
    setError('')
    try {
      await api.post('/reports', { ...reportForm, project: id })
      setReportForm({ title: '', content: '' })
      await loadProject()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Création du rapport impossible.')
    }
  }

  if (loading) return <p className="loading-state">Chargement du projet…</p>
  if (!project) return <><PageHeading title="Projet indisponible" /><p className="message message-error">{error || 'Ce projet est introuvable.'}</p><Link className="text-link" to="/projects">Retour aux projets</Link></>

  return (
    <>
      <Link className="back-link" to="/projects">← Tous les projets</Link>
      <PageHeading eyebrow="DÉTAIL DU PROJET" title={project.title} description={project.description} />
      {error && <p className="message message-error">{error}</p>}
      {notice && <p className="message message-success">{notice}</p>}
      {isAdmin && <section className="panel form-panel">
        <div className="panel-heading"><div><p className="eyebrow">ADMINISTRATION</p><h2>Informations du projet</h2></div>
          {!isEditingProject && <button className="button button-quiet" type="button" onClick={startProjectEdit}>Modifier le projet</button>}
        </div>
        {isEditingProject && <form className="form-stack compact-form" onSubmit={updateProject}>
          <label>Nom du projet<input value={editForm.title} onChange={(event) => setEditForm({ ...editForm, title: event.target.value })} required /></label>
          <label>Description<textarea rows="3" value={editForm.description} onChange={(event) => setEditForm({ ...editForm, description: event.target.value })} required /></label>
          <label>Échéance<input type="date" value={editForm.deadline} onChange={(event) => setEditForm({ ...editForm, deadline: event.target.value })} required /></label>
          <div className="topbar-actions"><button className="button button-primary">Enregistrer</button><button className="button button-quiet" type="button" onClick={() => setIsEditingProject(false)}>Annuler</button></div>
        </form>}
      </section>}
      {isAdmin && <section className="panel form-panel">
        <div className="panel-heading"><div><p className="eyebrow">ADMINISTRATION</p><h2>Membres du projet</h2></div></div>
        {project.members.length === 0 ? <p className="empty-state">Aucun membre ajouté. Ajoute un membre pour pouvoir lui assigner des tâches.</p> : project.members.map((member) => <div className="task-row" key={member._id}><div><strong>{member.name}</strong><span>{member.email}</span></div><button className="button button-danger-quiet" type="button" onClick={() => removeProjectMember(member)}>Retirer</button></div>)}
        <form className="inline-form" onSubmit={addProjectMember}>
          <label>Ajouter un membre<select value={memberToAdd} onChange={(event) => setMemberToAdd(event.target.value)} required><option value="">Choisir un membre</option>{availableUsers.filter((user) => !project.members.some((member) => member._id === user._id)).map((user) => <option key={user._id} value={user._id}>{user.name} — {user.email}</option>)}</select></label>
          <button className="button button-primary" disabled={!memberToAdd}>Ajouter</button>
        </form>
      </section>}
      <section className="panel project-info"><div><span className="muted-label">ÉCHÉANCE</span><strong>{new Date(project.deadline).toLocaleDateString()}</strong></div><div><span className="muted-label">CRÉÉ PAR</span><strong>{project.createdBy?.name || 'Admin'}</strong></div><div><span className="muted-label">MEMBRES</span><strong>{project.members.map((member) => member.name).join(', ') || 'Aucun membre ajouté'}</strong></div></section>
      <section className="panel form-panel">
        <label>Statut du projet<select aria-label="Statut du projet" value={projectStatus} onChange={updateProjectStatus}><option value="planning">Planification</option><option value="in_progress">En cours</option><option value="completed">Terminé</option></select></label>
      </section>
      <section className="detail-grid">
        <article className="panel"><div className="panel-heading"><div><p className="eyebrow">SUIVI</p><h2>Tâches du projet</h2></div></div>
          {tasks.length === 0 ? <p className="empty-state">Aucune tâche visible pour ce projet.</p> : tasks.map((task) => <div className="task-row" key={task._id}><div><strong>{task.title}</strong><span>{task.assignedTo?.name || 'Non assignée'} · {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : ''}</span></div><StatusBadge value={task.status} />{isAdmin && <button className="button button-quiet" type="button" onClick={() => startTaskEdit(task)}>Modifier</button>}</div>)}
          {isAdmin && editingTaskId && <form className="form-stack compact-form" onSubmit={updateTask}>
            <h3>Modifier la tâche</h3>
            <label>Titre<input value={taskEditForm.title} onChange={(event) => setTaskEditForm({ ...taskEditForm, title: event.target.value })} required /></label>
            <label>Description<textarea rows="3" value={taskEditForm.description} onChange={(event) => setTaskEditForm({ ...taskEditForm, description: event.target.value })} required /></label>
            <label>Assigner à<select value={taskEditForm.assignedTo} onChange={(event) => setTaskEditForm({ ...taskEditForm, assignedTo: event.target.value })}><option value="">Non assignée</option>{project.members.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}</select></label>
            <label>Échéance<input type="date" value={taskEditForm.dueDate} onChange={(event) => setTaskEditForm({ ...taskEditForm, dueDate: event.target.value })} required /></label>
            <label>Priorité<select value={taskEditForm.priority} onChange={(event) => setTaskEditForm({ ...taskEditForm, priority: event.target.value })}><option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option></select></label>
            <label>Statut<select value={taskEditForm.status} onChange={(event) => setTaskEditForm({ ...taskEditForm, status: event.target.value })}><option value="todo">À faire</option><option value="in_progress">En cours</option><option value="done">Terminée</option></select></label>
            <div className="topbar-actions"><button className="button button-primary">Enregistrer</button><button className="button button-quiet" type="button" onClick={() => setEditingTaskId('')}>Annuler</button></div>
          </form>}
          {isAdmin && <form className="form-stack compact-form" onSubmit={createTask}><h3>Ajouter une tâche</h3><label>Titre<input value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} required /></label><label>Description<input value={taskForm.description} onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })} required /></label><label>Assigner à<select value={taskForm.assignedTo} onChange={(event) => setTaskForm({ ...taskForm, assignedTo: event.target.value })}><option value="">Non assignée</option>{project.members.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}</select></label><label>Échéance<input type="date" value={taskForm.dueDate} onChange={(event) => setTaskForm({ ...taskForm, dueDate: event.target.value })} required /></label><label>Priorité<select value={taskForm.priority} onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}><option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option></select></label><button className="button button-primary">Créer la tâche</button></form>}
        </article>
        <article className="panel"><div className="panel-heading"><div><p className="eyebrow">COMMUNICATION</p><h2>Rapports d’avancement</h2></div></div>
          {reports.length === 0 ? <p className="empty-state">Aucun rapport pour le moment.</p> : reports.map((report) => <div className="report-card" key={report._id}><strong>{report.title}</strong><span>Par {report.author?.name || 'Membre'}</span><p>{report.content}</p></div>)}
          <form className="form-stack compact-form" onSubmit={createReport}><h3>Rédiger un rapport</h3><label>Titre<input value={reportForm.title} onChange={(event) => setReportForm({ ...reportForm, title: event.target.value })} required /></label><label>Contenu<textarea rows="4" value={reportForm.content} onChange={(event) => setReportForm({ ...reportForm, content: event.target.value })} required /></label><button className="button button-primary">Publier le rapport</button></form>
        </article>
      </section>
    </>
  )
}

export default ProjectDetail
