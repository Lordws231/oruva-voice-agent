# Oruva Voice Agent

Oruva Voice Agent is a phone-first AI booking and support agent for Nigerian riders, built for the Twilio Voice AI Hackathon, Track 1: The Voice AI Agent.

Many riders use low-storage phones or weak network connections. Oruva Voice lets them call a number, speak naturally, hear an estimated fare, create a booking request, check or cancel it with a reference, and reach Support without opening an app.

## What it does

- Answers through Twilio Conversation Relay.
- Understands booking requests such as: "I want a ride from Osogbo to UNIOSUN."
- Quotes an estimated fare before creating the request.
- Creates a booking reference such as `ORV-VOICE-1234`.
- Checks and cancels bookings by reference.
- Supports keypad shortcuts: 1 to book, 2 to check a booking, 3 for Support, 0 to repeat options.
- Handles interruptions by updating conversation history to what the caller actually heard.
- Escalates danger, accident and safety language to urgent Support guidance.
- Uses an OpenAI-compatible LLM for free-form support answers when `LLM_API_KEY` is set. Booking, fare, status and cancellation stay deterministic so the agent never invents a driver or booking result.

## Architecture

```text
Caller
  -> Twilio Voice number
  -> POST /twiml
  -> Twilio Conversation Relay WebSocket /ws
  -> Oruva Voice Agent state machine
  -> Fare estimate and booking store
  -> Optional OpenAI-compatible LLM for support answers
  -> Streamed text tokens back to Conversation Relay
  -> Twilio text-to-speech to caller
```

## Run locally

```bash
npm install
cp .env.example .env
npm test
npm start
```

The server listens on `http://localhost:8080` by default.

Test without Twilio:

```bash
curl -X POST http://localhost:8080/simulate \
  -H 'content-type: application/json' \
  -d '{"sessionId":"demo","message":"I want a ride from Osogbo to UNIOSUN"}'

curl -X POST http://localhost:8080/simulate \
  -H 'content-type: application/json' \
  -d '{"sessionId":"demo","message":"Yes, book it"}'
```

## Connect a Twilio number

1. Deploy this server to a public HTTPS host, or expose it with a tunnel during development.
2. Set `PUBLIC_HOST` to the public host name without `https://`.
3. Set `LLM_API_KEY`, `LLM_BASE_URL` and `LLM_MODEL` in the host environment. Never commit secrets.
4. In Twilio Console, open the voice-capable phone number.
5. Set "A call comes in" to Webhook, `https://YOUR_PUBLIC_HOST/twiml`, HTTP POST.
6. Call the number and say: "I want a ride from Osogbo to UNIOSUN."

Conversation Relay is not available on Twilio trial accounts. Hackathon entrants should request the $25 promo code through Devpost resources before 22 January 2027 at 12:00 PM PT and upgrade the account.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port, default `8080` |
| `PUBLIC_HOST` | Public host used in the Conversation Relay WebSocket URL |
| `LLM_API_KEY` | Optional OpenAI-compatible API key for support answers |
| `LLM_BASE_URL` | Default `https://api.groq.com/openai/v1` |
| `LLM_MODEL` | Default `llama-3.3-70b-versatile` |
| `BOOKINGS_FILE` | JSON booking store path |

## Safety and honesty rules

- The agent quotes an estimated fare and says the final fare is confirmed in Oruva before the trip.
- Creating a request does not claim a driver has been assigned.
- Status answers come from the booking store, not from the LLM.
- Emergency language tells the caller to contact local emergency services and marks the issue for urgent Oruva Support.

## License

MIT. See [LICENSE](LICENSE).
