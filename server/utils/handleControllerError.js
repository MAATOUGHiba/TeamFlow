export function handleControllerError(res, error) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: 'Les données envoyées sont invalides' })
  }

  if (error.code === 11000) {
    return res.status(409).json({ message: 'Cette donnée existe déjà' })
  }

  console.error('Erreur pendant le traitement de la requête')
  return res.status(500).json({ message: 'Erreur interne du serveur' })
}
