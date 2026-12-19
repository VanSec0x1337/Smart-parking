# Smart Parking Monitoring System

Sistem monitoring parkir real-time untuk project Arduino Nano: **DIY Pintu Gerbang Otomatis dan Penghitung Kendaraan Parkir**.

- **Frontend:** React.js (Vite) + Lucide React + CSS modern (dark navy, aksen biru)
- **Backend:** Node.js + Express.js
- **Komunikasi Arduino:** USB Serial (library `serialport`)

## Komponen Arduino
1. Arduino Nano
2. Servo SG90 — **satu palang gerbang** untuk masuk & keluar
3. 2 sensor infrared (masuk & keluar)
4. LCD 16×2 I2C
5. Active buzzer (indikator parkir penuh)

## Cara Kerja
- Sensor IR masuk mendeteksi kendaraan → jumlah kendaraan bertambah, servo membuka palang.
- Sensor IR keluar mendeteksi kendaraan → jumlah kendaraan berkurang, palang yang sama terbuka.
- Setelah kendaraan melewati palang, servo menutup kembali.
- Kapasitas maksimum: **4 kendaraan**. Buzzer aktif saat penuh.

## Struktur Project
```
smart-parking/
  frontend/          # Dashboard React (Vite)
    src/
      components/
      pages/
      App.jsx
      App.css
  backend/
    server.js        # Express + SerialPort
    package.json
  README.md
```

## Instalasi

### 1. Backend
```bash
cd smart-parking/backend
npm install
```

### 2. Frontend
```bash
cd smart-parking/frontend
npm install
```

## Konfigurasi Port Serial Arduino

Edit bagian `SERIAL_PORT` di `backend/server.js`:

```js
const SERIAL_PORT = process.env.SERIAL_PORT || 'COM4'; // Windows: COM3, COM4, ...
// Linux/Mac: '/dev/ttyUSB0' atau '/dev/ttyACM0'
const BAUD_RATE = 9600; // samakan dengan Serial.begin() di Arduino
```

Bisa juga lewat environment variable:
```bash
# PowerShell
$env:SERIAL_PORT = 'COM4'; node server.js
```

> **Penting:** Tutup Arduino IDE / Serial Monitor sebelum menjalankan backend, karena COM port hanya bisa dibuka satu aplikasi.

## Menjalankan Project

Jalankan di **dua terminal terpisah**:

**Terminal 1 — Backend (port 5000):**
```bash
cd smart-parking/backend
node server.js
```

**Terminal 2 — Frontend (port 5173):**
```bash
cd smart-parking/frontend
npm run dev
```

Buka browser di `http://localhost:5173`.

## REST API

### `GET /api/status`
Mengembalikan data terakhir dari Arduino:
```json
{
  "carCount": 2,
  "sensorMasuk": 0,
  "sensorKeluar": 0,
  "gateState": 0,
  "buzzer": 0,
  "lastActivity": "Kendaraan Masuk",
  "connected": true,
  "lastUpdate": 1730000000000
}
```

- Jika Arduino terputus: `connected: false` dan nilai sensor dikembalikan sebagai `null` (backend **tidak** menghasilkan data palsu).
- Jika belum ada data dari Arduino sama sekali, semua nilai `null`.

### `GET /api/reports?range=today|7d|30d`
Data statistik dan grafik laporan, termasuk `today`, `selected`, `overall`, `hourly`, `daily`, serta 100 terbaru sesuai filter.

### `GET /api/activities?range=today|7d|30d`
Mengembalikan daftar aktivitas terbaru yang sesuai filter.

### `GET /api/health`
Cek status server dan koneksi serial.

Riwayat disimpan persisten di `backend/data/activities.json`. Kendaraan masuk/keluar dicatat **sekali per perubahan sensor dari HIGH (standby) ke LOW (terdeteksi)**, bukan dihitung selama sensor terus LOW. Total laporan dihitung dari riwayat event secara terpisah; `carCount` selalu dipertahankan dari Arduino.

## Format Data dari Arduino

Arduino harus mengirim JSON melalui `Serial.print`/`Serial.println` setiap perubahan status (atau tiap ~500 ms):

```json
{
  "carCount": 2,
  "sensorMasuk": 0,
  "sensorKeluar": 0,
  "gateState": 0,
  "buzzer": 0,
  "lastActivity": "Kendaraan Masuk"
}
```

Konvensi nilai:
| Field | Nilai |
|---|---|
| `sensorMasuk` / `sensorKeluar` | `0` = Kendaraan Terdeteksi (LOW), `1` = Standby (HIGH) |
| `gateState` | `0` = Tertutup, `1` = Terbuka |
| `buzzer` | `0` = Tidak Aktif, `1` = Aktif |
| `lastActivity` | `"Kendaraan Masuk"` / `"Kendaraan Keluar"` |

Backend menerima output serial apa pun; hanya baris yang berisi JSON valid yang diproses.

## Menambahkan Komunikasi Serial ke Sketch Arduino (tanpa mengubah logika utama)

Cukup **tambahkan** (jangan hapus) blok berikut di sketch yang sudah ada:

```cpp
// ---- Tambahan: Serial JSON untuk dashboard (LETAKKAN di luar loop) ----
bool carCountChanged = false;   // set true setiap carCount berubah
bool gateStateChanged = false;  // set true setiap palang buka/tutup
bool buzzerChanged = false;     // set true setiap buzzer nyala/mati

void sendParkingJson() {
  Serial.print("{\"carCount\":");        Serial.print(carCount);
  Serial.print(",\"sensorMasuk\":");     Serial.print(sensorMasukTerdeteksi ? 0 : 1); // LOW/terdeteksi=0
  Serial.print(",\"sensorKeluar\":");    Serial.print(sensorKeluarTerdeteksi ? 0 : 1); // LOW/terdeteksi=0
  Serial.print(",\"gateState\":");       Serial.print(palangTerbuka ? 1 : 0);
  Serial.print(",\"buzzer\":");          Serial.print(buzzerAktif ? 1 : 0);
  Serial.print(",\"lastActivity\":\"");
  if (lastActivity == MASUK)  Serial.print("Kendaraan Masuk");
  else if (lastActivity == KELUAR) Serial.print("Kendaraan Keluar");
  else Serial.print("-");
  Serial.println("\"}");
}
// --------------------------------------------------------------------
```

Ganti nama variabel (`carCount`, `sensorMasukTerdeteksi`, `palangTerbuka`, `buzzerAktif`, `lastActivity`) sesuai nama variabel di sketch Anda.

Lalu di `loop()`, setelah logika sensor/servo/LCD yang sudah ada:

```cpp
// ---- Tambahan: kirim data ke dashboard ----
static unsigned long lastSend = 0;
if (millis() - lastSend > 500) {   // kirim tiap 500 ms
  sendParkingJson();
  lastSend = millis();
}
// -------------------------------------------
```

**Tidak ada** fungsi sensor, servo, LCD, atau penghitung yang diubah — Serial.print tidak mengganggu logika karena Baud 9600 hanya menambah sedikit waktu per pengiriman.

## Catatan
- Dashboard melakukan **polling** ke `/api/status` setiap 1000 ms.
- Tidak ada fitur slot parkir tersisa, gambar kendaraan/CCTV, tombol manual, maupun dua palang — sesuai spesifikasi.
