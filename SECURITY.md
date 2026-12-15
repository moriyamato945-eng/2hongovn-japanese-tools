# Security Policy

## Supported versions

Security fixes are applied to the latest release on the default branch.

## Reporting a vulnerability

Please use GitHub private vulnerability reporting if it is enabled for the repository. Do not open a public issue containing credentials, private subtitle data, personal data, or exploit details for an unpatched vulnerability.

Include:

- affected version or commit;
- a minimal synthetic reproduction;
- expected and actual behavior;
- potential impact.

Maintainers will acknowledge reports when possible and coordinate a fix before public disclosure.

## Scope and data rules

This project is a local, dependency-free library and CLI. It must not contain application source code, production or test backends, databases, user data, private subtitle corpora, payment/admin systems, backups, internal logs, API keys, OAuth secrets, cloud tokens, or encryption keys.

Use only synthetic examples. `.env.example` may document optional non-secret settings, but real credentials must never be committed.
