# Smart Tourist Safety & Monitoring System

## Overview

A full-stack safety platform for tourists with real-time GPS tracking, emergency alerting, digital identity verification (QR-based), and an admin monitoring dashboard. The system connects **tourists** (mobile app), **authorities** (admin dashboard), and a **NestJS backend** via REST + WebSocket for real-time communication.

---

## System Architecture

```
┌─────────────────────┐     REST + WS      ┌──────────────────┐     REST + WS      ┌─────────────────────┐
│   Mobile App        │ ◄──────────────►   │   Backend API    │ ◄──────────────►   │   Admin Dashboard   │
│   (Expo / RN)       │                    │   (NestJS)       │                    │   (React / Vite)    │
│                     │   socket.io        │                  │   socket.io        │                     │
│  - Tourist features │                    │  - JWT Auth      │                    │  - Live Map         │
│  - SOS Alerts       │                    │  - Alert Engine  │                    │  - Alert Mgmt       │
│  - Live Tracking    │                    │  - Location      │                    │  - User Mgmt        │
│  - Digital ID / QR  │                    │  - QR Verify     │                    │  - Real-time Feed   │
│  - Emergency Contact│                    │  - WebSocket     │                    │                     │
└─────────────────────┘                    └────────┬─────────┘                    └─────────────────────┘
                                                    │
                                                    ▼
                                           ┌──────────────────┐
                                           │     MySQL DB     │
                                           │                  │
                                           │  - users         │
                                           │  - alerts        │
                                           └──────────────────┘
```

---

## Packages

### 1. Backend (`apps/backend/`) — NestJS 10 + MySQL + Socket.IO

| Port | Description |
|------|-------------|
| 5000 | REST API + WebSocket server |

**Modules:**

| Module | Purpose |
|--------|---------|
| **Auth** | JWT-based login/register (passport + bcryptjs), role-based guards (tourist/admin/police/authority) |
| **Users** | User CRUD, digital ID generation, location persistence |
| **Alerts** | Emergency alert lifecycle with priority engine, status workflow (active → acknowledged → dispatched → resolved) |
| **Location** | GPS location ingestion — persists to DB + in-memory cache + emits events |
| **Verification** | QR code generation with HMAC-SHA256 signature, QR verification (cryptographic), quick digital ID lookup, bulk verify |
| **Socket** | Real-time WebSocket gateway — location broadcasts, alert broadcasts, user stats, online tracking |

### 2. Admin Dashboard (`apps/admin/`) — React 19 + Vite + Tailwind v4

| Port | Description |
|------|-------------|
| 3000 (dev) | Admin web interface |

**Pages:**

| Page | Route | Purpose |
|------|-------|---------|
| Login | `/login` | Admin authentication |
| Register | `/register` | Admin registration |
| Overview | `/overview` | Dashboard with stat cards, recent alerts, live feed |
| Alerts | `/alerts` | Full alert table with search, filter, resolve workflow |
| Live Map | `/map` | Leaflet map with live tourist markers + alert markers |
| Users | `/users` | User list with role badges, online status |
| Activity | `/activity` | Real-time socket event feed with search, filters, stat cards, event distribution chart |

### Offline Mesh Network (`apps/mobile/src/modules/offlineMesh/`)

The offline mesh module enables P2P communication between mobile devices via **BLE (Bluetooth Low Energy)** when internet connectivity is unavailable. It follows a store-and-forward architecture:

| Module | File | Purpose |
|--------|------|---------|
| MeshMessage | `meshMessage.ts` | Message types, interfaces, serialization |
| MeshDatabase | `meshDatabase.ts` | SQLite schema (mesh_messages, seen_messages, mesh_config, pending_alerts) |
| MeshStorage | `meshStorage.ts` | CRUD operations for mesh messages/storage |
| BLEAdvertiser | `bleAdvertiser.ts` | Advertises mesh service via BLE (dev build only) |
| BLEScanner | `bleScanner.ts` | Scans for nearby mesh devices (dev build only) |
| MeshSync | `meshSync.ts` | Core sync logic: scan → connect → exchange unseen messages → decrease TTL → forward |
| BackgroundMeshService | `backgroundMeshService.ts` | Background sync via react-native-background-actions (optional) |
| MeshManager | `meshManager.ts` | Orchestrates foreground + background sync, location polling |
| NetworkMonitor | `networkMonitor.ts` | Pings `clients3.google.com/generate_204` every 30s for internet recovery |
| MeshSettingsScreen | `mesh-settings.tsx` | Mobile UI for mesh status, toggle, stats |

