import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  first_name: string;
  last_name: string;
  teacher_email: string;
  password: string;
  allocated_seats: number;
}

/**
 * Creates a Teacher account under the calling admin's organization.
 *
 * Runs with the service role because creating an auth user requires the admin
 * API, but every step is authorized against the caller's JWT: only the org's
 * admin (organizations.admin_id) may create teachers, and the seat quota is
 * validated atomically by the admin_create_teacher RPC (org row locked), which
 * rejects allocations exceeding the org's unallocated pool.
 *
 * Rollback: if the teacher record can't be created (e.g. not enough seats),
 * the just-created auth user is deleted so the email stays reusable.
 *
 * Responses:
 *   200 { teacher_id, user_id }
 *   400 { error } — validation failure (bad input, not enough seats, duplicate)
 *   401 { error } — missing/invalid auth
 *   403 { error } — caller is not an org admin
 */
Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { first_name, last_name, teacher_email, password, allocated_seats }: RequestBody =
      await req.json();

    if (!first_name?.trim() || !last_name?.trim() || !teacher_email?.trim() || !password) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: first_name, last_name, teacher_email, password" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (password.length < 6) {
      return new Response(
        JSON.stringify({ error: "Password must be at least 6 characters" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const seats = Number(allocated_seats);
    if (!Number.isInteger(seats) || seats < 0) {
      return new Response(
        JSON.stringify({ error: "allocated_seats must be a non-negative integer" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Server misconfiguration: missing environment variables" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // ── Identify the caller and confirm they administer an organization ──────
    const authHeader = req.headers.get("Authorization");
    const jwt = authHeader?.split(" ")[1] ?? "";
    const { data: authData, error: authError } = await supabase.auth.getUser(jwt);

    if (authError || !authData.user) {
      return new Response(
        JSON.stringify({ error: "Not authenticated." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: org, error: orgError } = await supabase
      .from("organizations")
      .select("id, name")
      .eq("admin_id", authData.user.id)
      .maybeSingle();

    if (orgError || !org) {
      return new Response(
        JSON.stringify({ error: "Only an organization admin can create teachers." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const email = teacher_email.trim().toLowerCase();

    // ── Create the teacher's auth account (email pre-confirmed) ──────────────
    const { data: created, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (createError || !created.user) {
      return new Response(
        JSON.stringify({ error: createError?.message ?? "Failed to create teacher account." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const teacherUserId = created.user.id;

    /** Deletes the just-created auth user (and any profile row) so a failed step leaves no orphan account. */
    const rollback = async (): Promise<void> => {
      await supabase.from("profiles").delete().eq("id", teacherUserId);
      await supabase.auth.admin.deleteUser(teacherUserId).catch(() => {});
    };

    // ── Profile row (role: teacher) ───────────────────────────────────────────
    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: teacherUserId,
        first_name: first_name.trim(),
        last_name: last_name.trim(),
        group_name: org.name,
        role: "teacher",
        created_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (profileError) {
      await rollback();
      return new Response(
        JSON.stringify({ error: `Failed to create teacher profile: ${profileError.message}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Teacher record with atomic seat-pool validation ──────────────────────
    const { data: teacherId, error: rpcError } = await supabase.rpc("admin_create_teacher", {
      org_id_param: org.id,
      user_id_param: teacherUserId,
      teacher_email_param: email,
      allocated_param: seats,
    });

    if (rpcError) {
      await rollback();
      return new Response(
        JSON.stringify({ error: rpcError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ teacher_id: teacherId, user_id: teacherUserId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
