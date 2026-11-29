# Security Policy

## Supported versions

The project is in early development. No production release is currently declared supported.

## Reporting a vulnerability

Please do not publish API keys, personal data, exploit details, or an unpatched
security vulnerability in a public issue.

Use GitHub's private vulnerability reporting feature if enabled. Otherwise
contact the repository owner privately through GitHub and include a concise
description, affected component, impact, and safe reproduction steps.

## Security expectations

- Keep API credentials server-side.
- Rotate any credential that has been exposed.
- Validate user input and AI output.
- Apply authorization checks to case and history endpoints.
- Minimize personal data collection and define retention before production.