**Key Features:**
- **BLE-based** — GATT service UUID `a3e6b8c0-1d4e-4f5a-9b2c-3d8e7f6a5b4c` with discovery + message characteristics
- **TTL-based relay** — Messages have default TTL of 10, decremented on each hop; discarded at TTL=0
- **Deduplication** — `seen_messages` table prevents duplicate processing
- **Expo Go compatible** — Native modules (BLE, background) are optional; app degrades gracefully
- **SOS fallback** — Mesh sync is attempted when REST API fails in emergency flow
- **Admin config** — Mesh polling interval, scan interval, and TTL are configurable via the admin dashboard

**Admin Mesh Settings Page** (`/dashboard/mesh-settings`):
- Polling interval configuration (sync, scan, location sync)
- Mesh parameters (TTL, max hop count, enable/disable)
- Real-time status indicator

### 3. Mobile App (`apps/mobile/`) — Expo 54 + React Native

**Screens (Tab Navigator):**

| Screen | Tab | Purpose |
|--------|-----|---------|
| Home | Home | Dashboard: GPS status, weather card, ID card, quick actions (SOS/Digital ID/Contacts/Live Track), location card |
| Digital ID | My ID | Tourist pass display, QR code generation, share profile, call emergency contact |
| Emergency | Emergency | Panic button (pulsing), emergency type selector (9 types), message input, send SOS via socket + REST |
| AI Chat | AI Chat | ChatGPT-style AI assistant for Nepal tourism (OpenRouter, markdown, quick questions, AsyncStorage persistence) |

**Hidden Screens:**

| Screen | Access | Purpose |
|--------|--------|---------|
| Weather | Home card tap | Full weather screen: 15 Nepal locations, current conditions, 5-day forecast, trekking advice |
| Login | Initial | Email/password login |
| Register | Login screen | Account creation |
| Emergency Contact | Home quick action | Manage emergency contact (add/edit/remove/call/SMS) |

---

## Database Schema

### `users`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID (PK) | Auto-generated |
| name | VARCHAR(100) | |
| email | VARCHAR(255) | Unique index |
| password | VARCHAR(255) | bcrypt-hashed, excluded from default SELECT |
| phone | VARCHAR(20) | |
| emergencyContact | VARCHAR(20) | Nullable |
| role | VARCHAR(20) | tourist / admin / police / authority / tourism_official |
| digitalId | VARCHAR(50) | Unique index, auto-generated (e.g. `TID1712345678901234`) |
| isActive | BOOLEAN | Default true |
| lastLatitude | DOUBLE | Nullable, last known GPS latitude |
| lastLongitude | DOUBLE | Nullable, last known GPS longitude |
| lastLocationAt | TIMESTAMP | Nullable, timestamp of last location update |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

**Relationships:** One user has many alerts.

### `alerts`

| Column | Type | Notes |
|--------|------|-------|
| id | UUID (PK) | Auto-generated |
| userId | UUID (FK) | References users.id |
| type | ENUM | panic, medical, accident, theft, harassment, lost, natural_disaster, fire, violence, suspicious_activity, transport, other |
| status | ENUM | active, acknowledged, dispatched, resolved |
| priority | ENUM | LOW, MEDIUM, HIGH, CRITICAL |
| latitude | DOUBLE | Alert location |
| longitude | DOUBLE | Alert location |
| message | TEXT | Nullable, optional description |
| resolvedAt | TIMESTAMP | Nullable |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

**Priority Mapping:**

| Type | Priority |
|------|----------|
| medical, fire, violence, natural_disaster | CRITICAL |
| panic, accident, harassment | HIGH |
| theft, lost | MEDIUM |
| other, suspicious_activity, transport | LOW |

**Alert Status Lifecycle:**

```
active → acknowledged → dispatched → resolved
```

---

## Authentication System

### JWT Token

- **Payload:** `{ sub: userId, email, role, digitalId }`
- **Expiry:** 7 days (configurable via `JWT_EXPIRES_IN`)
- **Signed with:** `JWT_SECRET` from env

### Roles

| Role | Access |
|------|--------|
| tourist | Mobile app only |
| admin | Full admin dashboard access |
| police | Intermediate (role defined but not yet scoped) |
| authority | Intermediate (role defined but not yet scoped) |
| tourism_official | Intermediate (role defined but not yet scoped) |

