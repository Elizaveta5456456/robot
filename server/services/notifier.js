const clients = new Set()

export function addClient(res) {
  clients.add(res)
}

export function removeClient(res) {
  clients.delete(res)
}

export function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  for (const client of clients) {
    try {
      client.write(payload)
    } catch {
      clients.delete(client)
    }
  }
}

export function broadcastNotification(notification) {
  broadcast('notification', notification)
}
