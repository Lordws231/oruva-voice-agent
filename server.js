const http = require('http');
const { WebSocketServer } = require('ws');
const { OruvaVoiceAgent } = require('./src/agent');
const { BookingStore } = require('./src/store');

const PORT = Number(process.env.PORT || 8080);
const store = new BookingStore();
const simulations = new Map();

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function publicHost(req) {
  return process.env.PUBLIC_HOST || req.headers['x-forwarded-host'] || req.headers.host;
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => { data += chunk; });
    req.on('end', () => resolve(data));
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/' || url.pathname === '/health') {
    return sendJson(res, 200, {
      ok: true,
      service: 'Oruva Voice Agent',
      twilio: 'Conversation Relay',
      endpoints: ['/twiml', '/ws', '/simulate'],
    });
  }

  if (url.pathname === '/twiml' && ['GET', 'POST'].includes(req.method)) {
    const host = publicHost(req);
    const greeting = new OruvaVoiceAgent(store).greeting();
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <ConversationRelay url="wss://${escapeXml(host)}/ws" welcomeGreeting="${escapeXml(greeting)}" />
  </Connect>
</Response>`;
    res.writeHead(200, { 'content-type': 'text/xml; charset=utf-8' });
    return res.end(twiml);
  }

  if (url.pathname === '/simulate' && req.method === 'POST') {
    try {
      const body = JSON.parse(await readBody(req) || '{}');
      const sessionId = String(body.sessionId || 'demo');
      if (!simulations.has(sessionId)) simulations.set(sessionId, new OruvaVoiceAgent(store));
      const agent = simulations.get(sessionId);
      const reply = body.digit
        ? await agent.handleDtmf(body.digit)
        : await agent.handleText(body.message || '');
      return sendJson(res, 200, { ok: true, sessionId, reply, state: agent.state });
    } catch (error) {
      return sendJson(res, 400, { ok: false, error: error.message });
    }
  }

  return sendJson(res, 404, { ok: false, error: 'Not found' });
});

const wss = new WebSocketServer({ server, path: '/ws' });

function streamText(ws, text) {
  const chunks = String(text).match(/[^.!?]+[.!?]+|\S+/g) || [String(text)];
  chunks.forEach((chunk, index) => {
    ws.send(JSON.stringify({
      type: 'text',
      token: index === 0 ? chunk.trim() : ` ${chunk.trim()}`,
      last: false,
    }));
  });
  ws.send(JSON.stringify({ type: 'text', token: '', last: true }));
}

wss.on('connection', (ws) => {
  const agent = new OruvaVoiceAgent(store);
  let callSid = null;

  ws.on('message', async (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      return;
    }

    try {
      switch (message.type) {
        case 'setup':
          callSid = message.callSid || null;
          console.log(`Conversation Relay setup for call ${callSid || 'unknown'}`);
          break;
        case 'prompt': {
          const reply = await agent.handleText(message.voicePrompt || '');
          streamText(ws, reply);
          break;
        }
        case 'dtmf': {
          const reply = await agent.handleDtmf(message.digit || '');
          streamText(ws, reply);
          break;
        }
        case 'interrupt':
          agent.handleInterrupt(message.utteranceUntilInterrupt || '');
          break;
        case 'error':
          console.error('Conversation Relay error:', message.description || message);
          break;
        default:
          console.warn('Unknown Conversation Relay message:', message.type);
      }
    } catch (error) {
      console.error(error);
      streamText(ws, 'Sorry, something went wrong. Please say that again, or ask for Support.');
    }
  });

  ws.on('close', () => {
    console.log(`Conversation Relay closed for call ${callSid || 'unknown'}`);
  });
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Oruva Voice Agent listening on http://localhost:${PORT}`);
    console.log(`Twilio voice webhook: https://YOUR_PUBLIC_HOST/twiml`);
  });
}

module.exports = { server };
