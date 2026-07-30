import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, MailCheck, ArrowLeft } from "lucide-react";
import launchpadLogo from "@/assets/launchpad-logo.png";
import { Seo } from "@/components/seo/Seo";

/** Basic RFC-ish email shape check to catch obvious typos before hitting the API. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Password-reset request screen. Collects an email and asks Supabase Auth to
 * send a recovery link that lands the user on `/update-password`.
 *
 * For security, we always show the same confirmation regardless of whether the
 * email maps to a real account, so the form cannot be used to enumerate users.
 * @returns The rendered forgot-password view.
 */
export default function ForgotPassword() {
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);

    /**
     * Validates the email then triggers Supabase's recovery email.
     * @param e - The form submit event.
     * @returns A promise that resolves once the request completes.
     */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const trimmed = email.trim();
        if (!EMAIL_RE.test(trimmed)) {
            toast.error("Please enter a valid email address.");
            return;
        }

        setLoading(true);
        try {
            // redirectTo MUST be absolute and registered in Supabase Auth → URL
            // Configuration. Using window.location.origin makes it work in both
            // local dev and production without code changes.
            const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
                redirectTo: `${window.location.origin}/update-password`,
            });

            if (error) throw error;

            // Success is intentionally generic (no "email not found") to avoid
            // leaking which addresses have accounts.
            setSent(true);
        } catch (error: unknown) {
            toast.error((error as { message?: string }).message || "Could not send reset email. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full lg:grid lg:min-h-screen lg:grid-cols-2">
            <Seo title="Reset Password" description="Reset your LaunchPad Money Mentor account password." path="/forgot-password" noindex nofollow />
            <div className="hidden bg-muted lg:block">
                <div className="h-full w-full object-cover bg-slate-900 relative flex flex-col items-center justify-center p-12 text-center text-white">
                    <img src={launchpadLogo} alt="Logo" className="h-24 w-auto mb-8" />
                    <h2 className="text-3xl font-bold mb-4">Reset Your Password</h2>
                    <p className="text-slate-300">We'll email you a secure link to set a new password.</p>
                </div>
            </div>

            <div className="flex items-center justify-center py-12 px-4 sm:px-8">
                <div className="mx-auto grid w-full max-w-sm gap-6">
                    {sent ? (
                        <div className="grid gap-4 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary">
                                <MailCheck className="h-7 w-7" />
                            </div>
                            <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
                            <p className="text-sm text-muted-foreground">
                                If an account exists for <span className="font-medium text-foreground">{email.trim()}</span>,
                                we've sent a link to reset your password. The link expires shortly, so use it soon.
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Didn't get it? Check spam, or{" "}
                                <button
                                    type="button"
                                    onClick={() => setSent(false)}
                                    className="text-primary font-semibold hover:underline"
                                >
                                    try a different email
                                </button>
                                .
                            </p>
                            <Link
                                to="/login"
                                className="mt-2 inline-flex items-center justify-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                            >
                                <ArrowLeft className="h-4 w-4" /> Back to sign in
                            </Link>
                        </div>
                    ) : (
                        <>
                            <div className="grid gap-2">
                                <h1 className="text-3xl font-semibold tracking-tight">Forgot password?</h1>
                                <p className="text-sm text-muted-foreground">
                                    Enter the email associated with your account and we'll send you a reset link.
                                </p>
                            </div>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="you@example.com"
                                    />
                                </div>
                                <Button type="submit" className="w-full" disabled={loading}>
                                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Send reset link
                                </Button>
                            </form>
                            <Link
                                to="/login"
                                className="inline-flex items-center justify-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                            >
                                <ArrowLeft className="h-4 w-4" /> Back to sign in
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
