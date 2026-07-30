import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, ShieldCheck, AlertTriangle } from "lucide-react";
import launchpadLogo from "@/assets/launchpad-logo.png";
import { Seo } from "@/components/seo/Seo";

/** Minimum length we enforce client-side (Supabase's own minimum may be lower). */
const MIN_PASSWORD_LENGTH = 8;

type RecoveryStatus = "verifying" | "ready" | "invalid";

/**
 * New-password screen reached from the recovery email link. Supabase's client
 * (with `detectSessionInUrl`) exchanges the recovery token in the URL and emits
 * a `PASSWORD_RECOVERY` event, which establishes a temporary session that lets
 * us call `updateUser`. We confirm that session exists before showing the form.
 * @returns The rendered update-password view.
 */
export default function UpdatePassword() {
    const navigate = useNavigate();
    const [status, setStatus] = useState<RecoveryStatus>("verifying");
    const [loading, setLoading] = useState(false);
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");

    useEffect(() => {
        // The recovery token is exchanged by the Supabase client on load. The
        // event can fire before OR after this component mounts, so we both
        // subscribe AND check the current session as a fallback.
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
                setStatus("ready");
            }
        });

        supabase.auth.getSession().then(({ data }) => {
            if (data.session) {
                setStatus("ready");
            } else if (window.location.hash.includes("error")) {
                // Supabase appends #error=...&error_description=... for
                // expired/invalid links.
                setStatus("invalid");
            }
        });

        // If neither a session nor an explicit error shows up, the link was
        // opened without valid recovery params.
        const timer = setTimeout(() => {
            setStatus((prev) => (prev === "verifying" ? "invalid" : prev));
        }, 5000);

        return () => {
            subscription.unsubscribe();
            clearTimeout(timer);
        };
    }, []);

    /**
     * Validates the two password fields and updates the user's password, then
     * signs out so they re-authenticate with the new credentials.
     * @param e - The form submit event.
     * @returns A promise that resolves once the update completes.
     */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password.length < MIN_PASSWORD_LENGTH) {
            toast.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
            return;
        }
        if (password !== confirm) {
            toast.error("Passwords do not match.");
            return;
        }

        setLoading(true);
        try {
            const { error } = await supabase.auth.updateUser({ password });
            if (error) throw error;

            // Force a clean re-login with the new password rather than leaving
            // the recovery session active.
            await supabase.auth.signOut();

            toast.success("Password updated. Please sign in with your new password.");
            navigate("/login", { replace: true });
        } catch (error: unknown) {
            toast.error((error as { message?: string }).message || "Could not update password. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full lg:grid lg:min-h-screen lg:grid-cols-2">
            <Seo title="Set a New Password" description="Set a new password for your LaunchPad Money Mentor account." path="/update-password" noindex nofollow />
            <div className="hidden bg-muted lg:block">
                <div className="h-full w-full object-cover bg-slate-900 relative flex flex-col items-center justify-center p-12 text-center text-white">
                    <img src={launchpadLogo} alt="Logo" className="h-24 w-auto mb-8" />
                    <h2 className="text-3xl font-bold mb-4">Set a New Password</h2>
                    <p className="text-slate-300">Choose a strong password to secure your account.</p>
                </div>
            </div>

            <div className="flex items-center justify-center py-12 px-4 sm:px-8">
                <div className="mx-auto grid w-full max-w-sm gap-6">
                    {status === "verifying" && (
                        <div className="grid gap-4 text-center">
                            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                            <p className="text-sm text-muted-foreground">Verifying your reset link…</p>
                        </div>
                    )}

                    {status === "invalid" && (
                        <div className="grid gap-4 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive">
                                <AlertTriangle className="h-7 w-7" />
                            </div>
                            <h1 className="text-2xl font-semibold tracking-tight">Link expired or invalid</h1>
                            <p className="text-sm text-muted-foreground">
                                This password reset link is no longer valid. Reset links expire after a short
                                time and can only be used once.
                            </p>
                            <Link
                                to="/forgot-password"
                                className="text-primary font-semibold hover:underline text-sm"
                            >
                                Request a new reset link
                            </Link>
                        </div>
                    )}

                    {status === "ready" && (
                        <>
                            <div className="grid gap-2">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 text-primary">
                                    <ShieldCheck className="h-6 w-6" />
                                </div>
                                <h1 className="text-3xl font-semibold tracking-tight">New password</h1>
                                <p className="text-sm text-muted-foreground">
                                    Enter and confirm your new password below.
                                </p>
                            </div>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="password">New password</Label>
                                    <PasswordInput
                                        id="password"
                                        name="password"
                                        autoComplete="new-password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        At least {MIN_PASSWORD_LENGTH} characters.
                                    </p>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="confirm">Confirm new password</Label>
                                    <PasswordInput
                                        id="confirm"
                                        name="confirm"
                                        autoComplete="new-password"
                                        required
                                        value={confirm}
                                        onChange={(e) => setConfirm(e.target.value)}
                                    />
                                </div>
                                <Button type="submit" className="w-full" disabled={loading}>
                                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Update password
                                </Button>
                            </form>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
