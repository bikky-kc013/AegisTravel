# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability, please report it privately by emailing the project maintainers. **Do not** disclose it publicly until it has been addressed.

Please include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Any suggested fixes (if known)

## Security Best Practices

When deploying this system:

1. **JWT Secret**: Always set a strong, unique `JWT_SECRET` environment variable (64+ random characters)
2. **Database Credentials**: Change default database passwords immediately
3. **CORS**: Restrict `CORS_ORIGIN` to known domains in production
4. **HTTPS**: Always use TLS/SSL in production environments
5. **Environment Files**: Never commit `.env` files to version control
6. **API Keys**: Rotate OpenRouter API keys regularly
7. **Dependencies**: Keep all dependencies updated via `pnpm audit` and `pnpm update`
8. **Database**: Disable `DB_SYNC=true` in production; use proper migrations

## Supported Versions

| Version | Supported |
|---------|-----------|
| 2.x     | Yes       |
| < 2.0   | No        |
