#!/bin/sh
# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0
set -eu

python manage.py migrate --noinput
python manage.py collectstatic --noinput

exec "$@"
