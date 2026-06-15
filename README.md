# SecureGate: IoT RFID Access System

A complete production-ready IoT system for gate access control using ESP32, Supabase, and Expo React Native.

## Features
- **Real-time Monitoring:** Instant updates for scans and access logs.
- **Remote Approval:** Approve or deny unknown card scans from anywhere.
- **RFID Management:** Add, edit, and delete RFID cards through the mobile app.
- **Push Notifications:** Get alerted immediately when an unknown card is scanned.
- **Secure:** Row Level Security (RLS) ensures only authorized users can manage cards.

## Tech Stack
- **Mobile:** Expo React Native (TS), NativeWind, React Query, Zustand.
- **Hardware:** ESP32, RC522 RFID Reader, Servo/Relay.
- **Backend:** Supabase (Auth, DB, Realtime, Edge Functions).

## Setup Instructions

### 1. Supabase Backend
1. Create a new Supabase project.
2. Run the SQL schema in `supabase/migrations/20260614000000_initial_schema.sql` in the SQL Editor.
3. Enable Realtime for `access_requests` and `access_logs` in the Supabase Dashboard.
4. Deploy the Edge Function in `supabase/functions/notify-access-request`.
5. Set the following secrets in Supabase:
   - `SUPABASE_URL`: Your project URL.
   - `SUPABASE_SERVICE_ROLE_KEY`: Your service role key.

### 2. Mobile App
1. Navigate to the `mobile` directory.
2. Create a `.env` file with:
   ```
   EXPO_PUBLIC_SUPABASE_URL=your-project-url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
3. Run `npm install`.
4. Run `npx expo start`.

### 3. ESP32 Hardware
1. Open `esp32/SecureGate_ESP32.ino` in Arduino IDE.
2. Install required libraries:
   - `MFRC522`
   - `ESP32Servo`
   - `ArduinoJson`
3. Update `ssid`, `password`, `supabase_url`, and `supabase_anon_key` in the code.
4. Upload to your ESP32.

## Hardware Wiring
- RC522 SDA -> GPIO 5
- RC522 SCK -> GPIO 18
- RC522 MOSI -> GPIO 23
- RC522 MISO -> GPIO 19
- RC522 RST -> GPIO 22
- RC522 3.3V -> 3.3V
- RC522 GND -> GND
- Servo Signal -> GPIO 4
- Servo VCC -> 5V
- Servo GND -> GND