### Auth Flow

1. User registers → password hashed with bcryptjs (10 rounds) → digital ID generated → JWT returned
2. User logs in → credentials verified → JWT returned
3. All subsequent requests include `Authorization: Bearer <token>` header
4. Global `JwtAuthGuard` validates every request (except `@Public()` endpoints)
5. `RolesGuard` enforces role-based access with `@Roles('admin')` decorator
6. `@Public()` decorator bypasses JWT auth (used for login, register, health, verify endpoints)

---

## QR Code & Digital ID System

### Digital ID Generation

When a user registers, a unique digital ID is auto-generated:

```
{rolePrefix}ID{timestamp}{random4digits}
```

- **Role prefixes:** T=tourist, A=admin, P=police, etc.
- **Example:** `TID1712345678901234`
- Stored in `users.digital_id` with a unique index

### QR Code Generation (Backend)

`VerificationService.generateQRCodeData(user)`:

1. Creates a JSON payload:
   ```json
   {
     "digitalId": "TID1712345678901234",
     "name": "John Doe",
     "email": "john@example.com",
     "phone": "+1234567890",
     "issuedAt": 1712345678000,
     "expiresAt": 1712432078000,
     "signature": "a1b2c3d4e5f6..."
   }
   ```
2. **Signature:** HMAC-SHA256 of `{digitalId}-{issuedAt}` using `JWT_SECRET` as the key
3. **Expiry:** 24 hours from `issuedAt`

**Endpoints:**
- `GET /api/v1/verify/generate-qr/:digitalId` — JWT auth required
- `GET /api/v1/verify/qr-public/:digitalId` — Public (for scanning)

### QR Code Display (Mobile)

- **Library:** `react-native-qrcode-svg`
- **Screen:** Digital ID tab → tap "Show QR" → full-screen modal
- Falls back to a simple JSON QR if the API call fails

### QR Code Verification (Backend)

`VerificationService.verifyQRCode(qrDataString)`:

1. Parse QR data JSON
2. **Expiry check:** `Date.now() > qrData.expiresAt` → `EXPIRED`
3. **Signature verification:** Recompute HMAC and compare → `INVALID_SIGNATURE`
4. **User lookup:** Find by `digitalId` → `NOT_FOUND` if missing
5. **Success:** Returns user data (name, email, phone, emergencyContact)

