import mongoose from 'mongoose'

export default async function connectToDB(uri) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
    // The "one active ride" rule depends on unique indexes, so wait for them.
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
    console.log('Connected to DB')
  } catch (error) {
    console.error('Error connecting to DB:', error.message)
    process.exit(1)
  }
}
