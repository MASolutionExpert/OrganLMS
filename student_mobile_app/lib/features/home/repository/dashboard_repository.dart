// SPDX-FileCopyrightText: 2026 OrganLMS
// SPDX-License-Identifier: Apache-2.0

import 'package:organlms/utils/app_exports.dart';

/// Home's data.
class DashboardRepository {
  const DashboardRepository();

  Future<ApiResponse> getDashboard(int orgId) =>
      DioClient.get(ApiEndPoints.dashboard(orgId));
}
