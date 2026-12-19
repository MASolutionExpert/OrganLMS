# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0

# Backend API image only. The frontend (frontend/) is a separate Vite SPA
# deployed independently — see frontend/README.md.
FROM python:3.15-slim

LABEL org.opencontainers.image.licenses="Apache-2.0"

# psycopg2-binary ships a manylinux wheel that includes its PostgreSQL
# client library. The runtime image therefore needs no compiler and no apt
# repository. This also makes local fallback builds work when Debian mirrors
# are blocked on the server.
RUN groupadd --system app \
    && useradd --system --create-home --gid app app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Copy and install Python dependencies first (layer caching)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy only the project files needed at runtime.
COPY LICENSE NOTICE ./
COPY deploy/entrypoint.sh /usr/local/bin/organlms-entrypoint
RUN chmod +x /usr/local/bin/organlms-entrypoint
COPY manage.py ./
COPY lms_core ./lms_core
COPY accounts ./accounts
COPY analytics ./analytics
COPY curriculum ./curriculum
COPY gamification ./gamification
COPY organizations ./organizations
COPY rbac ./rbac
COPY settings ./settings

# Collect static files directory, plus the uploads directory. Creating media/
# here (owned by app) makes a fresh media_data volume inherit that ownership,
# otherwise Docker creates it root-owned and every upload fails.
RUN mkdir -p /app/staticfiles /app/media && chown -R app:app /app/staticfiles /app/media

USER app

EXPOSE 8000

ENTRYPOINT ["organlms-entrypoint"]
CMD ["gunicorn", "lms_core.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3", "--access-logfile", "-"]
