const ROUTE_KM = [
  { from: 'osogbo', to: 'osun state university', km: 8 },
  { from: 'osogbo', to: 'uniosun', km: 8 },
  { from: 'osogbo', to: 'station road', km: 4 },
  { from: 'osogbo', to: 'ring road', km: 5 },
  { from: 'osogbo', to: 'ikire', km: 38 },
  { from: 'osogbo', to: 'ilesa', km: 32 },
  { from: 'osogbo', to: 'ede', km: 12 },
];

function clean(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function money(amount) {
  return `₦${Number(amount).toLocaleString('en-NG')}`;
}

function estimateFare(pickup, destination, vehicle = 'economy') {
  const p = clean(pickup).toLowerCase();
  const d = clean(destination).toLowerCase();
  const route = ROUTE_KM.find((r) =>
    (p.includes(r.from) && d.includes(r.to)) || (p.includes(r.to) && d.includes(r.from)));
  const km = route ? route.km : 6;
  const bases = { bike: 300, keke: 400, economy: 500, comfort: 750, business: 1000, premium: 1500 };
  const perKm = { bike: 80, keke: 100, economy: 120, comfort: 160, business: 220, premium: 320 };
  const key = bases[vehicle] ? vehicle : 'economy';
  const fare = Math.round((bases[key] + perKm[key] * km) / 50) * 50;
  return { fare, km, estimated: !route };
}

function parseTrip(text) {
  const value = clean(text);
  const patterns = [
    /from\s+(.+?)\s+to\s+(.+)/i,
    /pick(?: me)? up (?:at|from)\s+(.+?)\s+(?:and )?(?:take me )?to\s+(.+)/i,
    /i(?:'m| am) at\s+(.+?)\s+(?:and )?(?:i )?(?:want to go|need to go|going) to\s+(.+)/i,
  ];
  for (const pattern of patterns) {
    const match = value.match(pattern);
    if (match) return { pickup: clean(match[1]), destination: clean(match[2].replace(/[.!?]+$/, '')) };
  }
  return null;
}

function parseVehicle(text) {
  const value = clean(text).toLowerCase();
  if (/\b(bike|okada|motorcycle)\b/.test(value)) return 'bike';
  if (/\b(keke|tricycle)\b/.test(value)) return 'keke';
  if (/\bcomfort\b/.test(value)) return 'comfort';
  if (/\bbusiness\b/.test(value)) return 'business';
  if (/\bpremium\b/.test(value)) return 'premium';
  if (/\b(economy|car|ride)\b/.test(value)) return 'economy';
  return null;
}

async function llmSupportAnswer(text, history = []) {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) return null;
  const baseUrl = (process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
  const model = process.env.LLM_MODEL || 'llama-3.3-70b-versatile';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 140,
        messages: [
          {
            role: 'system',
            content: 'You are Oruva Voice, a calm Nigerian mobility phone assistant. Answer in one or two short spoken sentences. Never invent a driver, fare, booking status, payment result or emergency response. For booking, ask for pickup and destination. For danger, tell the caller to contact local emergency services and Oruva Support. Do not use markdown, emojis or bullet points.',
          },
          ...history.slice(-6),
          { role: 'user', content: text },
        ],
      }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return clean(data.choices?.[0]?.message?.content);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

class OruvaVoiceAgent {
  constructor(store) {
    this.store = store;
    this.state = 'idle';
    this.draft = {};
    this.history = [];
    this.lastResponse = '';
  }

  greeting() {
    return 'Welcome to Oruva Voice. I can help you book a ride, check a booking, or reach Support. Tell me where you are and where you want to go.';
  }

  remember(role, content) {
    this.history.push({ role, content });
    this.history = this.history.slice(-12);
  }

  reply(text) {
    this.lastResponse = text;
    this.remember('assistant', text);
    return text;
  }

  handleInterrupt(utteranceUntilInterrupt) {
    const heard = clean(utteranceUntilInterrupt);
    if (!heard) return;
    for (let i = this.history.length - 1; i >= 0; i -= 1) {
      if (this.history[i].role === 'assistant') {
        this.history[i] = { role: 'assistant', content: heard };
        this.history = this.history.slice(0, i + 1);
        break;
      }
    }
  }

  async handleDtmf(digit) {
    const map = {
      1: 'I want to book a ride',
      2: 'Check my booking',
      3: 'I need support',
      0: 'Repeat the options',
    };
    return this.handleText(map[String(digit)] || '');
  }

  async handleText(rawText) {
    const text = clean(rawText);
    const lower = text.toLowerCase();
    this.remember('user', text);

    if (!text || /repeat the options|what can you do|help me$/.test(lower)) {
      return this.reply('You can say: book a ride from Osogbo to UNIOSUN. You can also check a booking with your reference, cancel a booking, or ask for Support. Press 1 to book, 2 to check a booking, or 3 for Support.');
    }

    if (/\b(danger|emergency|accident|unsafe|threat|attack|robbery|kidnap)\b/.test(lower)) {
      this.state = 'support';
      return this.reply('I am sorry you are facing this. If you are in immediate danger, please contact local emergency services now and move to a safe public place if you can. I have marked this for urgent Oruva Support. Please stay on the line and tell me your current location.');
    }

    const referenceMatch = text.toUpperCase().match(/ORV[-\s]?VOICE[-\s]?(\d{4})/);
    const reference = referenceMatch ? `ORV-VOICE-${referenceMatch[1]}` : null;

    if (/cancel/.test(lower)) {
      if (!reference) {
        this.state = 'awaiting_cancel_reference';
        return this.reply('Please say your booking reference. It looks like O R V Voice, followed by four numbers.');
      }
      const cancelled = this.store.cancel(reference);
      this.state = 'idle';
      return this.reply(cancelled
        ? `Your booking ${reference} has been cancelled. Is there anything else I can help you with?`
        : `I could not find booking ${reference}. Please check the reference and try again.`);
    }

    if (this.state === 'awaiting_cancel_reference' && reference) {
      const cancelled = this.store.cancel(reference);
      this.state = 'idle';
      return this.reply(cancelled
        ? `Your booking ${reference} has been cancelled. Is there anything else I can help you with?`
        : `I could not find booking ${reference}. Please check the reference and try again.`);
    }

    if (/check|status|where is my (ride|driver|booking)/.test(lower) || this.state === 'awaiting_status_reference') {
      if (!reference) {
        this.state = 'awaiting_status_reference';
        return this.reply('Please say your booking reference. It looks like O R V Voice, followed by four numbers.');
      }
      const booking = this.store.get(reference);
      this.state = 'idle';
      if (!booking) return this.reply(`I could not find booking ${reference}. Please check the reference and try again.`);
      const status = booking.status === 'REQUEST_RECEIVED'
        ? 'received and waiting for driver matching'
        : booking.status.toLowerCase().replaceAll('_', ' ');
      return this.reply(`Booking ${reference} is ${status}. Pickup is ${booking.pickup}. Destination is ${booking.destination}. The estimated fare is ${money(booking.fare)}.`);
    }

    if (/support|agent|human|complaint|payment problem|refund/.test(lower)) {
      this.state = 'support';
      return this.reply('I can connect this to Oruva Support. Please tell me the problem in one sentence, and include your booking reference if you have one.');
    }

    if (this.state === 'support') {
      this.state = 'idle';
      return this.reply('Thank you. I have recorded that for Oruva Support. Please keep your phone available. Is there anything else I can help you with?');
    }

    const trip = parseTrip(text);
    if (trip) {
      this.draft = { ...trip, vehicle: parseVehicle(text) || 'economy' };
      this.state = 'awaiting_confirmation';
      const estimate = estimateFare(trip.pickup, trip.destination, this.draft.vehicle);
      this.draft.fare = estimate.fare;
      this.draft.distanceKm = estimate.km;
      return this.reply(`I have pickup at ${trip.pickup}, destination ${trip.destination}, by ${this.draft.vehicle}. The estimated fare is ${money(estimate.fare)}. The final fare will be confirmed in Oruva before the trip. Should I create this booking request? Say yes or no.`);
    }

    if (this.state === 'awaiting_confirmation') {
      if (/\b(yes|confirm|book it|go ahead|correct)\b/.test(lower)) {
        const booking = this.store.create({ ...this.draft, channel: 'twilio-voice' });
        this.state = 'idle';
        this.draft = {};
        return this.reply(`Your Oruva booking request is created. Your reference is ${booking.reference}. We will match a driver and send updates by phone message. Please keep your phone available. Is there anything else I can help you with?`);
      }
      if (/\b(no|cancel|stop|change)\b/.test(lower)) {
        this.state = 'awaiting_trip';
        this.draft = {};
        return this.reply('No problem. Tell me the correct pickup and destination, for example: from Osogbo to UNIOSUN.');
      }
      return this.reply('Please say yes to create the booking request, or no to change the pickup or destination.');
    }

    if (/book|ride|trip|go to|take me|pick me/.test(lower) || this.state === 'awaiting_trip') {
      this.state = 'awaiting_trip';
      return this.reply('Where should the driver pick you up, and where are you going? For example, say: from Osogbo to UNIOSUN.');
    }

    const aiAnswer = await llmSupportAnswer(text, this.history);
    if (aiAnswer) return this.reply(aiAnswer);

    return this.reply('I can help with booking a ride, checking a booking, cancelling a booking, or reaching Support. Please tell me your pickup and destination to start a booking.');
  }
}

module.exports = { OruvaVoiceAgent, estimateFare, parseTrip, parseVehicle };