**Verification Endpoints:**

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/api/v1/verify/:digitalId` | GET | Public | Quick digital ID lookup |
| `/api/v1/verify/qr` | POST | Public | Verify scanned QR data |
| `/api/v1/verify/bulk` | POST | Public | Batch verify up to 100 IDs |
| `/api/v1/verify/stats` | GET | Public | Verification statistics |
| `/api/v1/verify/qr-public/:digitalId` | GET | Public | Generate public QR data |
| `/api/v1/verify/generate-qr/:digitalId` | GET | JWT | Generate QR data (authenticated) |

### Tourist Pass / Verification Flow

1. **Tourist registers** → receives digital ID automatically
2. **Tourist views pass** on mobile (Digital ID tab) — "OFFICIAL TOURIST PASS" card
3. **Tourist generates QR** from their pass — cryptographically signed data with 24h expiry
4. **Authority verifies** by:
   - **Quick lookup:** Enter digital ID on admin or scan endpoint
   - **QR scan:** Scan tourist's QR code → POST to verify endpoint → server validates HMAC signature + expiry
   - **Bulk verify:** Submit multiple digital IDs for batch verification
5. **Response** includes verified identity data (name, email, phone, emergency contact)
6. **Security:** QR codes cannot be forged (HMAC-signed), cannot be replayed after 24h expiry

---

## Emergency Alert System (End-to-End)

### Mobile Triggers

1. **Home screen:** Tap "SOS Alert" quick action → confirmation dialog → navigates to Emergency screen
2. **Emergency screen:** Tap large pulsating "PANIC" button → immediate SOS with default message
3. **Emergency screen:** Select type + optional message → tap "Send SOS Alert"

### Transmission

1. **Socket (primary):** `socketService.sendEmergencyAlert()` emits `emergency_alert` via WebSocket with location, message, type — the socket gateway creates the alert in the database
2. **REST (fallback):** If socket is not connected, `alertApi.create()` sends `POST /api/v1/alerts` — mesh sync attempted if REST also fails
3. **SMS to emergency contact:** If contact set, sends SMS with location link:
   ```
   🚨 EMERGENCY ALERT - [Name]
   ID: [digitalId]
   📍 Location: https://maps.google.com/maps?q=[lat],[lng]
   📝 [message]
   ⏰ [timestamp]
   Sent via Tourist Safety Application
   ```

### Backend Processing

1. `SocketGateway.handleEmergencyAlert()` receives the event
2. `AlertService.create()`:
   - Determines priority from type
   - Saves alert with `status: active`
   - Emits `alert.created` event via EventEmitter2
3. `SocketAdminGateway` listens for `alert.created`:
   - Broadcasts to all `admins` room via `socketGateway.broadcastToAdmins('emergency_alert', payload)`
   - Payload: user info, location, priority, type, timestamp

### Admin Response

1. Admin receives `emergency_alert` event in real-time
2. **OverviewPage:** Shows active alert banner + live alert feed
3. **AlertsPage:** Alert table with search, filter, resolve
4. **LiveMapPage:** Red bouncing alert markers on map
5. **Admin resolves:** `POST /api/v1/alerts/:id/resolve` → status = resolved → `alert_resolved` broadcast to admins + tourist notification

---

## Location Tracking System (End-to-End)

### Mobile Tracking

1. **On launch:** Requests GPS permission via `expo-location`
2. **Single location:** Gets current position → pushes via socket + REST
3. **Live Track toggle:** Home screen quick action
   - **Start:** `ExpoLocation.watchPositionAsync()` with `distanceInterval: 10m`, `timeInterval: 30s`
   - On update: `socketService.sendLocation(lat, lng, accuracy)` + `locationApi.update()` (REST backup)
   - **Stop:** Removes the watcher

### Socket Transmission

1. Mobile emits `location_update` via socket
2. If socket not connected, queues as `pendingLocation` and sends once authenticated
3. Socket authenticates with JWT on connect

### Backend Processing

1. `SocketGateway.handleLocationUpdate()` — validates auth, calls `locationService.updateLocation()`
2. `LocationService.updateLocation()`:
   - Persists to DB (`lastLatitude`, `lastLongitude`, `lastLocationAt`)
   - Updates in-memory Map for fast access
   - Emits `location.updated` event
3. `SocketAdminGateway` listens → broadcasts `location_update` to all admin clients

### Admin Display

1. **LiveMapPage:** Leaflet map with green pulsing markers for live tourists, blue for last-known location
2. **Marker popup:** User name, email, digital ID, coordinates, timestamp
3. **Side panel:** Live tourists list with click-to-center
4. **UsersPage:** "LIVE" badge on currently tracking users
5. **TopBar:** Green pulse indicator when socket connected

---

## WebSocket System

### Gateways

| Gateway | Namespace | Purpose |
|---------|-----------|---------|
| SocketGateway | `/` (default) | Main real-time hub — auth, location, alerts, admin queries |
| AlertGateway | `/alerts` | Dedicated alert broadcasting |
| SocketAdminGateway | (none — event bridge) | Listens to backend events → forwards to admin broadcasts |

### Events (SocketGateway)

**Client → Server:**

| Event | Payload | Auth Required |
|-------|---------|---------------|
| `authenticate` | `{ token, userType }` | No (used to auth) |
| `location_update` | `{ latitude, longitude, accuracy? }` | Yes (via authenticate) |
| `emergency_alert` | `{ location: {lat,lng}, message?, type? }` | Yes |
| `get_user_locations` | — | Admin only |
| `get_online_users` | — | Admin only |
| `ping` | — | No |

**Server → Client:**

| Event | Payload | Recipient |
|-------|---------|-----------|
| `authenticated` | `{ success, userId, userType }` | Auth client |
| `auth_error` | `{ message }` | Auth client |
| `emergency_sent` | `{ success, alertId, message }` | Sender |
| `error` | `{ message }` | Sender |
| `user_stats` | `{ totalConnected, onlineTourists, onlineAdmins }` | Admin room |
| `emergency_alert` | Full alert details | Admin room |
| `alert_resolved` | `{ alertId, resolvedAt }` | Admin room + involved tourist |
| `location_update` | `{ userId, latitude, longitude, timestamp }` | Admin room |
| `user_locations` | Array of `LocationUpdate` | Requesting admin |
| `online_users` | Array of user data + locations | Requesting admin |
| `pong` | `{ timestamp }` | Requester |

### Connection Management

- `connectedUsers: Map<userId, { socketId, userType, digitalId }>`
- Admin users join `admins` room on auth
- On disconnect: remove from map, remove location, broadcast updated stats
- Auto-reconnect: mobile has `reconnection: true, delay: 2s, attempts: 10`

---

## API Routes Summary

### Health

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/health` | Public | Health check |

