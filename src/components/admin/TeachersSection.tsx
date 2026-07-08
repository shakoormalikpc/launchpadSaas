import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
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
import { toast } from "sonner";
import {
    Users,
    UserPlus,
    Loader2,
    Layers,
    PieChart,
    SlidersHorizontal,
    UserMinus,
    GraduationCap,
} from "lucide-react";
import type { TeacherSummaryRow } from "@/types/teacher";

interface TeachersSectionProps {
    /** The organization's UUID (null while the parent is still loading). */
    orgId: string | null;
    /** Total purchased seats on the organization. */
    totalSeats: number;
    /** Org-wide used seats (all assigned licenses, admin- or teacher-invited). */
    usedSeats: number;
    /** Called after any mutation so the parent can refresh org-level stats. */
    onChanged: () => void;
}

/**
 * Admin-only "Manage Teachers" section: allocation stat cards, the teacher
 * roster table, and the Add / Adjust Seats / Remove actions. All seat math is
 * validated server-side by SECURITY DEFINER RPCs; this component only surfaces
 * friendly errors.
 * @param props - Org identifiers and seat totals from AdminDashboard.
 * @returns The Teachers management panel.
 */
export function TeachersSection({ orgId, totalSeats, usedSeats, onChanged }: TeachersSectionProps) {
    const [loading, setLoading] = useState(true);
    const [teachers, setTeachers] = useState<TeacherSummaryRow[]>([]);

    // Add Teacher dialog
    const [addOpen, setAddOpen] = useState(false);
    const [addForm, setAddForm] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        seats: 0,
    });
    const [adding, setAdding] = useState(false);

    // Adjust Seats dialog
    const [adjustTarget, setAdjustTarget] = useState<TeacherSummaryRow | null>(null);
    const [adjustSeats, setAdjustSeats] = useState(0);
    const [adjusting, setAdjusting] = useState(false);

    // Remove Teacher confirmation
    const [removeTarget, setRemoveTarget] = useState<TeacherSummaryRow | null>(null);
    const [removing, setRemoving] = useState(false);

    /**
     * Loads the teacher roster for the org via the get_org_teacher_summary RPC.
     * @returns Promise<void>
     */
    const fetchTeachers = useCallback(async (): Promise<void> => {
        if (!orgId) return;
        const { data, error } = await supabase.rpc("get_org_teacher_summary", {
            org_id_param: orgId,
        });

        if (error) {
            toast.error(`Failed to load teachers: ${error.message}`);
        } else {
            setTeachers((data as TeacherSummaryRow[]) ?? []);
        }
        setLoading(false);
    }, [orgId]);

    useEffect(() => {
        fetchTeachers();
    }, [fetchTeachers]);

    const totalAllocated = teachers.reduce((sum, t) => sum + t.allocated_seats, 0);
    const teacherUsed = teachers.reduce((sum, t) => sum + t.used_seats, 0);
    // Seats the admin assigned directly to students (outside any teacher quota).
    const adminDirectUsed = Math.max(usedSeats - teacherUsed, 0);
    const unallocated = Math.max(totalSeats - totalAllocated - adminDirectUsed, 0);

    /**
     * Submits the Add Teacher form to the create-teacher Edge Function, which
     * provisions the auth account, profile, and seat-validated teacher record.
     * @param e - Form submit event.
     * @returns Promise<void>
     */
    const handleAddTeacher = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault();
        if (!orgId) return;

        if (addForm.seats > unallocated) {
            toast.error(`Only ${unallocated} unallocated seat${unallocated !== 1 ? "s" : ""} remaining.`);
            return;
        }

        setAdding(true);
        try {
            const { data: sessionData } = await supabase.auth.getSession();
            const accessToken = sessionData.session?.access_token;

            const res = await fetch(
                `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-teacher`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${accessToken}`,
                        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
                    },
                    body: JSON.stringify({
                        first_name: addForm.firstName,
                        last_name: addForm.lastName,
                        teacher_email: addForm.email,
                        password: addForm.password,
                        allocated_seats: addForm.seats,
                    }),
                }
            );

            const json = await res.json().catch(() => ({}));

            if (!res.ok) {
                toast.error(json.error ?? "Failed to create teacher.");
                return;
            }

            toast.success(`Teacher account created for ${addForm.email}. Share their login credentials securely.`);
            setAddOpen(false);
            setAddForm({ firstName: "", lastName: "", email: "", password: "", seats: 0 });
            await fetchTeachers();
            onChanged();
        } catch {
            toast.error("An unexpected error occurred. Please try again.");
        } finally {
            setAdding(false);
        }
    };

    /**
     * Saves a new seat allocation for the selected teacher via adjust_teacher_seats.
     * @returns Promise<void>
     */
    const handleAdjustSeats = async (): Promise<void> => {
        if (!adjustTarget) return;
        setAdjusting(true);
        try {
            const { error } = await supabase.rpc("adjust_teacher_seats", {
                teacher_id_param: adjustTarget.teacher_id,
                new_allocation_param: adjustSeats,
            });

            if (error) {
                toast.error(error.message);
                return;
            }

            toast.success("Seat allocation updated.");
            setAdjustTarget(null);
            await fetchTeachers();
            onChanged();
        } catch {
            toast.error("An unexpected error occurred. Please try again.");
        } finally {
            setAdjusting(false);
        }
    };

    /**
     * Removes the selected teacher via the remove_teacher RPC. Their students
     * keep access (licenses are detached, not deleted); the quota returns to the pool.
     * @returns Promise<void>
     */
    const handleRemoveTeacher = async (): Promise<void> => {
        if (!removeTarget) return;
        setRemoving(true);
        try {
            const { error } = await supabase.rpc("remove_teacher", {
                teacher_id_param: removeTarget.teacher_id,
            });

            if (error) {
                toast.error(error.message);
                return;
            }

            toast.success(`${removeTarget.teacher_email} removed. Their allocated seats are back in your pool.`);
            setRemoveTarget(null);
            await fetchTeachers();
            onChanged();
        } catch {
            toast.error("An unexpected error occurred. Please try again.");
        } finally {
            setRemoving(false);
        }
    };

    /** Formats a teacher's display name, falling back to their email. */
    const teacherName = (t: TeacherSummaryRow): string =>
        `${t.first_name ?? ""} ${t.last_name ?? ""}`.trim() || t.teacher_email;

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="animate-spin h-6 w-6 text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* ── Allocation stat cards ─────────────────────────────────── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="border-none shadow-card bg-card">
                    <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                                <Layers className="h-6 w-6 text-primary" />
                            </div>
                            <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground text-right leading-tight">
                                Total<br />Seats
                            </span>
                        </div>
                        <div className="text-5xl font-display font-bold text-foreground">{totalSeats}</div>
                        <p className="text-muted-foreground text-sm mt-1">Purchased by your organization</p>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-card bg-card">
                    <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center">
                                <Users className="h-6 w-6 text-green-500" />
                            </div>
                            <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground text-right leading-tight">
                                Allocated<br />to Teachers
                            </span>
                        </div>
                        <div className="text-5xl font-display font-bold text-foreground">{totalAllocated}</div>
                        <p className="text-muted-foreground text-sm mt-1">
                            Across {teachers.length} teacher{teachers.length !== 1 ? "s" : ""} · {teacherUsed} in use
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-card bg-card">
                    <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                            <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
                                <PieChart className="h-6 w-6 text-secondary" />
                            </div>
                            <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground text-right leading-tight">
                                Unallocated<br />Seats
                            </span>
                        </div>
                        <div className="text-5xl font-display font-bold text-foreground">{unallocated}</div>
                        <p className="text-muted-foreground text-sm mt-1">
                            {adminDirectUsed > 0
                                ? `${adminDirectUsed} assigned directly by you`
                                : "Free to allocate or assign"}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* ── Teacher roster ─────────────────────────────────────────── */}
            <Card className="border-none shadow-card bg-card">
                <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <GraduationCap className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <CardTitle className="text-xl font-display font-bold">Manage Teachers</CardTitle>
                            <p className="text-muted-foreground text-sm mt-0.5">
                                {teachers.length} teacher{teachers.length !== 1 ? "s" : ""} registered under your organization
                            </p>
                        </div>
                    </div>
                    <Button onClick={() => setAddOpen(true)}>
                        <UserPlus className="mr-2 h-4 w-4" /> Add Teacher
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-muted/40 text-muted-foreground text-xs uppercase tracking-widest">
                                    <th className="py-3 pl-6 pr-4 font-semibold">Teacher</th>
                                    <th className="py-3 px-4 font-semibold">Email</th>
                                    <th className="py-3 px-4 font-semibold">Allocated Seats</th>
                                    <th className="py-3 px-4 font-semibold">Used Seats</th>
                                    <th className="py-3 pl-4 pr-6 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {teachers.map((t, idx) => {
                                    const usagePct = t.allocated_seats > 0
                                        ? Math.round((t.used_seats / t.allocated_seats) * 100)
                                        : 0;
                                    return (
                                        <tr
                                            key={t.teacher_id}
                                            className={`text-sm transition-colors hover:bg-primary/5 ${idx % 2 === 0 ? "bg-card" : "bg-muted/20"}`}
                                        >
                                            <td className="py-3.5 pl-6 pr-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                                                        {teacherName(t)[0].toUpperCase()}
                                                    </div>
                                                    <span className="font-medium text-foreground truncate max-w-[180px]">
                                                        {teacherName(t)}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 text-muted-foreground truncate max-w-[220px]">
                                                {t.teacher_email}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className="font-semibold text-foreground">{t.allocated_seats}</span>
                                            </td>
                                            <td className="py-3.5 px-4 min-w-[140px]">
                                                <div className="space-y-1">
                                                    <div className="flex justify-between text-xs text-muted-foreground">
                                                        <span>{t.used_seats} / {t.allocated_seats}</span>
                                                        <span className="font-semibold text-foreground">{usagePct}%</span>
                                                    </div>
                                                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full rounded-full transition-all duration-500 ${usagePct >= 100 ? "bg-orange-500" : "bg-green-500"}`}
                                                            style={{ width: `${Math.min(usagePct, 100)}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 pl-4 pr-6 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-7 px-2.5 text-xs gap-1.5 text-primary hover:text-primary hover:bg-primary/10"
                                                        onClick={() => {
                                                            setAdjustTarget(t);
                                                            setAdjustSeats(t.allocated_seats);
                                                        }}
                                                    >
                                                        <SlidersHorizontal className="h-3 w-3" /> Adjust Seats
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-7 px-2.5 text-xs gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
                                                        onClick={() => setRemoveTarget(t)}
                                                    >
                                                        <UserMinus className="h-3 w-3" /> Remove
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {teachers.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="py-16 text-center">
                                            <div className="flex flex-col items-center gap-2">
                                                <Users className="h-8 w-8 text-muted-foreground/30" />
                                                <p className="text-muted-foreground text-sm">
                                                    No teachers yet. Add one to delegate seat management.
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

            {/* ── Add Teacher dialog ─────────────────────────────────────── */}
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add Teacher</DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleAddTeacher} className="space-y-4 py-2">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="teacher-first-name">First Name</Label>
                                <Input
                                    id="teacher-first-name"
                                    required
                                    value={addForm.firstName}
                                    onChange={(e) => setAddForm({ ...addForm, firstName: e.target.value })}
                                    placeholder="Jane"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="teacher-last-name">Last Name</Label>
                                <Input
                                    id="teacher-last-name"
                                    required
                                    value={addForm.lastName}
                                    onChange={(e) => setAddForm({ ...addForm, lastName: e.target.value })}
                                    placeholder="Smith"
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="teacher-email">Email</Label>
                            <Input
                                id="teacher-email"
                                type="email"
                                required
                                value={addForm.email}
                                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                                placeholder="teacher@school.org"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="teacher-password">Temporary Password</Label>
                            <PasswordInput
                                id="teacher-password"
                                required
                                minLength={6}
                                value={addForm.password}
                                onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                            />
                            <p className="text-xs text-muted-foreground">
                                Share these credentials with the teacher securely. They can change the password after signing in.
                            </p>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="teacher-seats">Allocated Seats</Label>
                            <Input
                                id="teacher-seats"
                                type="number"
                                min={0}
                                max={unallocated}
                                required
                                value={addForm.seats}
                                onChange={(e) =>
                                    setAddForm({ ...addForm, seats: Math.max(0, parseInt(e.target.value, 10) || 0) })
                                }
                            />
                            <p className="text-xs text-muted-foreground">
                                {unallocated} unallocated seat{unallocated !== 1 ? "s" : ""} available in your pool.
                            </p>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setAddOpen(false)} disabled={adding}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={adding}>
                                {adding ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <UserPlus className="mr-2 h-4 w-4" />}
                                Create Teacher
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ── Adjust Seats dialog ────────────────────────────────────── */}
            <Dialog open={!!adjustTarget} onOpenChange={(open) => !open && setAdjustTarget(null)}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Adjust Seat Allocation</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <p className="text-sm text-muted-foreground">
                            <span className="font-semibold text-foreground">{adjustTarget ? teacherName(adjustTarget) : ""}</span>{" "}
                            currently uses{" "}
                            <span className="font-semibold text-foreground">{adjustTarget?.used_seats}</span> of{" "}
                            <span className="font-semibold text-foreground">{adjustTarget?.allocated_seats}</span> allocated seats.
                        </p>
                        <div className="space-y-1.5">
                            <Label htmlFor="adjust-seats">New Allocation</Label>
                            <Input
                                id="adjust-seats"
                                type="number"
                                min={adjustTarget?.used_seats ?? 0}
                                value={adjustSeats}
                                onChange={(e) => setAdjustSeats(Math.max(0, parseInt(e.target.value, 10) || 0))}
                            />
                            <p className="text-xs text-muted-foreground">
                                Cannot go below their {adjustTarget?.used_seats ?? 0} used seat{(adjustTarget?.used_seats ?? 0) !== 1 ? "s" : ""}.
                                Increases draw from your {unallocated} unallocated seat{unallocated !== 1 ? "s" : ""}.
                            </p>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setAdjustTarget(null)} disabled={adjusting}>
                            Cancel
                        </Button>
                        <Button onClick={handleAdjustSeats} disabled={adjusting}>
                            {adjusting ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : null}
                            Save Allocation
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Remove Teacher confirmation ────────────────────────────── */}
            <AlertDialog open={!!removeTarget} onOpenChange={(open) => !open && setRemoveTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove this teacher?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This removes{" "}
                            <span className="font-semibold text-foreground">{removeTarget?.teacher_email}</span>{" "}
                            as a teacher and returns their{" "}
                            <span className="font-semibold text-foreground">{removeTarget?.allocated_seats}</span> allocated
                            seat{removeTarget?.allocated_seats !== 1 ? "s" : ""} to your pool. Students they invited keep
                            their access and move under your direct management.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            disabled={removing}
                            onClick={(e) => {
                                e.preventDefault();
                                handleRemoveTeacher();
                            }}
                        >
                            {removing ? <Loader2 className="h-4 w-4 animate-spin" /> : "Remove teacher"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
