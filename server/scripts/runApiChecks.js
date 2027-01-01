import dotenv from 'dotenv'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { spawn } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import User from '../models/User.js'
import Profile from '../models/Profile.js'
import Project from '../models/Project.js'
import Task from '../models/Task.js'
import Report from '../models/Report.js'

dotenv.config()

const originalUri = process.env.MONGODB_URI
if (!originalUri) throw new Error('MONGODB_URI est manquant')

const suffix = randomUUID().replaceAll('-', '')
const testDatabase = `teamflow_test_${suffix.slice(0, 16)}`
const testUri = originalUri.replace(
  /^(mongodb(?:\+srv)?:\/\/[^/]+\/)[^?]*/,
  `$1${testDatabase}`
)
if (testUri === originalUri) throw new Error('Impossible de préparer l’URI de la base de test')

process.env.MONGODB_URI = testUri
process.env.PORT = '5001'

const baseUrl = 'http://localhost:5001'
const adminEmail = `admin-${suffix}@example.test`
const memberEmail = `member-${suffix}@example.test`
const outsiderEmail = `outsider-${suffix}@example.test`
const testPassword = randomBytes(24).toString('base64url')
const userIds = []
const projectIds = []
let serverProcess
let passed = 0

function check(condition, name, detail = '') {
  if (!condition) throw new Error(`${name} : échec${detail ? ` (${detail})` : ''}`)
  passed += 1
  console.log(`OK ${passed} - ${name}`)
}

async function request(method, path, { token, body, expected } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  const data = await response.json().catch(() => ({}))
  if (expected !== undefined && response.status !== expected) {
    throw new Error(`${method} ${path} : attendu ${expected}, reçu ${response.status}`)
  }
  return { status: response.status, data }
}

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await request('GET', '/api/health')
      if (response.status === 200 && response.data.database === 'connected') return
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error('Le backend de test ne répond pas')
}

let adminToken
let memberToken
let outsiderToken
let memberId
let outsiderId
let projectId
let taskId
let secondTaskId
let reportId
let removableTaskId
let removableReportId