### Auth

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/v1/auth/register` | Public | Register new user |
| POST | `/api/v1/auth/login` | Public | Login, returns JWT |
| GET | `/api/v1/auth/me` | JWT | Current user profile |

### Users

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/api/v1/users` | Admin | List all users |
| GET | `/api/v1/users/stats` | Admin | User statistics |
| GET | `/api/v1/users/:id` | Admin | Get user by ID |
| PATCH | `/api/v1/users/:id` | Admin | Update user |

### Alerts

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/v1/alerts` | JWT | Create alert |
| GET | `/api/v1/alerts` | Admin | List all alerts |
| GET | `/api/v1/alerts/active` | Admin | Active alerts |
| GET | `/api/v1/alerts/stats` | Admin | Alert statistics |
| GET | `/api/v1/alerts/my` | JWT | Current user's alerts |
| POST | `/api/v1/alerts/:id/resolve` | Admin | Resolve alert |

### Location

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/v1/location/update` | JWT | Update GPS location |

### Verification

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/api/v1/verify/stats` | Public | Verification stats |
| GET | `/api/v1/verify/:digitalId` | Public | Quick digital ID lookup |
| POST | `/api/v1/verify/qr` | Public | Verify QR code data |
| POST | `/api/v1/verify/bulk` | Public | Bulk verify IDs |
| GET | `/api/v1/verify/qr-public/:digitalId` | Public | Generate public QR data |
| GET | `/api/v1/verify/generate-qr/:digitalId` | JWT | Generate QR data |

### Socket

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/api/v1/socket/stats` | Public | WebSocket connection stats |

---

## Environment Variables

### Backend (`.env` in `apps/backend/`)

```
PORT=5000
HOST=0.0.0.0
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=root
DB_NAME=tourist
DB_SYNC=true
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
CORS_ORIGIN=*
LOG_LEVEL=debug
```

### Mobile (create `apps/mobile/.env`)

```
EXPO_PUBLIC_API_URL=http://192.168.1.143:5000
EXPO_PUBLIC_OPENROUTER_API_KEY=sk-or-v1-your-key-here
```

### Admin (create `apps/admin/.env`)

```
VITE_API_URL=http://localhost:5000
```

---

## Development Setup

### Prerequisites

- Node.js 18+
- pnpm
- MySQL 8+

### Backend

```bash
pnpm --filter @tourism/backend install
# Set up .env with your MySQL credentials
pnpm --filter @tourism/backend seed    # Seed test users
pnpm --filter @tourism/backend dev     # Start on :5000
```

### Admin

```bash
pnpm --filter @tourism/admin install
pnpm --filter @tourism/admin dev       # Start on :3000
```

### Mobile

```bash
pnpm --filter @tourism/mobile install
pnpm --filter @tourism/mobile dev      # Start Expo
```

### Seed Users

| Email | Password | Role | Digital ID |
|-------|----------|------|------------|
| admin@touristsafety.com | admin123 | admin | AID10000000000001 |
| police1@test.com | admin123 | police | PID10000000000002 |
| tourist1@test.com | admin123 | tourist | TID10000000000003 |
| bikky@gmail.com | admin123 | tourist | TID10000000000004 |

---

## Security Considerations

- Passwords hashed with bcryptjs (10 rounds)
- JWT tokens with 7-day expiry
- Password field excluded from default SQL SELECT
- QR codes HMAC-SHA256 signed to prevent forgery
- QR codes expire after 24 hours (replay prevention)
- Global JWT guard with `@Public()` opt-out
- Role-based access control with `@Roles()` decorator
- Input validation with `class-validator` (whitelist, forbidNonWhitelisted)
- Helmet.js security headers
- CORS configurable via environment
- Mobile uses SecureStore (iOS Keychain / Android Keystore)
- Global exception filter — stack traces hidden in production

---

## Project Structure

