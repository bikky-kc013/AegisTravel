<p align="center">
  <h1 align="center">Smart Tourist Safety & Monitoring System</h1>
  <p align="center">Real-time safety platform for tourists — digital ID verification, live GPS tracking, emergency SOS, and AI assistant.</p>
</p>

<p align="center">
  <a href="#features"><strong>Features</strong></a> ·
  <a href="#architecture"><strong>Architecture</strong></a> ·
  <a href="#quick-start"><strong>Quick Start</strong></a> ·
  <a href="#docs"><strong>Docs</strong></a> ·
  <a href="#contributing"><strong>Contributing</strong></a>
</p>

## Features

| Feature | Description |
|---------|-------------|
| **Digital ID + QR** | Cryptographically verified identity (HMAC-signed, 24h expiry) |
| **Live GPS Tracking** | Real-time location broadcast via WebSocket |
| **SOS Alerts** | One-tap panic button with 9 alert types + SMS notification |
| **AI Assistant** | Tourism-focused chatbot powered by OpenRouter |
| **Weather Data** | Current conditions + 5-day forecast for 15+ Nepal destinations |
| **Admin Dashboard** | Live map, alert management, real-time activity feed |
| **Role-based Access** | tourist / admin / police / authority with JWT guards |
| **Offline Mesh** | BLE peer-to-peer SOS/location relay without internet |
| **Bulk Verification** | Verify up to 100 tourist IDs at once |

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│  Mobile App  │────▶│  Admin Dash  │     │  MySQL DB    │
│  (Expo/RN)   │     │  (React/Vite)│     │              │
└──────┬───────┘     └──────┬───────┘     └──────┬───────┘
       │                    │                    │
       │     ┌──────────────┴──────────────┐     │
       └─────│     NestJS Backend API      │─────┘
             │  (REST + WebSocket + Auth)  │
             └──────────────┬──────────────┘
                            │
                    ┌───────┴────────┐
                    │  Offline Mesh  │
                    │  (BLE P2P)     │
                    └────────────────┘
```

## Quick Start

### Prerequisites

- Node.js >= 20
- pnpm >= 9
- Docker & Docker Compose

### 1. Clone and Install

```bash
git clone https://github.com/your-org/tourist-safety-system.git
cd tourist-safety-system
pnpm install
```

### 2. Configure Environment

```bash
cp .env.example .env
cp apps/backend/.env.example apps/backend/.env
cp apps/mobile/.env.example apps/mobile/.env
```

### 3. Start Infrastructure

```bash
docker compose -f docker/docker-compose.dev.yml up -d mysql
```

### 4. Run Services

```bash
# Backend API (port 5000)
pnpm backend:dev

# Admin Dashboard (port 3000)
pnpm admin:dev

# Mobile App
pnpm mobile:dev
```

### 5. Seed Database

```bash
pnpm db:seed
```

**Seed credentials:**

| Email | Password | Role |
|-------|----------|------|
| admin@touristsafety.com | admin123 | admin |
| police@touristsafety.com | admin123 | police |
| tourist1@test.com | admin123 | tourist |
| tourist2@test.com | admin123 | tourist |

### Production Deployment

```bash
docker compose -f docker/docker-compose.yml up -d
```

## Documentation

- [System Architecture](docs/SYSTEM_ARCHITECTURE.md) — detailed module breakdown, database schema, API routes, WebSocket events
- [Contributing](CONTRIBUTING.md) — development workflow and guidelines
- [Security](SECURITY.md) — vulnerability reporting and security best practices

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Monorepo | pnpm workspaces |
| Backend | NestJS, TypeORM, MySQL, Socket.IO |
| Admin | React 19, Vite, Tailwind CSS, Leaflet, Recharts |
| Mobile | Expo, React Native, Expo Router |
| Auth | Passport, JWT, bcryptjs |
| Real-time | Socket.IO (WebSocket) |
| Offline | BLE (Bluetooth Low Energy) |

## License

[MIT](LICENSE)
