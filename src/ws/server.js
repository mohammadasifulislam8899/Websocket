import { WebSocket, WebSocketServer } from "ws"
import { wsArcjet } from "../arcjet.js"

const matchSubscribers = new Map()

function subscribe(matchId, socket) {
    if (!matchSubscribers.has(matchId)) {
        matchSubscribers.set(matchId, new Set())
    }

    matchSubscribers.get(matchId).add(socket)
}

function unSubscribe(matchId, socket) {
    const subscribers = matchSubscribers.get(matchId)

    if (!subscribers) return

    subscribers.delete(socket)

    if (subscribers.size === 0) {
        matchSubscribers.delete(matchId)
    }
}

function cleanUpSubscription(socket) {
    for (const matchId of socket.subscriptions) {
        unSubscribe(matchId, socket)
    }
}

function sendJson(socket, payload) {
    if (socket.readyState !== WebSocket.OPEN) return
    socket.send(JSON.stringify(payload))
}

function broadcastToAll(wss, payload) {
    const message = JSON.stringify(payload)

    for (const client of wss.clients) {
        if (client.readyState !== WebSocket.OPEN) continue
        client.send(message)
    }
}

function broadcastToMatch(matchId, payload) {
    const subscribers = matchSubscribers.get(matchId)

    if (!subscribers || subscribers.size === 0) return

    const message = JSON.stringify(payload)

    for (const client of subscribers) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message)
        }
    }
}

function handleMessage(socket, data) {
    let message

    try {
        message = JSON.parse(data.toString())
    } catch {
        sendJson(socket, { type: "error", message: "Invalid JSON" })
        return
    }

    // subscribe
    if (message?.type === "subscribe" && typeof message.matchId === "string") {
        subscribe(message.matchId, socket)

        socket.subscriptions.add(message.matchId)

        sendJson(socket, {
            type: "subscribed",
            matchId: message.matchId
        })

        return
    }

    // unsubscribe
    if (message?.type === "unsubscribe" && typeof message.matchId === "string") {
        unSubscribe(message.matchId, socket)

        socket.subscriptions.delete(message.matchId)

        sendJson(socket, {
            type: "unsubscribed",
            matchId: message.matchId
        })

        return
    }

    sendJson(socket, {
        type: "error",
        message: "Unknown message type"
    })
}

export function attachWebSocketServer(server) {
    const wss = new WebSocketServer({
        server,
        path: "/ws",
        maxPayload: 1024 * 1024
    })

    wss.on("connection", async (socket, req) => {

        // Arcjet protection
        if (wsArcjet) {
            try {
                const decision = await wsArcjet.protect(req)

                if (decision.isDenied()) {
                    const code = decision.reason.isRateLimit() ? 1013 : 1008
                    socket.close(code, "Blocked by Arcjet")
                    return
                }

            } catch (error) {
                console.error("WS Arcjet error:", error)
                socket.close(1001, "Security error")
                return
            }
        }

        socket.isAlive = true
        socket.subscriptions = new Set()

        socket.on("pong", () => {
            socket.isAlive = true
        })

        sendJson(socket, {
            type: "welcome",
            message: "Connected"
        })

        socket.on("message", (data) => {
            handleMessage(socket, data)
        })

        socket.on("error", () => {
            socket.terminate()
        })

        socket.on("close", () => {
            cleanUpSubscription(socket)
        })
    })

    // heartbeat
    const interval = setInterval(() => {
        wss.clients.forEach((ws) => {
            if (ws.isAlive === false) return ws.terminate()

            ws.isAlive = false
            ws.ping()
        })
    }, 30000)

    wss.on("close", () => clearInterval(interval))

    function broadcastMatchCreated(match) {
        broadcastToAll(wss, {
            type: "match_created",
            data: match
        })
    }

    function broadcastCommentary(matchId, comment) {
        broadcastToMatch(matchId, {
            type: "commentary",
            data: comment
        })
    }

    return {
        broadcastMatchCreated,
        broadcastCommentary
    }
}