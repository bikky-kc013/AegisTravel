# Contributing

Thank you for your interest in contributing to the Smart Tourist Safety System!

## Getting Started

1. Fork the repository
2. Clone your fork
3. Install dependencies: `pnpm install`
4. Set up environment variables (see `.env.example` files)
5. Start the database: `docker compose -f docker/docker-compose.dev.yml up -d mysql`
6. Run the backend: `pnpm backend:dev`
7. Run the admin dashboard: `pnpm admin:dev`
8. Run the mobile app: `pnpm mobile:dev`

## Development Workflow

- Create a feature branch from `main`
- Make your changes
- Run linting: `pnpm lint`
- Ensure the build passes: `pnpm build`
- Submit a pull request

## Project Structure

```
├── apps/
│   ├── backend/       # NestJS REST + WebSocket API
│   │   ├── src/
│   │   │   ├── modules/   # auth, users, alerts, location, verification, socket, mesh
│   │   │   ├── common/    # decorators, filters, interceptors, interfaces
│   │   │   ├── config/    # env config, typeorm datasource
│   │   │   └── seeders/   # database seeders
│   │   └── ...
│   ├── admin/         # React admin dashboard (Vite + Tailwind)
│   │   ├── src/
│   │   │   ├── components/  # layout, pages, ui (shadcn)
│   │   │   ├── auth/        # auth provider, route guards
│   │   │   ├── hooks/       # useSocket
│   │   │   └── services/    # API client
│   │   └── ...
│   └── mobile/        # Expo React Native app for tourists
│       ├── src/
│       │   ├── app/         # Expo Router screens (auth, tabs)
│       │   ├── services/    # api, socket, location, chat, weather
│       │   ├── modules/     # offlineMesh (BLE P2P)
│       │   └── config/      # API URLs, AI config
│       └── ...
├── docker/            # Dockerfiles, Compose configs, Nginx config
├── docs/              # System architecture documentation
├── .github/
│   └── workflows/     # CI/CD pipelines
├── package.json       # Root workspace config
├── pnpm-workspace.yaml
├── tsconfig.base.json # Shared TypeScript configuration
└── ...
```

## Code Style

- TypeScript strict mode is enabled across all apps
- Use existing patterns for consistency
- Run `pnpm format` before committing
- Write meaningful commit messages

## Pull Request Guidelines

- Keep PRs focused on a single concern
- Include a clear description of changes
- Update documentation if needed
- Verify the build passes before submitting

## Reporting Issues

- Use GitHub Issues to report bugs
- Include steps to reproduce, expected behavior, and actual behavior
- Mention your environment (OS, Node version, browser)
