// Runs a MongoDB on port 27017 for people who don't have one installed.
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { MongoMemoryServer } from 'mongodb-memory-server'

const dbPath = path.join(homedir(), '.ryvo-db')
mkdirSync(dbPath, { recursive: true })

console.log('Starting MongoDB (the first run downloads it, which takes a while)')
const mongod = await MongoMemoryServer.create({
  instance: { port: 27017, dbPath, storageEngine: 'wiredTiger' },
})
console.log(`MongoDB is running at ${mongod.getUri()}, data is in ${dbPath}`)

process.on('SIGINT', async () => {
  await mongod.stop({ doCleanup: false })
  process.exit()
})
