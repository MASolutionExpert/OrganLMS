# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.1] - 2026-12-12

### Removed

- The Flutter student mobile app and its screenshots. The web app is the only client.
- Unused frontend components, hooks, CSS and test-only pages, plus the dead Code Editor dependencies (`prismjs`, `react-simple-code-editor`).

## [1.0.0] - 2026-12-12

### Added

- First public release of OrganLMS, the open-source learning management system.
- Django REST API with multi-tenant organisations, courses, quizzes, tasks, certificates, analytics and gamification.
- React web app for admins, trainers and learners, with a light and dark theme.
- Docker development stack (Postgres, Redis, Django, Celery and Vite) and a production Dockerfile.
- Continuous integration for backend tests and lint, frontend tests, lint and build, and REUSE license checks.
- Release pipeline that publishes the backend image to GitHub Container Registry and creates a GitHub Release on every version tag.

[Unreleased]: https://github.com/MASolutionExpert/OrganLMS/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/MASolutionExpert/OrganLMS/releases/tag/v1.0.1
[1.0.0]: https://github.com/MASolutionExpert/OrganLMS/releases/tag/v1.0.0
