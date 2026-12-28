const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { OruvaVoiceAgent, estimateFare, parseTrip } = require('../src/agent');
const { BookingStore } = require('../src/store');

function tempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oruva-voice-'));
  return new BookingStore(path.join(dir, 'bookings.json'));
}

test('parses pickup and destination', () => {
  assert.deepEqual(parseTrip('Book a ride from Osogbo to UNIOSUN'), {
    pickup: 'Osogbo',
    destination: 'UNIOSUN',
  });
});

test('estimates an economy fare', () => {
  const estimate = estimateFare('Osogbo', 'UNIOSUN', 'economy');
  assert.equal(estimate.km, 8);
  assert.equal(estimate.fare, 1450);
});

test('creates, checks and cancels a booking by voice flow', async () => {
  const agent = new OruvaVoiceAgent(tempStore());
  const quote = await agent.handleText('I want a ride from Osogbo to UNIOSUN');
  assert.match(quote, /estimated fare is ₦1,450/);
  const created = await agent.handleText('Yes, book it');
  const reference = created.match(/ORV-VOICE-\d{4}/)[0];
  const status = await agent.handleText(`Check my booking ${reference}`);
  assert.match(status, /waiting for driver matching/);
  const cancelled = await agent.handleText(`Cancel booking ${reference}`);
  assert.match(cancelled, /has been cancelled/);
});

test('DTMF 1 starts booking', async () => {
  const agent = new OruvaVoiceAgent(tempStore());
  const reply = await agent.handleDtmf('1');
  assert.match(reply, /Where should the driver pick you up/);
});

test('emergency language escalates safely', async () => {
  const agent = new OruvaVoiceAgent(tempStore());
  const reply = await agent.handleText('There has been an accident and I am unsafe');
  assert.match(reply, /local emergency services/);
  assert.match(reply, /urgent Oruva Support/);
});