```
the_evils-main/
├── docs/
├── apps/
│   ├── backend/
│   │   └── src/
│   │       ├── main.ts
│   │       ├── app.module.ts
│   │       ├── health.controller.ts
│   │       ├── config/           # Env config, TypeORM
│   │       ├── common/           # Decorators, guards, filters, interceptors
│   │       └── modules/
│   │           ├── auth/         # JWT auth
│   │           ├── users/        # User CRUD
│   │           ├── alerts/       # Emergency alerts
│   │           ├── location/     # GPS tracking
│   │           ├── verification/ # QR + digital ID
│   │           └── socket/       # WebSocket gateways
│   │
│   ├── admin/
│   │   └── src/
│   │       ├── main.tsx
│   │       ├── App.tsx
│   │       ├── auth/             # Auth provider + guard
│   │       ├── components/
│   │       │   ├── layout/       # DashboardLayout, Sidebar, TopBar
│   │       │   ├── pages/        # Overview, Alerts, LiveMap, Users, Activity
│   │       │   └── ui/           # shadcn-style components
│   │       ├── hooks/            # useSocket, useApi
│   │       ├── services/         # Axios API client
│   │       └── styles/           # globals.css (Tailwind + CSS vars)
│   │
│   └── mobile/
│       └── src/
│           ├── app/              # Expo Router screens
│           │   ├── _layout.tsx
│           │   ├── auth/         # login.tsx, register.tsx
│           │   └── (app)/        # index.tsx (Home), digital-id.tsx, emergency.tsx,
│           │                      # emergency-contact.tsx, ai-assistant.tsx, weather.tsx, mesh-settings.tsx
│           ├── config/           # API URLs, chat config (OpenRouter model, system prompt, quick questions)
│           ├── services/         # api, chat, socket, location, weather, emergencyContact
│           ├── types/            # TypeScript interfaces (User, Alert, ChatMessage, WeatherData, etc.)
│           └── modules/          # offlineMesh/, etc.
```

---

## Docker Deployment

### Production Stack

```
┌──────────────────────────────────────────────────────────┐
│                   Docker Compose                          │
│                                                          │
│  ┌──────────────┐    ┌──────────────┐    ┌────────────┐  │
│  │  MySQL 8.0   │    │  NestJS API  │    │  Nginx     │  │
│  │  (persistent)│◄───│  (Node 20)   │◄───│  (Admin    │  │
│  │              │    │  Port 5000   │    │   Static)  │  │
│  └──────────────┘    └──────────────┘    │  Port 80   │  │
│                                          └────────────┘  │
└──────────────────────────────────────────────────────────┘
```

### Services

| Service | Image | Port | Purpose |
|---------|-------|------|---------|
| `mysql` | mysql:8.0 | 3306 | Database with health check |
| `backend` | Custom (Dockerfile.backend) | 5000 | NestJS API + WebSocket |
| `admin` | Custom (Dockerfile.admin) | 80 | Nginx-served React SPA |

### Dockerfiles

**`docker/Dockerfile.backend`** — Multi-stage build:
1. `prod-deps` — Install only production dependencies
2. `build` — Full install + TypeScript compilation
3. `runtime` — Copy dist + prod node_modules, run with `node dist/main`

**`docker/Dockerfile.admin`** — Multi-stage build:
1. `build` — Install deps + build React app via Vite
2. `runtime` — Copy static files to Nginx, serve with gzip + caching

### Compose Files

| File | Use |
|------|-----|
| `docker/docker-compose.yml` | Production deployment |
| `docker/docker-compose.dev.yml` | Development with rebuild-on-change |

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DB_PASSWORD` | No | `root` | MySQL root password |
| `DB_NAME` | No | `tourist` | Database name |
| `JWT_SECRET` | **Yes** | — | JWT signing secret |
| `JWT_EXPIRES_IN` | No | `7d` | Token expiration |
| `CORS_ORIGIN` | No | `*` | Allowed CORS origins |
| `LOG_LEVEL` | No | `info` | Logging verbosity |

### Commands

```bash
# Production
pnpm docker:up       # Start all services
pnpm docker:down     # Stop all services
pnpm docker:build    # Rebuild images

# Development
pnpm docker:dev:up   # Start with debug logging
pnpm docker:dev:down
pnpm docker:dev:build

# Logs
pnpm docker:logs     # Production logs
pnpm docker:dev:logs # Dev logs
```

### Data Persistence

MySQL data is stored in a named Docker volume (`mysql-data` / `mysql-data-dev`) to survive container restarts. To reset:

```bash
docker compose -f docker/docker-compose.yml down -v
```

