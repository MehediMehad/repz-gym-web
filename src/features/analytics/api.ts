import { apiRequest } from '@/lib/api';
import type { AnalyticsOverviewData } from '@/types/phase6';

export const analyticsApi = {
  overview(months = 6) {
    return apiRequest<AnalyticsOverviewData>(`/analytics/overview?months=${months}`);
  },
};
