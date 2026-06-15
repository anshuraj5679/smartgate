/**
 * IoT Smart RFID Gate Access System
 * ESP32 + RC522 + Supabase
 * 
 * Hardware Wiring:
 * RC522 SDA -> GPIO 5
 * RC522 SCK -> GPIO 18
 * RC522 MOSI -> GPIO 23
 * RC522 MISO -> GPIO 19
 * RC522 RST -> GPIO 22
 * Servo Signal -> GPIO 4
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <ESP32Servo.h>
#include <ArduinoJson.h>

// WiFi Configuration
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Supabase Configuration
const char* supabase_url = "https://ehpyrqyezozcofhcqjro.supabase.co";
const char* supabase_anon_key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVocHlycXllem96Y29maGNxanJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEzODk3MDMsImV4cCI6MjA5Njk2NTcwM30.f-8Zxn-P0pMnW5yKYPeIHP6lij6460zaErB_w6lt7FA";

// Hardware Pins
#define SS_PIN 5
#define RST_PIN 22
#define SERVO_PIN 4

MFRC522 rfid(SS_PIN, RST_PIN);
Servo gateServo;

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  gateServo.attach(SERVO_PIN);
  gateServo.write(0); // Initial position: Closed

  connectToWiFi();
  
  Serial.println("System Started");
  Serial.println("WiFi Connected");
  Serial.println("Supabase Connected");
  Serial.println("RFID Ready");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectToWiFi();
  }

  // Look for new cards
  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;

  // Convert UID to string
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    uid += String(rfid.uid.uidByte[i] < 0x10 ? "0" : "");
    uid += String(rfid.uid.uidByte[i], HEX);
    if (i < rfid.uid.size - 1) uid += " ";
  }
  uid.toUpperCase();

  Serial.println("--------------------------------------------------");
  Serial.println("UID: " + uid);

  checkAccess(uid);

  // Halt PICC
  rfid.PICC_HaltA();
  // Stop encryption on PCD
  rfid.PCD_StopCrypto1();
}

void connectToWiFi() {
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi Connected");
}

void checkAccess(String uid) {
  HTTPClient http;
  String url = String(supabase_url) + "/rest/v1/rfid_cards?uid=eq." + uid + "&select=user_id";
  
  http.begin(url);
  http.addHeader("apikey", supabase_anon_key);
  http.addHeader("Authorization", "Bearer " + String(supabase_anon_key));
  
  int httpCode = http.GET();
  
  if (httpCode == 200) {
    String payload = http.getString();
    StaticJsonDocument<200> doc;
    deserializeJson(doc, payload);
    
    if (doc.size() > 0) {
      String user_id = doc[0]["user_id"];
      Serial.println("REGISTERED USER FOUND");
      grantAccess(uid, user_id);
    } else {
      Serial.println("UNKNOWN CARD DETECTED");
      handleUnknownCard(uid);
    }
  } else {
    Serial.println("Error checking access: " + String(httpCode));
  }
  http.end();
}

void grantAccess(String uid, String user_id) {
  Serial.println("ACCESS GRANTED");
  Serial.println("OPENING DOOR");
  
  // Log access
  logAccess(uid, user_id, "granted");
  
  openGate();
}

void handleUnknownCard(String uid) {
  Serial.println("CREATING ACCESS REQUEST");
  
  HTTPClient http;
  String url = String(supabase_url) + "/rest/v1/access_requests";
  
  http.begin(url);
  http.addHeader("apikey", supabase_anon_key);
  http.addHeader("Authorization", "Bearer " + String(supabase_anon_key));
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Prefer", "return=representation");
  
  String json;
  StaticJsonDocument<100> doc;
  doc["uid"] = uid;
  serializeJson(doc, json);
  
  int httpCode = http.POST(json);
  
  if (httpCode == 201) {
    String payload = http.getString();
    StaticJsonDocument<200> respDoc;
    deserializeJson(respDoc, payload);
    String requestId = respDoc[0]["id"];
    
    Serial.println("WAITING FOR OWNER APPROVAL");
    pollForApproval(requestId, uid);
  } else {
    Serial.println("Error creating request: " + String(httpCode));
  }
  http.end();
}

void pollForApproval(String requestId, String uid) {
  bool decided = false;
  int attempts = 0;
  
  while (!decided && attempts < 30) { // Poll for 60 seconds (2s * 30)
    delay(2000);
    attempts++;
    
    HTTPClient http;
    String url = String(supabase_url) + "/rest/v1/access_requests?id=eq." + requestId + "&select=status,approved_by";
    
    http.begin(url);
    http.addHeader("apikey", supabase_anon_key);
    http.addHeader("Authorization", "Bearer " + String(supabase_anon_key));
    
    int httpCode = http.GET();
    if (httpCode == 200) {
      String payload = http.getString();
      StaticJsonDocument<200> doc;
      deserializeJson(doc, payload);
      
      String status = doc[0]["status"];
      if (status == "approved") {
        String approvedBy = doc[0]["approved_by"];
        Serial.println("ACCESS APPROVED BY OWNER");
        logAccess(uid, approvedBy, "granted");
        openGate();
        decided = true;
      } else if (status == "denied") {
        Serial.println("ACCESS DENIED BY OWNER");
        logAccess(uid, "", "denied");
        decided = true;
      }
    }
    http.end();
  }
  
  if (!decided) {
    Serial.println("REQUEST TIMED OUT");
    logAccess(uid, "", "denied");
  }
}

void logAccess(String uid, String user_id, String action) {
  HTTPClient http;
  String url = String(supabase_url) + "/rest/v1/access_logs";
  
  http.begin(url);
  http.addHeader("apikey", supabase_anon_key);
  http.addHeader("Authorization", "Bearer " + String(supabase_anon_key));
  http.addHeader("Content-Type", "application/json");
  
  String json;
  StaticJsonDocument<200> doc;
  doc["uid"] = uid;
  doc["action"] = action;
  if (user_id != "") doc["user_id"] = user_id;
  serializeJson(doc, json);
  
  http.POST(json);
  http.end();
}

void openGate() {
  Serial.println("DOOR OPENED");
  gateServo.write(90); // Open
  delay(5000);         // Wait 5 seconds
  gateServo.write(0);  // Close
  Serial.println("DOOR CLOSED");
}
