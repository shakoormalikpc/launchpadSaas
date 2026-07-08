/** One row of the admin's Manage Teachers table (from get_org_teacher_summary). */
export interface TeacherSummaryRow {
    teacher_id: string;
    first_name: string | null;
    last_name: string | null;
    teacher_email: string;
    allocated_seats: number;
    used_seats: number;
    created_at: string;
}

/** Per-bundle option shown in the teacher's Invite Student dialog. Org seat
 * counts are intentionally not exposed to teachers — only whether the bundle
 * can still be invited into. */
export interface TeacherBundleOption {
    bundle_id: string;
    bundle_name: string;
    has_seats: boolean;
}

/** Payload returned by the get_teacher_dashboard RPC (null when access revoked). */
export interface TeacherDashboardData {
    teacher: {
        id: string;
        org_id: string;
        teacher_email: string;
        allocated_seats: number;
        used_seats: number;
    };
    org_name: string | null;
    bundles: TeacherBundleOption[];
}

/** One row of the teacher's My Students table (from get_teacher_students). */
export interface TeacherStudentRow {
    license_id: string;
    user_id: string | null;
    student_email: string;
    first_name: string | null;
    last_name: string | null;
    is_active: boolean;
    bundle_name: string | null;
    lessons_completed: number;
    average_score: number | null;
    last_activity: string | null;
}
