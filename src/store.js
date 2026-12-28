const fs = require('fs');
const path = require('path');

class BookingStore {
  constructor(filePath = process.env.BOOKINGS_FILE || path.join(__dirname, '..', 'data', 'bookings.json')) {
    this.filePath = filePath;
    this.bookings = new Map();
    this.load();
  }

  load() {
    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const rows = JSON.parse(raw);
      for (const row of rows) this.bookings.set(row.reference, row);
    } catch {
      this.bookings = new Map();
    }
  }

  save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify([...this.bookings.values()], null, 2));
  }

  create(booking) {
    let reference;
    do {
      reference = `ORV-VOICE-${Math.floor(1000 + Math.random() * 9000)}`;
    } while (this.bookings.has(reference));
    const row = { reference, status: 'REQUEST_RECEIVED', createdAt: new Date().toISOString(), ...booking };
    this.bookings.set(reference, row);
    this.save();
    return row;
  }

  get(reference) {
    return this.bookings.get(String(reference || '').toUpperCase()) || null;
  }

  cancel(reference) {
    const row = this.get(reference);
    if (!row) return null;
    row.status = 'CANCELLED';
    row.updatedAt = new Date().toISOString();
    this.save();
    return row;
  }
}

module.exports = { BookingStore };
