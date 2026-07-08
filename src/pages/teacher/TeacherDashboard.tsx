import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnalyticsSection } from "@/components/admin/analytics/AnalyticsSection";
import type { StudentOption } from "@/components/admin/analytics/AnalyticsControls";
import { toast } from "sonner";
import {
    Users,
    UserPlus,
    Loader2,
    LogOut,
    Building2,
    GraduationCap,
    Clock,
    Link,
    Copy,
    Check,
    UserMinus,
    KeyRound,
    ShieldAlert,
} from "lucide-react";
import type { TeacherDashboardData, TeacherStudentRow } from "@/types/teacher";

/** Total lessons in the program (all 14 are live — see src/data/lessons.ts). */
const TOTAL_LESSONS = 14;

/**
 * Teacher dashboard: shows the teacher's personal seat quota, the students they
 * have invited, and quota-gated invite/remove actions. All seat math is
 * enforced server-side (teacher_invite_student / teacher_remove_student RPCs);
 * the UI mirrors those limits for a friendly experience.
 * @returns The teacher dashboard page.
 */
export default function TeacherDashboard() {
    const { user, profile, signOut } = useAuth();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [dashboard, setDashboard] = useState<TeacherDashboardData | null>(null);
    const [students, setStudents] = useState<TeacherStudentRow[]>([]);

    // Invite Student dialog
    const [inviteOpen, setInviteOpen] = useState(false);
    const [inviteEmail, setInviteEmail] = useState("");
    const [inviteBundleId, setInviteBundleId] = useState("");
    const [inviting, setInviting] = useState(false);

    // Share-link popover / remove confirmation
    const [openPopoverId, setOpenPopoverId] = useState<string | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [studentToRemove, setStudentToRemove] = useState<TeacherStudentRow | null>(null);
    const [removingStudent, setRemovingStudent] = useState(false);

    // Per-bundle magic invite link: which bundle's link is being minted /
    // was just copied (button spinner + "Copied" feedback).
    const [mintingBundleId, setMintingBundleId] = useState<string | null>(null);
    const [copiedBundleId, setCopiedBundleId] = useState<string | null>(null);

    /**
     * Loads the teacher's quota/bundle payload and their student roster.
     * @returns Promise<void>
     */
    const fetchData = useCallback(async (): Promise<void> => {
        const [dashRes, studentsRes] = await Promise.all([
            supabase.rpc("get_teacher_dashboard"),
            supabase.rpc("get_teacher_students"),
        ]);

        if (dashRes.error) {
            toast.error(`Failed to load your dashboard: ${dashRes.error.message}`);
        } else {
            setDashboard((dashRes.data as TeacherDashboardData | null) ?? null);
        }

        if (studentsRes.error) {
            toast.error(`Failed to load your students: ${studentsRes.error.message}`);
        } else {
            setStudents((studentsRes.data as TeacherStudentRow[]) ?? []);
        }

        setLoading(false);
    }, []);

    useEffect(() => {
        if (!user) return;
        fetchData();
    }, [user, fetchData]);

    /**
     * Invites a student inside the teacher's quota via teacher_invite_student,
     * then surfaces the shareable signup link.
     * @param e - Form submit event.
     * @returns Promise<void>
     */
    const handleInvite = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault();
        if (!inviteBundleId) {
            toast.error("Please select a bundle.");
            return;
        }

        setInviting(true);
        try {
            const { error } = await supabase.rpc("teacher_invite_student", {
                student_email_param: inviteEmail.trim(),
                bundle_id_param: inviteBundleId,
            });

            if (error) {
                toast.error(error.message);
                return;
            }

            const signupLink = `${window.location.origin}/signup?email=${encodeURIComponent(inviteEmail.trim().toLowerCase())}`;
            toast.success(`Seat reserved! Share this signup link: ${signupLink}`);
            setInviteOpen(false);
            setInviteEmail("");
            setInviteBundleId("");
            await fetchData();
        } catch {
            toast.error("An unexpected error occurred. Please try again.");
        } finally {
            setInviting(false);
        }
    };

    /**
     * Mints (or fetches) this teacher's magic invite code for a bundle and
     * copies the full /signup?code=... link. Students joining via it count
     * against this teacher's quota and appear in their My Students table.
     * @param bundleId - The bundle to generate the shareable invite link for.
     * @returns Promise<void>
     */
    const handleCopyInviteLink = async (bundleId: string): Promise<void> => {
        setMintingBundleId(bundleId);
        try {
            const { data: code, error } = await supabase.rpc(
                "get_or_create_teacher_invite_code",
                { bundle_id_param: bundleId }
            );

            if (error || !code) {
                toast.error(error?.message ?? "Failed to generate invite link.");
                return;
            }

            const link = `${window.location.origin}/signup?code=${encodeURIComponent(code as string)}`;
            await navigator.clipboard.writeText(link);

            setCopiedBundleId(bundleId);
            setTimeout(() => setCopiedBundleId((cur) => (cur === bundleId ? null : cur)), 2000);
            toast.success(`Invite link copied! (${code})`);
        } catch {
            toast.error("Could not copy the invite link. Please try again.");
        } finally {
            setMintingBundleId(null);
        }
    };

    /**
     * Removes one of the teacher's students, freeing a seat inside their quota.
     * @param row - The student row to remove.
     * @returns Promise<void>
     */
    const handleRemoveStudent = async (row: TeacherStudentRow): Promise<void> => {
        setRemovingStudent(true);
        try {
            const { error } = await supabase.rpc("teacher_remove_student", {
                license_id_param: row.license_id,
            });

            if (error) {
                toast.error(error.message);
                return;
            }

            toast.success(`Access removed for ${row.student_email}. Seat returned to your quota.`);
            setStudentToRemove(null);
            await fetchData();
        } catch {
            toast.error("An unexpected error occurred. Please try again.");
        } finally {
            setRemovingStudent(false);
        }
    };

    const teacherFirstName = profile?.first_name || null;
    const teacherDisplayName = profile
        ? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() || user?.email
        : user?.email;

    const allocated = dashboard?.teacher.allocated_seats ?? 0;
    const used = dashboard?.teacher.used_seats ?? 0;
    const remaining = Math.max(allocated - used, 0);
    const usedPct = allocated > 0 ? Math.round((used / allocated) * 100) : 0;
    const quotaFull = remaining <= 0;

    // Bundles the teacher can still invite into (org has seats left for them).
    const invitableBundles = (dashboard?.bundles ?? []).filter((b) => b.has_seats);

    /** Formats a student's display name, falling back to their email. */
    const studentName = (s: TeacherStudentRow): string =>
        `${s.first_name ?? ""} ${s.last_name ?? ""}`.trim() || s.student_email;

    // Roster for the analytics student filter: signed-up students (have a
    // user_id), de-duplicated, labeled by email — mirrors the admin dashboard.
    const analyticsRoster: StudentOption[] = (() => {
        const seen = new Set<string>();
        const out: StudentOption[] = [];
        for (const s of students) {
            if (s.user_id && !seen.has(s.user_id)) {
                seen.add(s.user_id);
                out.push({ userId: s.user_id, label: s.student_email });
            }
        }
        return out.sort((a, b) => a.label.localeCompare(b.label));
    })();

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <Loader2 className="animate-spin h-8 w-8 text-primary" />
            </div>
        );
    }

    // Access revoked / no teacher record — professional dead-end state.
    if (!dashboard) {
        return (
            <div className="flex h-screen items-center justify-center bg-background p-6">
                <Card className="max-w-md w-full border-none shadow-card bg-card">
                    <CardContent className="p-8 text-center space-y-4">
                        <div className="mx-auto w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center">
                            <ShieldAlert className="h-7 w-7 text-destructive" />
                        </div>
                        <div>
                            <h2 className="text-xl font-display font-bold text-foreground">Teacher access unavailable</h2>
                            <p className="text-sm text-muted-foreground mt-2">
                                Your teacher access has been removed or is not set up yet. Please contact
                                your organization administrator.
                            </p>
                        </div>
                        <Button variant="outline" onClick={signOut} className="gap-2">
                            <LogOut className="h-4 w-4" /> Sign out
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background p-6 lg:p-10 space-y-8 animate-fade-in">

            {/* ── Hero Header ─────────────────────────────────────────────── */}
            <div
                className="rounded-2xl overflow-hidden shadow-soft"
                style={{ background: "linear-gradient(135deg, hsl(160 84% 39%), hsl(180 70% 45%))" }}
            >
                <div className="px-6 py-8 lg:px-10 lg:py-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <Building2 className="h-4 w-4 text-primary-foreground/70" />
                            <span className="text-primary-foreground/70 text-xs font-semibold uppercase tracking-widest">
                                {dashboard.org_name || "Organization"}
                            </span>
                        </div>
                        <h1 className="text-3xl lg:text-4xl font-display font-bold text-primary-foreground">
                            Welcome back{teacherFirstName ? `, ${teacherFirstName}` : ""}!
                        </h1>
                        <p className="text-primary-foreground/75 mt-1 text-sm">
                            Here's how your students are progressing.
                        </p>
                        <span className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/15 text-primary-foreground border border-white/20">
                            <GraduationCap className="h-3.5 w-3.5" />
                            {used} / {allocated} licenses used
                        </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 text-sm text-primary-foreground">
                            <div className="w-8 h-8 rounded-full bg-white/25 flex items-center justify-center font-bold text-sm">
                                {(profile?.first_name?.[0] ?? user?.email?.[0] ?? "T").toUpperCase()}
                            </div>
                            <div className="leading-tight">
                                <p className="font-semibold truncate max-w-[120px]">{teacherDisplayName}</p>
                                <p className="text-[10px] text-primary-foreground/60 uppercase tracking-wider">Teacher</p>
                            </div>
                        </div>

                        <Button
                            className="bg-white/20 hover:bg-white/30 text-primary-foreground border border-white/30 backdrop-blur-sm shadow-none font-semibold"
                            onClick={() => navigate("/profile")}
                        >
                            <KeyRound className="mr-2 h-4 w-4" /> My Profile
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={signOut}
                            title="Sign out"
                            className="text-primary-foreground hover:bg-white/20 border border-white/20"
                        >
                            <LogOut className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* ── Tabbed body: Overview vs Reports & Analytics ─────────────── */}
            <Tabs defaultValue="overview" className="space-y-8">
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="analytics">Reports &amp; Analytics</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-8 mt-0">

            {/* ── Quota Stats ─────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-card bg-card">
                    <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                                <Users className="h-6 w-6 text-primary" />
                            </div>
                            <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground text-right leading-tight">
                                My Allocated<br />Seats
                            </span>
                        </div>
                        <div className="text-5xl font-display font-bold text-foreground">{allocated}</div>
                        <p className="text-muted-foreground text-sm mt-1">Assigned by your organization</p>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-card bg-card">
                    <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center">
                                <GraduationCap className="h-6 w-6 text-green-500" />
                            </div>
                            <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground text-right leading-tight">
                                My Used<br />Seats
                            </span>
                        </div>
                        <div className="text-5xl font-display font-bold text-foreground">{used}</div>
                        <div className="mt-4">
                            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                                <span>{used} / {allocated} licenses used</span>
                                <span className="font-semibold text-foreground">{usedPct}%</span>
                            </div>
                            <div className="h-2 bg-muted rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ${quotaFull ? "bg-orange-500" : "bg-green-500"}`}
                                    style={{ width: `${Math.min(usedPct, 100)}%` }}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-card bg-card">
                    <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
                                <UserPlus className="h-6 w-6 text-secondary" />
                            </div>
                            <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground text-right leading-tight">
                                Seats<br />Remaining
                            </span>
                        </div>
                        <div className="text-5xl font-display font-bold text-foreground">{remaining}</div>
                        <p className="text-muted-foreground text-sm mt-1">
                            {quotaFull ? "Quota reached — ask your admin for more seats" : "Ready to invite"}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* ── Invite by Magic Link ───────────────────────────────────── */}
            <Card className="border-none shadow-card bg-card">
                <CardHeader className="pb-2">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <Link className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <CardTitle className="text-lg font-display font-bold">Invite by Magic Link</CardTitle>
                            <p className="text-muted-foreground text-sm">
                                Share your personal link — students self-enroll into your seats, no manual emails needed
                            </p>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-3">
                    {(dashboard.bundles ?? []).length === 0 ? (
                        <p className="text-sm text-muted-foreground py-4 text-center">
                            No course bundles are available for your organization yet.
                        </p>
                    ) : (
                        <>
                            {dashboard.bundles.map((b) => {
                                const disabled = quotaFull || !b.has_seats;
                                return (
                                    <div
                                        key={b.bundle_id}
                                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/60"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-semibold text-foreground truncate">{b.bundle_name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {quotaFull
                                                    ? "Your seat quota is full"
                                                    : b.has_seats
                                                    ? `${remaining} of your seat${remaining !== 1 ? "s" : ""} remaining`
                                                    : "Currently unavailable"}
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="shrink-0"
                                            onClick={() => handleCopyInviteLink(b.bundle_id)}
                                            disabled={mintingBundleId === b.bundle_id || disabled}
                                            title={
                                                quotaFull
                                                    ? "Your seat quota is full — ask your admin for more seats"
                                                    : !b.has_seats
                                                    ? "This bundle is currently unavailable"
                                                    : "Copy your invite link for this bundle"
                                            }
                                        >
                                            {mintingBundleId === b.bundle_id ? (
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            ) : copiedBundleId === b.bundle_id ? (
                                                <Check className="mr-2 h-4 w-4 text-primary" />
                                            ) : (
                                                <Copy className="mr-2 h-4 w-4" />
                                            )}
                                            {disabled ? "Unavailable" : copiedBundleId === b.bundle_id ? "Copied!" : "Copy Invite Link"}
                                        </Button>
                                    </div>
                                );
                            })}
                            <p className="text-xs text-muted-foreground pt-1">
                                Anyone with your link can self-enroll until your remaining seats run out — each signup
                                automatically appears in My Students below.
                            </p>
                        </>
                    )}
                </CardContent>
            </Card>

            {/* ── My Students ─────────────────────────────────────────────── */}
            <Card className="border-none shadow-card bg-card">
                <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
                    <div>
                        <CardTitle className="text-xl font-display font-bold">My Students</CardTitle>
                        <p className="text-muted-foreground text-sm mt-0.5">
                            {students.length} student{students.length !== 1 ? "s" : ""} invited by you
                        </p>
                    </div>
                    <Button
                        onClick={() => setInviteOpen(true)}
                        disabled={quotaFull}
                        title={quotaFull ? "Your seat quota is full — ask your admin for more seats" : "Invite a student"}
                    >
                        <UserPlus className="mr-2 h-4 w-4" />
                        {quotaFull ? "Quota Full" : "Invite Student"}
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-muted/40 text-muted-foreground text-xs uppercase tracking-widest">
                                    <th className="py-3 pl-6 pr-4 font-semibold">Student</th>
                                    <th className="py-3 px-4 font-semibold">Bundle</th>
                                    <th className="py-3 px-4 font-semibold">Progress</th>
                                    <th className="py-3 px-4 font-semibold">Avg Score</th>
                                    <th className="py-3 px-4 font-semibold">Last Active</th>
                                    <th className="py-3 px-4 font-semibold text-right">Status</th>
                                    <th className="py-3 pl-4 pr-6 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.map((s, idx) => {
                                    const progressPct = Math.round((s.lessons_completed / TOTAL_LESSONS) * 100);
                                    return (
                                        <tr
                                            key={s.license_id}
                                            className={`text-sm transition-colors hover:bg-primary/5 ${idx % 2 === 0 ? "bg-card" : "bg-muted/20"}`}
                                        >
                                            <td className="py-3.5 pl-6 pr-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                                                        {studentName(s)[0].toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-foreground truncate max-w-[180px]">{studentName(s)}</p>
                                                        <p className="text-xs text-muted-foreground truncate max-w-[180px]">{s.student_email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                {s.bundle_name ? (
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase bg-primary/10 text-primary tracking-wide">
                                                        {s.bundle_name}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground/40">—</span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 min-w-[140px]">
                                                {s.is_active ? (
                                                    <div className="space-y-1">
                                                        <div className="flex justify-between text-xs text-muted-foreground">
                                                            <span>{s.lessons_completed} / {TOTAL_LESSONS} lessons</span>
                                                            <span className="font-semibold text-foreground">{progressPct}%</span>
                                                        </div>
                                                        <Progress value={progressPct} className="h-1.5" />
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground/40">Not signed up yet</span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className="font-semibold text-foreground">
                                                    {s.average_score != null && Number(s.average_score) > 0
                                                        ? `${Math.round(Number(s.average_score))}%`
                                                        : "—"}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-muted-foreground">
                                                {s.last_activity ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <Clock className="h-3.5 w-3.5 shrink-0" />
                                                        <span>{new Date(s.last_activity).toLocaleDateString()}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground/40">No activity</span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${
                                                        s.is_active
                                                            ? "bg-green-500/10 text-green-600"
                                                            : "bg-secondary/10 text-secondary"
                                                    }`}
                                                >
                                                    <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${s.is_active ? "bg-green-500" : "bg-secondary"}`} />
                                                    {s.is_active ? "Active" : "Pending"}
                                                </span>
                                            </td>
                                            <td className="py-3.5 pl-4 pr-6 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    {!s.is_active && (
                                                        <Popover
                                                            open={openPopoverId === s.license_id}
                                                            onOpenChange={(open) => setOpenPopoverId(open ? s.license_id : null)}
                                                        >
                                                            <PopoverTrigger asChild>
                                                                <Button variant="ghost" size="sm" className="h-7 px-2.5 text-xs gap-1.5 text-primary hover:text-primary hover:bg-primary/10">
                                                                    <Link className="h-3 w-3" />
                                                                    Share Link
                                                                </Button>
                                                            </PopoverTrigger>
                                                            <PopoverContent className="w-80 p-3" align="end">
                                                                <p className="text-xs font-medium mb-2 text-foreground">
                                                                    Signup link for <span className="text-primary">{s.student_email}</span>
                                                                </p>
                                                                <div className="flex gap-2">
                                                                    <Input
                                                                        readOnly
                                                                        value={`${window.location.origin}/signup?email=${encodeURIComponent(s.student_email)}`}
                                                                        className="h-8 text-xs"
                                                                    />
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className={`h-8 shrink-0 transition-colors ${copiedId === s.license_id ? "text-green-600 border-green-500 bg-green-500/5" : ""}`}
                                                                        onClick={() => {
                                                                            navigator.clipboard.writeText(
                                                                                `${window.location.origin}/signup?email=${encodeURIComponent(s.student_email)}`
                                                                            );
                                                                            setCopiedId(s.license_id);
                                                                            setTimeout(() => setCopiedId(null), 2000);
                                                                        }}
                                                                    >
                                                                        {copiedId === s.license_id ? (
                                                                            <><Check className="h-3 w-3 mr-1" />Copied</>
                                                                        ) : (
                                                                            <><Copy className="h-3 w-3 mr-1" />Copy</>
                                                                        )}
                                                                    </Button>
                                                                </div>
                                                            </PopoverContent>
                                                        </Popover>
                                                    )}
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-7 px-2.5 text-xs gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
                                                        onClick={() => setStudentToRemove(s)}
                                                    >
                                                        <UserMinus className="h-3 w-3" />
                                                        Remove
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {students.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="py-16 text-center">
                                            <div className="flex flex-col items-center gap-2">
                                                <Users className="h-8 w-8 text-muted-foreground/30" />
                                                <p className="text-muted-foreground text-sm">
                                                    No students yet. Invite your first student to get started.
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>

                </TabsContent>

                <TabsContent value="analytics" className="mt-0">
                    <AnalyticsSection
                        orgId={dashboard.teacher.org_id}
                        orgName={dashboard.org_name ?? ""}
                        roster={analyticsRoster}
                        scope="teacher"
                    />
                </TabsContent>
            </Tabs>

            {/* ── Invite Student dialog ───────────────────────────────────── */}
            <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Invite Student</DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleInvite} className="space-y-4 py-2">
                        <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                            You have <span className="font-semibold text-foreground">{remaining}</span> seat{remaining !== 1 ? "s" : ""} remaining
                            in your quota of <span className="font-semibold text-foreground">{allocated}</span>.
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="invite-email">Student Email</Label>
                            <Input
                                id="invite-email"
                                type="email"
                                required
                                value={inviteEmail}
                                onChange={(e) => setInviteEmail(e.target.value)}
                                placeholder="student@example.com"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label>Course Bundle</Label>
                            <Select value={inviteBundleId} onValueChange={setInviteBundleId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a bundle…" />
                                </SelectTrigger>
                                <SelectContent>
                                    {(dashboard?.bundles ?? []).map((b) => (
                                        <SelectItem key={b.bundle_id} value={b.bundle_id} disabled={!b.has_seats}>
                                            {b.bundle_name}{!b.has_seats ? " — currently unavailable" : ""}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {invitableBundles.length === 0 && (
                                <p className="text-xs text-destructive">
                                    No bundle has organization seats available right now.
                                </p>
                            )}
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setInviteOpen(false)} disabled={inviting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={inviting || quotaFull || invitableBundles.length === 0}>
                                {inviting ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <UserPlus className="mr-2 h-4 w-4" />}
                                Reserve Seat
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ── Remove Student confirmation ─────────────────────────────── */}
            <AlertDialog open={!!studentToRemove} onOpenChange={(open) => !open && setStudentToRemove(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove this student?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This removes access for{" "}
                            <span className="font-semibold text-foreground">{studentToRemove?.student_email}</span>{" "}
                            and returns the seat to your quota. You can re-invite them at any time.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={removingStudent}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            disabled={removingStudent}
                            onClick={(e) => {
                                e.preventDefault();
                                if (studentToRemove) handleRemoveStudent(studentToRemove);
                            }}
                        >
                            {removingStudent ? <Loader2 className="h-4 w-4 animate-spin" /> : "Remove access"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
