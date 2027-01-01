import { Link } from 'react-router-dom'

function NotFound() {
  return <main className="not-found"><span className="eyebrow">ERREUR 404</span><h1>Cette page n’existe pas.</h1><p className="page-description">Le lien demandé est peut-être incorrect ou a été déplacé.</p><Link className="button button-primary" to="/dashboard">Retour à TeamFlow</Link></main>
}

export default NotFound
