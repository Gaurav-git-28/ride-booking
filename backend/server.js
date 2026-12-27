import 'dotenv/config'
import http from 'node:http'
import app from './src/app.js'
import connectToDB from './src/config/db.js'
import { initSocket } from './src/services/socket.service.js'

const { PORT = 4000, MONGO_URI, JWT_SECRET } = process.env

if (!MONGO_URI || !JWT_SECRET) {
  console.error('MONGO_URI and JWT_SECRET are required, see .env.example')
  process.exit(1)
}

const server = http.createServer(app)
initSocket(server)

await connectToDB(MONGO_URI)
server.listen(PORT, () => console.log(`Server is running on port ${PORT}`))
