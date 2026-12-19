
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Servo.h>

// ===== Konfigurasi Pin =====
const int irMasukPin = 3;
const int irKeluarPin = 4;
const int servoPin = 9;
const int buzz = 8;

// ===== LCD dan Servo =====
LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo gateServo;

// ===== Kapasitas Parkir =====
int carCount = 0;
const int maxCapacity = 4;

// ===== Posisi Servo =====
const int gateOpen = 65;
const int gateClosed = 155;

// ===== Sensor dan Debounce =====
int lastMasukState = HIGH;
int lastKeluarState = HIGH;

unsigned long lastMasukTime = 0;
unsigned long lastKeluarTime = 0;

const unsigned long debounceDelay = 700;

// ===== Status Gerbang =====
bool isGateOpen = false;
bool buzzerActive = false;

String lastActivity = "Belum ada aktivitas";

// ===== Identitas Event untuk Backend =====
unsigned long eventId = 0;
String eventType = "";

// ===== Serial Monitoring =====
unsigned long lastSerialSend = 0;
const unsigned long serialInterval = 250;

// ===== Kirim Data ke Backend =====
void sendMonitoringData(bool force = false) {
  if (!force && millis() - lastSerialSend < serialInterval) {
    return;
  }

  lastSerialSend = millis();

  Serial.print("{\"carCount\":");
  Serial.print(carCount);

  Serial.print(",\"sensorMasuk\":");
  Serial.print(digitalRead(irMasukPin));

  Serial.print(",\"sensorKeluar\":");
  Serial.print(digitalRead(irKeluarPin));

  Serial.print(",\"gateState\":");
  Serial.print(isGateOpen ? 1 : 0);

  Serial.print(",\"buzzer\":");
  Serial.print(buzzerActive ? 1 : 0);

  Serial.print(",\"lastActivity\":\"");
  Serial.print(lastActivity);

  Serial.print("\",\"eventId\":");
  Serial.print(eventId);

  Serial.print(",\"eventType\":\"");
  Serial.print(eventType);

  Serial.println("\"}");
}

// ===== Setup =====
void setup() {
  Serial.begin(9600);

  lcd.init();
  lcd.backlight();

  pinMode(irMasukPin, INPUT_PULLUP);
  pinMode(irKeluarPin, INPUT_PULLUP);

  pinMode(buzz, OUTPUT);

  // Buzzer aktif LOW, HIGH berarti mati
  digitalWrite(buzz, HIGH);
  buzzerActive = false;

  gateServo.attach(servoPin);
  gateServo.write(gateClosed);
  isGateOpen = false;

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Parkir Area");

  updateDisplay();

  lastMasukState = digitalRead(irMasukPin);
  lastKeluarState = digitalRead(irKeluarPin);

  sendMonitoringData(true);
}

// ===== Loop =====
void loop() {
  int masukState = digitalRead(irMasukPin);
  int keluarState = digitalRead(irKeluarPin);

  // ===== Kendaraan Masuk =====
  if (lastMasukState == HIGH &&
      masukState == LOW &&
      millis() - lastMasukTime > debounceDelay) {

    lastMasukTime = millis();

    if (carCount < maxCapacity) {
      carCount++;

      eventId++;
      eventType = "masuk";
      lastActivity = "Kendaraan Masuk";

      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("Mobil Masuk");

      updateDisplay();

      // Kirim event sebelum gerbang bergerak
      sendMonitoringData(true);

      bukaTutupGerbang();

      if (carCount == maxCapacity) {
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("Parkir Penuh!");

        updateDisplay();
        bunyiBuzzer();
      }

    } else {
      carCount = maxCapacity;

      eventId++;
      eventType = "full";
      lastActivity = "Parkir Penuh";

      sendMonitoringData(true);

      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("Parkir Penuh!");

      updateDisplay();
      bunyiBuzzer();
    }
  }

  // ===== Kendaraan Keluar =====
  if (lastKeluarState == HIGH &&
      keluarState == LOW &&
      millis() - lastKeluarTime > debounceDelay) {

    lastKeluarTime = millis();

    if (carCount > 0) {
      carCount--;

      eventId++;
      eventType = "keluar";
      lastActivity = "Kendaraan Keluar";

      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("Mobil Keluar");

      updateDisplay();

      // Kirim event sebelum gerbang bergerak
      sendMonitoringData(true);

      bukaTutupGerbang();

    } else {
      carCount = 0;

      lastActivity = "Parkir Kosong";

      sendMonitoringData(true);

      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("Parkir Kosong");

      updateDisplay();
      delay(1000);
    }
  }

  // ===== Simpan Kondisi Sensor Terakhir =====
  lastMasukState = masukState;
  lastKeluarState = keluarState;

  // ===== Kirim Status Monitoring =====
  sendMonitoringData();
}

// ===== Buka dan Tutup Gerbang =====
void bukaTutupGerbang() {
  gateServo.write(gateOpen);
  isGateOpen = true;

  sendMonitoringData(true);

  delay(1200);

  gateServo.write(gateClosed);
  isGateOpen = false;

  sendMonitoringData(true);

  delay(300);
}

// ===== Buzzer =====
void bunyiBuzzer() {
  for (int i = 0; i < 3; i++) {
    digitalWrite(buzz, LOW);
    buzzerActive = true;

    sendMonitoringData(true);

    delay(300);

    digitalWrite(buzz, HIGH);
    buzzerActive = false;

    sendMonitoringData(true);

    delay(300);
  }
}

// ===== LCD =====
void updateDisplay() {
  lcd.setCursor(0, 1);
  lcd.print("Mobil: ");
  lcd.print(carCount);
  lcd.print(" dari ");
  lcd.print(maxCapacity);
  lcd.print("   ");
}
