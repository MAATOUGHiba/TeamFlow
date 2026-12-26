import mongoose from 'mongoose'

async function connectDB() {
  const mongoUri = process.env.MONGODB_URI

  if (!mongoUri) {
    throw new Error('La variable MONGODB_URI est absente du fichier .env.')
  }

  await mongoose.connect(mongoUri)
  console.log('Connexion à MongoDB réussie.')
}

export default connectDB
