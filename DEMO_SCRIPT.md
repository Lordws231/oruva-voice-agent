# Oruva Voice Agent Demo Script

Target: under 3 minutes, public on YouTube. Show a live call in the first 10 to 15 seconds.

## 0:00 to 0:15, live call first

Screen: phone calling the Oruva Voice number.  
Agent: "Welcome to Oruva Voice. I can help you book a ride, check a booking, or reach Support. Tell me where you are and where you want to go."  
Caller: "I want a ride from Osogbo to UNIOSUN."

## 0:15 to 0:45, fare and confirmation

Agent quotes pickup, destination, vehicle and estimated fare, then asks for confirmation.  
Caller: "Yes, book it."  
Agent gives the booking reference.

## 0:45 to 1:15, status check

Caller: "Check my booking" and says the reference.  
Agent reads the stored status, pickup, destination and estimated fare.

## 1:15 to 1:40, interruption

Ask for the options, interrupt the agent mid-sentence, then say: "Actually, I need Support."  
Show that the agent stops, listens and routes to Support.

## 1:40 to 2:10, why it matters

Voiceover: "Oruva launched in Osogbo on 17 December 2026. Many riders use low-storage phones or weak networks. Oruva Voice lets them book organised transport through an ordinary phone call, with a fare estimate before confirmation and a reference they can check later."

## 2:10 to 2:40, Twilio architecture

Show the README architecture diagram.  
Voiceover: "Twilio Conversation Relay handles speech recognition, text-to-speech, turn-taking and interruptions. Our Node.js server receives prompt, keypad and interrupt events over WebSocket, runs a guarded booking state machine, and streams replies back token by token. An LLM helps with support questions, while booking facts stay deterministic."

## 2:40 to 2:55, close

Caller: "Thank you."  
Agent: "You are welcome. Comfort and safety at every destination."  
End card: Oruva Voice Agent, Track 1, Twilio Voice AI Hackathon.
