# Devpost Submission Draft: Oruva Voice Agent

Track: Track 1, The Voice AI Agent  
Deadline: 25 January 2027 at 5:00 PM PT, which is 26 January 2027 at 2:00 AM WAT.

## Project name

Oruva Voice Agent

## Tagline

Book organised transport by phone, without an app.

## What it does

Oruva Voice Agent lets Nigerian riders call a phone number and book transport by speaking naturally. The caller says where they are and where they want to go. The agent confirms pickup, destination and vehicle type, quotes an estimated fare, creates a booking request with a reference, and can later check or cancel that booking by voice. It also supports keypad shortcuts, interruption handling, Support escalation and urgent safety guidance.

## Who it is for

Oruva launched in Osogbo, Osun State, on 17 December 2026. Many riders and drivers use low-storage phones or weak network connections. An app-only booking journey excludes people who still need safe, organised transport. Oruva Voice makes booking reachable through an ordinary phone call.

## How Twilio is used

The project uses Twilio Conversation Relay. A Twilio voice number sends callers to `/twiml`, which returns TwiML connecting the call to a secure WebSocket at `/ws`. Twilio handles speech recognition, text-to-speech, turn-taking and interruption detection. The server receives `setup`, `prompt`, `dtmf`, `interrupt` and `error` events, then streams text tokens back to Conversation Relay for natural speech.

## How AI is used

The booking flow uses a guarded state machine for pickup, destination, fare estimate, confirmation, status and cancellation, so the agent never invents a driver or result. An OpenAI-compatible LLM answers free-form support questions when configured, with strict instructions not to invent fares, drivers, payments or emergency outcomes.

## Demo flow

1. Call the Oruva Voice number.
2. Say: "I want a ride from Osogbo to UNIOSUN."
3. Hear the estimated fare and confirmation question.
4. Say: "Yes, book it."
5. Receive a booking reference.
6. Ask: "Check my booking" and say the reference.
7. Interrupt the agent mid-sentence and continue naturally.
8. Press 3 or ask for Support.

## Built with

Node.js, Twilio Conversation Relay, WebSockets, OpenAI-compatible LLM API, JSON booking store.

## Testing access

Phone number: TO BE ADDED AFTER TWILIO NUMBER IS CONNECTED  
Public repository: https://github.com/Lordws231/oruva-voice-agent  
YouTube demo under 3 minutes: TO BE ADDED AFTER RECORDING

## Submission checklist

- Request the $25 Twilio promo code before 22 January 2027 at 12:00 PM PT.
- Upgrade the Twilio account because Conversation Relay is not available on trial accounts.
- Deploy the server publicly and connect the Twilio number webhook to `/twiml`.
- Make a real test call and record the demo video under 3 minutes.
- Publish the public GitHub repository with MIT license visible.
- Add phone number, repository link and YouTube link to Devpost.
- Submit before 25 January 2027 at 5:00 PM PT and save confirmation.
