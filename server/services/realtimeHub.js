const clients = new Set();

function addClient({ res, userId = null, role = 'user' }) {
  const client = { res, userId: userId ? String(userId) : null, role };
  clients.add(client);

  // Send initial connected event
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, timestamp: Date.now() })}\n\n`);

  return () => {
    clients.delete(client);
  };
}

function sendEvent(client, eventName, data) {
  try {
    client.res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch {
    clients.delete(client);
  }
}

function broadcast(eventName, data) {
  for (const client of clients) {
    sendEvent(client, eventName, data);
  }
}

function sendToUser(userId, eventName, data) {
  const target = String(userId);
  for (const client of clients) {
    if (client.userId === target) {
      sendEvent(client, eventName, data);
    }
  }
}

function sendToAdmins(eventName, data) {
  for (const client of clients) {
    if (client.role === 'admin') {
      sendEvent(client, eventName, data);
    }
  }
}

module.exports = {
  addClient,
  broadcast,
  sendToUser,
  sendToAdmins,
};
