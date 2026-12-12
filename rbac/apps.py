# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0

from django.apps import AppConfig


class RbacConfig(AppConfig):
    name = "rbac"

    def ready(self):
        import rbac.signals
