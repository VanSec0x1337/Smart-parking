
/**
 * Smart Parking Monitoring System — Backend
 * Express + SerialPort
 *
 * Membaca data JSON dari Arduino melalui USB Serial
 * dan menyediakan REST API untuk dashboard React.
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { SerialPort } = require('serialport');

const HISTORY_DIR = path.join(__dirname, 'data');
const HISTORY_FILE = path.join(HISTORY_DIR, 'activities.json');

function loadHistory() {
  try {
    const stored = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

let activityHistory = loadHistory();

function persistHistory() {
  try {
    fs.mkdirSync(HISTORY_DIR, { recursive: true });
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(activityHistory, null, 2));
  } catch (error) {
    console.error('[History] Gagal menyimpan aktivitas:', error.message);
  }
}

function recordActivity(type, timestamp, details = {}) {
  const labels = {
    masuk: 'Kendaraan masuk',
    keluar: 'Kendaraan keluar',
    full: 'Parkiran penuh',
    gate: 'Palang terbuka',
  };
  activityHistory.unshift({
    id: `${timestamp}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp,
    type,
    activity: labels[type] || type,
    sensorStatus: details.sensorStatus || '—',
    description: details.description || labels[type] || type,
  });
  persistHistory();
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getRangeStart(range, now) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (range === '7d') start.setDate(start.getDate() - 6);
  if (range === '30d') start.setDate(start.getDate() - 29);
  return start;
}

function summarize(records) {
  const masuk = records.filter((item) => item.type === 'masuk').length;
  const keluar = records.filter((item) => item.type === 'keluar').length;
  return { masuk, keluar, total: masuk + keluar };
}

function buildReport(range) {
  const now = new Date();
  const start = getRangeStart(range, now);
  const todayKey = localDateKey(now);
  const selected = activityHistory.filter((item) => new Date(item.timestamp) >= start && new Date(item.timestamp) <= now);
  const today = activityHistory.filter((item) => localDateKey(new Date(item.timestamp)) === todayKey);
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour: `${String(hour).padStart(2, '0')}:00`, masuk: 0, keluar: 0 }));
  const dayCount = range === 'today' ? 1 : range === '7d' ? 7 : 30;
  const daily = Array.from({ length: dayCount }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return { date: localDateKey(date), label: date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }), masuk: 0, keluar: 0 };
  });

  selected.forEach((item) => {
    if (item.type !== 'masuk' && item.type !== 'keluar') return;
    const date = new Date(item.timestamp);
    const key = localDateKey(date);
    hourly[date.getHours()][item.type] += 1;
    const day = daily.find((entry) => entry.date === key);
    if (day) day[item.type] += 1;
  });

  return {
    range,
    generatedAt: now.toISOString(),
    today: summarize(today),
    selected: summarize(selected),
    overall: summarize(activityHistory),
    hourly,
    daily,
    activities: selected.slice(0, 100),
  };
} 

// =====================================================
// KONFIGURASI SERIAL
// =====================================================

const SERIAL_PORT = process.env.SERIAL_PORT || 'COM4';
const BAUD_RATE = 9600;

const app = express();

app.use(cors());
app.use(express.json());

// =====================================================
// DATA MONITORING
// =====================================================

let parkingData = {
  carCount: null,
  sensorMasuk: null,
  sensorKeluar: null,
  gateState: null,
  buzzer: null,
  lastActivity: null,
  lastUpdate: null,
};

let arduinoConnected = false;
let lastLineBuffer = '';
let lastDataReceived = 0;

// =====================================================
// PARSING DATA ARDUINO
// =====================================================

function num(value) {
  if (value === undefined || value === null) return null;

  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function str(value) {
  return value === undefined || value === null
    ? null
    : String(value);
}

function handleJsonLine(line) {
  try {
    const data = JSON.parse(line.trim());

    if (!data || typeof data !== 'object') return;

    const previous = parkingData;
    const next = {
      carCount: num(data.carCount),
      sensorMasuk: num(data.sensorMasuk),
      sensorKeluar: num(data.sensorKeluar),
      gateState: num(data.gateState),
      buzzer: num(data.buzzer),
      lastActivity: str(data.lastActivity),
      lastUpdate: Date.now(),
    };
    const timestamp = next.lastUpdate;

    // Sensor aktif LOW: catat hanya edge standby (1) -> terdeteksi (0).
    // Frame berulang saat sensor tetap LOW tidak membuat event duplikat.
    if (previous.sensorMasuk === 1 && next.sensorMasuk === 0) {
      recordActivity('masuk', timestamp, {
        sensorStatus: 'Sensor masuk terdeteksi',
        description: 'Kendaraan masuk terdeteksi oleh sensor infrared masuk.',
      });
    }
    if (previous.sensorKeluar === 1 && next.sensorKeluar === 0) {
      recordActivity('keluar', timestamp, {
        sensorStatus: 'Sensor keluar terdeteksi',
        description: 'Kendaraan keluar terdeteksi oleh sensor infrared keluar.',
      });
    }
    if (previous.buzzer === 0 && next.buzzer === 1) {
      recordActivity('full', timestamp, {
        sensorStatus: 'Buzzer aktif',
        description: 'Buzzer aktif sebagai indikator kondisi parkir penuh.',
      });
    }
    if (previous.gateState === 0 && next.gateState === 1) {
      recordActivity('gate', timestamp, {
        sensorStatus: 'Palang terbuka',
        description: 'Palang otomatis terbuka.',
      });
    }

    // carCount tetap persis dari Arduino; riwayat dihitung terpisah dari edge sensor.
    parkingData = next;
    lastDataReceived = timestamp;
    arduinoConnected = true;

  } catch {
    // Abaikan data yang bukan JSON.
  }
}

// =====================================================
// SERIAL USB
// =====================================================

let serial;

function initSerial() {
  console.log(
    `[Serial] Membuka ${SERIAL_PORT} @ ${BAUD_RATE} baud...`
  );

  serial = new SerialPort({
    path: SERIAL_PORT,
    baudRate: BAUD_RATE,
    autoOpen: true,
  });

  serial.on('open', () => {
    console.log(`[Serial] Port ${SERIAL_PORT} terbuka.`);
  });

  serial.on('data', (chunk) => {
    lastLineBuffer += chunk.toString();

    let index;

    while ((index = lastLineBuffer.indexOf('\n')) !== -1) {
      const line = lastLineBuffer
        .slice(0, index)
        .replace(/\r/g, '');

      lastLineBuffer = lastLineBuffer.slice(index + 1);

      if (line.trim()) {
        handleJsonLine(line);
      }
    }

    // Hindari buffer membesar jika data Serial tidak memiliki newline.
    if (lastLineBuffer.length > 4096) {
      lastLineBuffer = '';
    }
  });

  serial.on('close', () => {
    arduinoConnected = false;
    console.warn('[Serial] Port Arduino ditutup.');
  });

  serial.on('error', (error) => {
    arduinoConnected = false;

    console.error(
      `[Serial] Error ${SERIAL_PORT}:`,
      error.message
    );

    console.error(
      'Pastikan port COM benar dan Serial Monitor Arduino IDE ditutup.'
    );
  });
}

// =====================================================
// STATUS KONEKSI
// =====================================================

// Jika tidak ada data Arduino selama 3 detik,
// dashboard dianggap kehilangan koneksi.
setInterval(() => {
  if (
    lastDataReceived > 0 &&
    Date.now() - lastDataReceived > 3000
  ) {
    arduinoConnected = false;
  }
}, 1000);

// =====================================================
// REST API
// =====================================================

app.get('/api/status', (req, res) => {
  res.json({
    ...parkingData,
    connected: arduinoConnected,
  });
});

app.get('/api/reports', (req, res) => {
  const range = ['today', '7d', '30d'].includes(req.query.range) ? req.query.range : 'today';
  res.json(buildReport(range));
});

app.get('/api/activities', (req, res) => {
  const range = ['today', '7d', '30d'].includes(req.query.range) ? req.query.range : 'today';
  const now = new Date();
  const start = getRangeStart(range, now);
  const activities = activityHistory
    .filter((item) => new Date(item.timestamp) >= start && new Date(item.timestamp) <= now)
    .slice(0, 100);
  res.json({ range, activities });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    arduinoConnected,
    serialPort: SERIAL_PORT,
    baudRate: BAUD_RATE,
  });
});

// =====================================================
// START SERVER
// =====================================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `[API] Backend berjalan di http://localhost:${PORT}`
  );

  try {
    initSerial();
  } catch (error) {
    console.error(
      '[Serial] Gagal inisialisasi:',
      error.message
    );
  }
});


