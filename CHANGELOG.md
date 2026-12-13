# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Form fields follow one direction rule: Latin-only values (email, password, phone, URL, number, date) are typed and shown from left to right, Persian free text stays right-to-left.

## [1.1.0] - 2026-12-13

### Added

- Super admin panel with operator limits and a pre-release flow.
- Super admin page that lists login logs.
- Production server installer and updater (`deploy/install.sh` and `deploy/update.sh`) with timestamped install and update logs.
- Public mirror fallback for the Docker Hub 403 error, so the installer keeps working when Docker Hub is blocked.
- Prebuilt backend and web images in GitHub Container Registry for every release, so servers do not build the images locally.

### Changed

- The whole web interface is translated to Persian, with a right-to-left layout.
- Dates and times use the `fa-IR` locale, so they show the Persian calendar with Latin digits.
- The backend runs with `LANGUAGE_CODE=fa` and `TIME_ZONE=Asia/Tehran`.

### Fixed

- The operator login log failed because the organisation member model was not imported.
- The installer and the updater recover after a stopped installation.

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

[Unreleased]: https://github.com/MASolutionExpert/OrganLMS/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/MASolutionExpert/OrganLMS/releases/tag/v1.1.0
[1.0.1]: https://github.com/MASolutionExpert/OrganLMS/releases/tag/v1.0.1
[1.0.0]: https://github.com/MASolutionExpert/OrganLMS/releases/tag/v1.0.0
