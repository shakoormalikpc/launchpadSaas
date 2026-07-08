import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { AnalyticsFilters, OrgAnalytics } from "@/types/analytics";

/** Empty payload used as a stable fallback before data loads. */
const EMPTY_ANALYTICS: OrgAnalytics = {
  totals: {
    students: 0,
    activeStudents: 0,
    attempts: 0,
    lessonsCompleted: 0,
    avgPrePct: null,
    avgPostPct: null,
    avgGrowthPct: null,
    avgAttemptsPerLesson: null,
  },
  perLesson: [],
  leaderboard: [],
  students: [],
  trend: [],
};

/** Whose students the analytics cover: the whole org (admin) or only the
 * calling teacher's students. */
export type AnalyticsScope = "org" | "teacher";

/**
 * Fetches filterable analytics via `get_org_analytics` (admin, org-wide) or
 * `get_teacher_analytics` (teacher, own students only — self-authorizing, no
 * org id needed). Results are cached per (scope + orgId + filters) by TanStack
 * Query and refetched whenever a filter changes.
 * @param orgId - The organization's UUID (admin scope), or null until loaded.
 * @param filters - Active date-range / lesson / student filters.
 * @param scope - "org" (default) or "teacher".
 * @returns The analytics payload plus query status helpers.
 */
export const useOrgAnalytics = (
  orgId: string | null,
  filters: AnalyticsFilters,
  scope: AnalyticsScope = "org"
) => {
  const query = useQuery({
    queryKey: ["org-analytics", scope, orgId, filters],
    enabled: scope === "teacher" || !!orgId,
    queryFn: async (): Promise<OrgAnalytics> => {
      const commonParams = {
        date_from: filters.dateFrom,
        date_to: filters.dateTo,
        lesson_id_param: filters.lessonId,
        student_id_param: filters.studentId,
      };

      const { data, error } =
        scope === "teacher"
          ? await supabase.rpc("get_teacher_analytics", commonParams)
          : await supabase.rpc("get_org_analytics", { org_id_param: orgId, ...commonParams });

      if (error) throw error;
      return (data as OrgAnalytics) ?? EMPTY_ANALYTICS;
    },
  });

  return {
    analytics: query.data ?? EMPTY_ANALYTICS,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
};
