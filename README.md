# TeamFlow

TeamFlow est une application MERN de gestion de projets, d’équipes, de tâches et de rapports. Le code est organisé pour rester lisible et pour permettre d’expliquer les principales parties pendant une soutenance.

## Fonctionnalités

- Inscription et connexion avec mot de passe haché et jeton JWT
- Rôles administrateur et membre
- Gestion des utilisateurs par l’administrateur
- Création, modification et suppression de projets
- Ajout et retrait des membres d’un projet
- Création, modification, suppression et attribution des tâches
- Mise à jour du statut des tâches par leur responsable
- Rapports d’avancement associés à un projet et à leur auteur
- Profil personnel avec validation du numéro de téléphone
- Historique des changements de statut, visible par l’administrateur
- Tableau de bord avec indicateurs de tâches et progression des projets
- Thème clair et sombre

## Technologies

Le backend utilise Node.js, Express, MongoDB Atlas, Mongoose, bcryptjs, jsonwebtoken, dotenv et cors. Le frontend utilise React, Vite, React Router, Redux Toolkit, Context et Axios.

## Organisation

```text
TeamFlow/
├── client/
│   └── src/
│       ├── components/       # Mise en page et composants partagés
│       ├── context/          # Thème clair et sombre
│       ├── features/auth/    # État global de la session
│       └── pages/            # Pages React
├── docs/                     # Cahier des charges et supports du cours
├── server/
│   ├── config/               # Connexion MongoDB
│   ├── controllers/          # Logique des requêtes
│   ├── middlewares/          # Authentification et rôles
│   ├── models/               # Modèles Mongoose
│   ├── routes/               # Routes Express
│   ├── scripts/              # Création admin et tests API
│   └── postman/              # Collection et environnement Postman
└── README.md
```

## Modèles et relations

| Modèle | Rôle et relations |
|---|---|
| `User` | Compte avec nom, email unique, mot de passe haché et rôle |
| `Profile` | Profil unique d’un utilisateur, lié par `user` |
| `Project` | Projet créé par un utilisateur et contenant plusieurs membres |
| `Task` | Tâche liée à un projet et éventuellement assignée à un membre de ce projet |
| `Report` | Rapport lié à un projet et à son auteur |

La relation entre `Project` et `User` est plusieurs-à-plusieurs. Un projet contient un tableau de références `members`. Un utilisateur peut être membre de plusieurs projets. Les contrôleurs utilisent `.populate()` pour retourner les informations associées.

```text
User 1 ─── 1 Profile
User N ─── N Project
Project 1 ─── N Task
Project 1 ─── N Report
User 1 ─── N Report (auteur)
```

Les cinq modèles Mongoose sont `User`, `Profile`, `Project`, `Task` et `Report`. L’historique des statuts est stocké dans le document `Project`, donc il ne crée pas de sixième modèle métier.

## Règles principales

- L’inscription publique crée toujours un membre avec le rôle `user`.
- Seul un administrateur peut créer et modifier les projets et gérer leurs membres.
- Une tâche ne peut être attribuée qu’à un membre de son projet.
- Un membre peut changer le statut de ses propres tâches.
- Un membre ne consulte que les projets auxquels il appartient.
- Un rapport peut être modifié par son auteur ou par un administrateur.
- Le retrait d’un membre désassigne ses tâches du projet.
- La suppression d’un projet supprime ses tâches et ses rapports.
- Un utilisateur qui possède des rapports ne peut pas être supprimé.

## Installation et lancement local

Il faut Node.js et un accès à MongoDB Atlas. Les commandes ci-dessous sont prévues pour PowerShell.

### Backend

```powershell
Set-Location 'D:\MERN Stack\projet_TeamFlow\server'
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
npm run dev
```

Le fichier local `server/.env` doit définir `PORT`, `MONGODB_URI`, `JWT_SECRET` et `CORS_ORIGINS`. Utilise une URI MongoDB Atlas valide et une clé JWT longue. Ne copie jamais les valeurs réelles dans ce README ni dans Git.

Le backend écoute par défaut sur `http://localhost:5000`. Vérifie la connexion avec `http://localhost:5000/api/health`.

### Frontend

```powershell
Set-Location 'D:\MERN Stack\projet_TeamFlow\client'
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
npm run dev
```

Pour le développement local, `client/.env` utilise `VITE_API_URL=http://localhost:5000/api`. Le frontend Vite affiche ensuite son adresse locale, habituellement `http://localhost:5173`.

### Création initiale de l’administrateur

Le script `npm run seed:admin` crée un compte administrateur uniquement si son adresse email n’existe pas déjà. Il lit `ADMIN_NAME`, `ADMIN_EMAIL` et `ADMIN_PASSWORD` dans les variables d’environnement locales. Ne mets pas de vrais identifiants dans les fichiers suivis par Git.

## Tests et Postman

Pour lancer les vérifications API complètes :

```powershell
Set-Location 'D:\MERN Stack\projet_TeamFlow\server'
npm run test:api
```

Le script utilise une base MongoDB temporaire avec un nom aléatoire, puis la supprime. Le compte Atlas utilisé doit pouvoir créer et supprimer cette base de test.

La collection Postman se trouve dans `server/postman/TeamFlow.postman_collection.json`. L’environnement local est dans `server/postman/TeamFlow-local.postman_environment.json`. Renseigne les variables sensibles directement dans Postman et ne les exporte pas avec des valeurs réelles.

## API principale

| Méthode | Route | Accès | Usage |
|---|---|---|---|
| `GET` | `/api/health` | Public | État du serveur et de MongoDB |
| `POST` | `/api/auth/register` | Public | Inscription membre |
| `POST` | `/api/auth/login` | Public | Connexion et émission JWT |
| `GET` | `/api/projects` | Connecté | Liste des projets accessibles |
| `POST` | `/api/projects` | Admin | Créer un projet |
| `POST` | `/api/projects/:id/members` | Admin | Ajouter un membre |
| `GET` | `/api/tasks` | Connecté | Liste des tâches accessibles |
| `PATCH` | `/api/tasks/:id/status` | Responsable ou admin | Changer le statut d’une tâche |
| `GET` | `/api/reports` | Connecté | Rapports accessibles |
| `GET` | `/api/history` | Admin | Historique des changements de statut |

Les autres routes de lecture, modification et suppression sont définies dans `server/routes/`.

## Déploiement

- Frontend Vercel : [TeamFlow](https://team-flow-one-gamma.vercel.app/)
- API Render : [Endpoint de santé](https://teamflow-936m.onrender.com/api/health)
- Base de données : MongoDB Atlas, base `teamflow`

Les variables de production sont configurées dans Vercel et Render. `server/.env` et `client/.env` restent locaux et ne doivent pas être poussés sur GitHub.
