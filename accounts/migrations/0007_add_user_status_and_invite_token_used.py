# SPDX-FileCopyrightText: 2026 OrganLMS
# SPDX-License-Identifier: Apache-2.0

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0006_add_invite_token_and_reinvite_fields"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="status",
            field=models.CharField(
                choices=[
                    ("pending", "Pending"),
                    ("reinvited", "Reinvited"),
                    ("active", "Active"),
                    ("inactive", "Inactive"),
                    ("expired", "Expired"),
                    ("deleted", "Deleted"),
                ],
                default="active",
                max_length=20,
                help_text="Current lifecycle status for the user account.",
            ),
        ),
        migrations.AddField(
            model_name="invitetoken",
            name="is_used",
            field=models.BooleanField(default=False),
        ),
    ]
