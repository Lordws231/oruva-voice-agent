# Architecture

```text
Caller phone
  |
  v
Twilio Voice number
  |
  | POST /twiml
  v
Node.js server returns ConversationRelay TwiML
  |
  | WSS /ws
  v
Twilio Conversation Relay
  - speech recognition
  - text-to-speech
  - turn-taking
  - interruption detection
  |
  | setup / prompt / dtmf / interrupt / error
  v
Oruva Voice Agent
  - booking state machine
  - fare estimator
  - booking store
  - support and safety escalation
  - optional OpenAI-compatible LLM for support answers
  |
  | streamed text tokens, last=true at end of turn
  v
Caller hears the reply
```

## Design choices

- Deterministic booking facts: fare, reference, status and cancellation come from code and stored data.
- LLM guardrails: the model may help with support language, but must not invent drivers, fares, payments or emergency outcomes.
- Interruption memory: when Twilio sends an interrupt event, history is truncated to the utterance the caller heard.
- Low-bandwidth access: the caller needs only a phone call, not app storage or mobile data.
