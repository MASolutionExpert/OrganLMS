# Agent instructions

## Rule: build from the root, never fake

Every feature or fix starts from the root cause and the real logic, backend first.
Nothing in this project is fake or only for show. This is a real, serious product.
If a screen shows data, the data comes from a real API. If a button acts, it acts
on the real backend. Do not hardcode demo values, mock responses or placeholder
behaviour to make something look finished.

## The project

- Backend: Django + Django REST Framework (`accounts`, `organizations`, `rbac`, `curriculum`, `analytics`, `gamification`).
- Frontend: React + TypeScript + Vite in `frontend/`.
- Roles: `superadmin` (platform, organization owner), `org_admin` (organization admin), `teacher` (operator/trainer), `student`.
- The super admin panel lives at `/super-admin`. The organization panel lives at `/org-admin`.
- Organization operators (`org_admin`, `teacher`) may only manage normal (student) users. Creating or editing admins and operators is reserved for the super admin.

## Releases

`main` is the only development and release branch. Do not create a permanent
release branch. Every release tag must point to a commit on `main`.

Each change is shipped as a **pre-release** first. The user tests it. After the
user approves, the same tested commit is shipped as a **stable release**.

- Pre-release: tag `vX.Y.Z-rc.N` (for example `v1.1.0-rc.1`). GitHub shows it with an orange "Pre-release" label. The Docker images are tagged with the version only.
- Stable: tag `vX.Y.Z` (for example `v1.1.0`). GitHub shows it with a green "Latest" label. The Docker images also get `:latest`.
- Use `scripts/release.sh` to create and push tags. The stable command requires `RELEASE_APPROVED=1`.
- The tag push triggers `.github/workflows/release.yml`, which validates that the tag belongs to `main`, builds the backend and web images, the frontend bundle and the GitHub Release.

## Checks

- Backend: `.venv/bin/python manage.py check`
- Frontend: `npm run build` in `frontend/`
