import express from 'express'
import 'dotenv/config'
import http from 'http'
import { matchRouter } from './routes/matches.js'
import { commentaryRouter } from './routes/commentary.js'
import { attachWebSocketServer } from './ws/server.js'
import { securityMiddleWare } from './arcjet.js'

const PORT = Number(process.env.PORT) || 8000
const HOST = process.env.HOST || '0.0.0.0'

const app = express()
const server = http.createServer(app)

app.use(express.json())

app.get('/', (req, res) => {
    res.json({ status: "I'm Okay baby" })
})

// Arcjet HTTP middleware
app.use(securityMiddleWare())

app.use('/matches', matchRouter)
app.use('/matches', commentaryRouter)

// WebSocket
const { broadcastMatchCreated, broadcastCommentary } = attachWebSocketServer(server)
app.locals.broadcastMatchCreated = broadcastMatchCreated
app.locals.broadcastCommentary = broadcastCommentary

server.listen(PORT, HOST, () => {
    const baseUrl = `http://localhost:${PORT}`

    console.log(`Server running at ${baseUrl}`)
    console.log(`WS running at ws://localhost:${PORT}/ws`)
})