try {
  await mongoose.connect(testUri)
  const salt = await bcrypt.genSalt(10)
  const admin = await User.create({
    name: 'Admin test',
    email: adminEmail,
    password: await bcrypt.hash(testPassword, salt),
    role: 'admin',
  })
  userIds.push(admin._id)
  await mongoose.disconnect()

  serverProcess = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: process.env,
    stdio: 'ignore',
    windowsHide: true,
  })
  await waitForServer()
  const health = await request('GET', '/api/health', { expected: 200 })
  check(health.data.database === 'connected', 'Health et connexion DB de test')

  const shortPassword = await request('POST', '/api/auth/register', {
    expected: 400,
    body: { name: 'Mot de passe court', email: `short-${suffix}@example.test`, password: '12345' },
  })
  const invalidEmail = await request('POST', '/api/auth/register', {
    expected: 400,
    body: { name: 'Email invalide', email: 'adresse-invalide', password: testPassword },
  })
  check(shortPassword.status === 400 && invalidEmail.status === 400, 'Validation API du mot de passe et de l’email')

  const registration = await request('POST', '/api/auth/register', {
    expected: 201,
    body: { name: 'Membre test', email: memberEmail, password: testPassword, role: 'admin' },
  })
  memberId = registration.data.id
  memberToken = registration.data.token
  userIds.push(memberId)
  check(registration.data.role === 'user', 'Inscription force le rôle user')

  const duplicate = await request('POST', '/api/auth/register', {
    expected: 409,
    body: { name: 'Membre test', email: memberEmail, password: testPassword },
  })
  check(duplicate.status === 409, 'Inscription avec email dupliqué refusée')

  const memberLogin = await request('POST', '/api/auth/login', {
    expected: 200,
    body: { email: memberEmail, password: testPassword },
  })
  memberToken = memberLogin.data.token
  check(Boolean(memberToken), 'Connexion membre et génération JWT')

  const badLogin = await request('POST', '/api/auth/login', {
    expected: 401,
    body: { email: memberEmail, password: 'mauvais-mot-de-passe' },
  })
  check(badLogin.status === 401, 'Mot de passe incorrect refusé')

  const noToken = await request('GET', '/api/auth/me', { expected: 401 })
  const currentUser = await request('GET', '/api/auth/me', { token: memberToken, expected: 200 })
  check(noToken.status === 401 && currentUser.data.email === memberEmail, 'Route protégée sans token et avec token')

  const profileMissing = await request('GET', '/api/profile/me', { token: memberToken, expected: 404 })
  const profileUpdate = await request('PUT', '/api/profile/me', {
    token: memberToken,
    expected: 200,
    body: { bio: 'Profil de test', position: 'Étudiant', phone: '12345678' },
  })
  const invalidPhone = await request('PUT', '/api/profile/me', {
    token: memberToken,
    expected: 400,
    body: { phone: '1234' },
  })
  const profileRead = await request('GET', '/api/profile/me', { token: memberToken, expected: 200 })
  check(profileMissing.status === 404 && profileUpdate.data.phone === '12345678' && invalidPhone.status === 400 && profileRead.status === 200, 'CRUD profil et validation téléphone')

  const adminLogin = await request('POST', '/api/auth/login', {
    expected: 200,
    body: { email: adminEmail, password: testPassword },
  })
  adminToken = adminLogin.data.token
  check(Boolean(adminToken), 'Connexion admin de test')

  const adminUsers = await request('GET', '/api/users', { token: adminToken, expected: 200 })
  const userDenied = await request('GET', '/api/users', { token: memberToken, expected: 403 })
  const userRead = await request('GET', `/api/users/${memberId}`, { token: adminToken, expected: 200 })
  check(Array.isArray(adminUsers.data) && !('password' in userRead.data) && userDenied.status === 403, 'CRUD utilisateurs protégé et mot de passe masqué')

  const memberUpdate = await request('PUT', `/api/users/${memberId}`, {
    token: adminToken,
    expected: 200,
    body: { name: 'Membre modifié' },
  })
  check(memberUpdate.data.name === 'Membre modifié', 'Modification utilisateur par admin')

  const outsiderRegistration = await request('POST', '/api/auth/register', {
    expected: 201,
    body: { name: 'Visiteur test', email: outsiderEmail, password: testPassword },
  })
  outsiderId = outsiderRegistration.data.id
  outsiderToken = outsiderRegistration.data.token
  userIds.push(outsiderId)

  const createdProject = await request('POST', '/api/projects', {
    token: adminToken,
    expected: 201,
    body: { title: 'Projet API test', description: 'Projet temporaire', deadline: '2030-01-01' },
  })
  projectId = createdProject.data._id
  projectIds.push(projectId)
  check(createdProject.data.status === 'planning', 'Projet avec statut initial')
  check(Boolean(projectId), 'Création projet par admin')

  const projectMemberAdded = await request('POST', `/api/projects/${projectId}/members`, {
    token: adminToken,
    expected: 200,
    body: { userId: memberId },
  })
  const projectMemberList = await request('GET', '/api/projects', { token: memberToken, expected: 200 })
  const projectDetail = await request('GET', `/api/projects/${projectId}`, { token: memberToken, expected: 200 })
  const outsiderProject = await request('GET', `/api/projects/${projectId}`, { token: outsiderToken, expected: 403 })
  check(projectMemberAdded.status === 200 && projectMemberList.data.length === 1 && projectDetail.data._id === projectId && outsiderProject.status === 403, 'Membres et accès projet')

  const projectUpdate = await request('PUT', `/api/projects/${projectId}`, {
    token: adminToken,
    expected: 200,
    body: { title: 'Projet API modifié' },
  })
  const projectMembersRejected = await request('PUT', `/api/projects/${projectId}`, {
    token: adminToken,
    expected: 400,
    body: { members: [] },
  })
  check(projectUpdate.data.title === 'Projet API modifié' && projectMembersRejected.status === 400, 'Modification projet et gestion séparée des membres')

  const projectStatusUpdate = await request('PATCH', `/api/projects/${projectId}/status`, {
    token: memberToken,
    expected: 200,
    body: { status: 'in_progress' },
  })
  const outsiderStatusDenied = await request('PATCH', `/api/projects/${projectId}/status`, {
    token: outsiderToken,
    expected: 403,
    body: { status: 'completed' },
  })
  const memberHistoryDenied = await request('GET', '/api/history', { token: memberToken, expected: 403 })
  const adminHistory = await request('GET', '/api/history', { token: adminToken, expected: 200 })
  check(projectStatusUpdate.data.status === 'in_progress' && outsiderStatusDenied.status === 403 && memberHistoryDenied.status === 403 && adminHistory.data.some((entry) => entry.entityType === 'project' && entry.fromStatus === 'planning' && entry.toStatus === 'in_progress' && entry.actor?._id === memberId), 'Historique statut projet réservé admin')

  const taskCreated = await request('POST', '/api/tasks', {
    token: adminToken,
    expected: 201,
    body: {
      title: 'Tâche API test',
      description: 'Tâche temporaire',
      project: projectId,
      assignedTo: memberId,
      dueDate: '2030-01-01',
    },
  })
  taskId = taskCreated.data._id
  check(Boolean(taskId), 'Création tâche assignée à un membre du projet')

  const taskInvalidAssignee = await request('POST', '/api/tasks', {
    token: adminToken,
    expected: 400,
    body: { title: 'Tâche invalide', description: 'Test', project: projectId, assignedTo: outsiderId, dueDate: '2030-01-01' },
  })
  const taskRead = await request('GET', `/api/tasks/${taskId}`, { token: memberToken, expected: 200 })
  const taskList = await request('GET', '/api/tasks', { token: memberToken, expected: 200 })
  const taskUpdate = await request('PUT', `/api/tasks/${taskId}`, {
    token: adminToken,
    expected: 200,
    body: { priority: 'high' },
  })
  const statusUpdate = await request('PATCH', `/api/tasks/${taskId}/status`, {
    token: memberToken,
    expected: 200,
    body: { status: 'in_progress' },
  })
  const taskAdminDenied = await request('PUT', `/api/tasks/${taskId}`, {
    token: memberToken,
    expected: 403,
    body: { title: 'Interdit' },
  })
  check(taskInvalidAssignee.status === 400 && taskRead.status === 200 && taskList.data.length === 1 && taskUpdate.data.priority === 'high' && statusUpdate.data.status === 'in_progress' && taskAdminDenied.status === 403, 'CRUD tâches, permissions et statut')

  await request('POST', `/api/projects/${projectId}/members`, {
    token: adminToken,
    expected: 200,
    body: { userId: outsiderId },
  })
  const secondTask = await request('POST', '/api/tasks', {
    token: adminToken,
    expected: 201,
    body: {
      title: 'Tâche terminée pour un autre membre',
      description: 'Vérifie le calcul global de progression du projet',
      project: projectId,
      assignedTo: outsiderId,
      status: 'done',
      dueDate: '2030-01-01',
    },
  })
  secondTaskId = secondTask.data._id
  const memberProjects = await request('GET', '/api/projects', { token: memberToken, expected: 200 })
  const memberTasksAfterOtherAssignment = await request('GET', '/api/tasks', { token: memberToken, expected: 200 })
  const memberProject = memberProjects.data.find((project) => project._id === projectId)
  check(memberProject?.taskCount === 2 && memberProject.completedTaskCount === 1 && memberProject.progress === 50 && memberTasksAfterOtherAssignment.data.length === 1, 'Progression projet calculée avec les tâches de toute l’équipe')

  const outsiderRemoved = await request('DELETE', `/api/projects/${projectId}/members/${outsiderId}`, {
    token: adminToken,
    expected: 200,
  })
  const outsiderProjectAfterRemoval = await request('GET', `/api/projects/${projectId}`, {
    token: outsiderToken,
    expected: 403,
  })
  check(outsiderRemoved.status === 200 && outsiderProjectAfterRemoval.status === 403, 'Retrait du membre et révocation de l’accès projet')

  const taskHistory = await request('GET', '/api/history', { token: adminToken, expected: 200 })
  check(taskHistory.data.some((entry) => entry.entityType === 'task' && entry.entityId === taskId && entry.fromStatus === 'todo' && entry.toStatus === 'in_progress' && entry.actor?._id === memberId), 'Changement statut tâche enregistré dans historique admin')

  const reportCreated = await request('POST', '/api/reports', {
    token: memberToken,
    expected: 201,
    body: { title: 'Rapport API test', content: 'Contenu temporaire', project: projectId },
  })
  reportId = reportCreated.data._id
  const reportList = await request('GET', '/api/reports', { token: memberToken, expected: 200 })
  const reportRead = await request('GET', `/api/reports/${reportId}`, { token: memberToken, expected: 200 })
  const outsiderReport = await request('POST', '/api/reports', {
    token: outsiderToken,
    expected: 403,
    body: { title: 'Refusé', content: 'Test', project: projectId },
  })
  const reportEditDenied = await request('PUT', `/api/reports/${reportId}`, {
    token: outsiderToken,
    expected: 403,
    body: { title: 'Interdit' },
  })
  const reportUpdate = await request('PUT', `/api/reports/${reportId}`, {
    token: memberToken,
    expected: 200,
    body: { title: 'Rapport modifié' },
  })
  const reportDeleteDenied = await request('DELETE', `/api/users/${memberId}`, { token: adminToken, expected: 409 })
  check(reportList.data.length === 1 && reportRead.status === 200 && outsiderReport.status === 403 && reportEditDenied.status === 403 && reportUpdate.data.title === 'Rapport modifié' && reportDeleteDenied.status === 409, 'Rapports, auteur, accès membre et blocage suppression utilisateur')

  const reportForDelete = await request('POST', '/api/reports', {
    token: memberToken,
    expected: 201,
    body: { title: 'Rapport à supprimer', content: 'Test', project: projectId },
  })
  removableReportId = reportForDelete.data._id
  const reportDelete = await request('DELETE', `/api/reports/${removableReportId}`, { token: memberToken, expected: 200 })
  check(reportDelete.status === 200, 'Suppression rapport par son auteur')

  const extraTask = await request('POST', '/api/tasks', {
    token: adminToken,
    expected: 201,
    body: { title: 'Tâche à supprimer', description: 'Test', project: projectId, dueDate: '2030-01-01' },
  })
  removableTaskId = extraTask.data._id
  const taskDelete = await request('DELETE', `/api/tasks/${removableTaskId}`, { token: adminToken, expected: 200 })
  check(taskDelete.status === 200, 'Suppression tâche par admin')

  const removeMember = await request('DELETE', `/api/projects/${projectId}/members/${memberId}`, {
    token: adminToken,
    expected: 200,
  })
  const taskAfterUnassign = await request('GET', `/api/tasks/${taskId}`, { token: adminToken, expected: 200 })
  check(removeMember.status === 200 && !taskAfterUnassign.data.assignedTo, 'Retrait membre et désassignation tâche')

  const projectDelete = await request('DELETE', `/api/projects/${projectId}`, { token: adminToken, expected: 200 })
  const taskAfterProjectDelete = await request('GET', `/api/tasks/${taskId}`, { token: adminToken, expected: 404 })
  const secondTaskAfterProjectDelete = await request('GET', `/api/tasks/${secondTaskId}`, { token: adminToken, expected: 404 })
  const reportAfterProjectDelete = await request('GET', `/api/reports/${reportId}`, { token: adminToken, expected: 404 })
  check(projectDelete.status === 200 && taskAfterProjectDelete.status === 404 && secondTaskAfterProjectDelete.status === 404 && reportAfterProjectDelete.status === 404, 'Suppression projet en cascade')

  const memberDelete = await request('DELETE', `/api/users/${memberId}`, { token: adminToken, expected: 200 })
  const outsiderDelete = await request('DELETE', `/api/users/${outsiderId}`, { token: adminToken, expected: 200 })
  check(memberDelete.status === 200 && outsiderDelete.status === 200, 'Suppression utilisateurs sans rapports')

  console.log(`Résultat : ${passed} contrôles API réussis`)
} catch (error) {
  console.error(`Échec du test API : ${error.message}`)
  process.exitCode = 1
} finally {
  if (serverProcess && !serverProcess.killed) serverProcess.kill()

  await mongoose.connect(testUri).catch(() => {})
  if (mongoose.connection.readyState === 1) {
    if (projectIds.length) {
      await Task.deleteMany({ project: { $in: projectIds } })
      await Report.deleteMany({ project: { $in: projectIds } })
      await Project.deleteMany({ _id: { $in: projectIds } })
    }
    if (userIds.length) {
      await Profile.deleteMany({ user: { $in: userIds } })
      await Task.deleteMany({ assignedTo: { $in: userIds } })
      await Report.deleteMany({ author: { $in: userIds } })
      await Project.updateMany({}, { $pull: { members: { $in: userIds } } })
      await User.deleteMany({ _id: { $in: userIds } })
    }
    await mongoose.connection.dropDatabase().catch(() => {})
    await mongoose.disconnect()
  }
}
