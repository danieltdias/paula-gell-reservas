import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import {
  getAuthenticatedAdminSession,
  getLandingContent,
  loginAdmin,
} from "@/app/actions/admin";
import {
  AdminDashboard,
  type AdminCourseOption,
  type AdminEnrollmentItem,
  type AdminScheduleItem,
  type AdminUserItem,
} from "@/components/AdminDashboard";

const FALLBACK_SUPABASE_URL = "https://tdxafnsnvvqmghlumazy.supabase.co";
const FALLBACK_SUPABASE_KEY =
  "sb_publishable_dgtNCqjTGfktdXanoMubOQ_AkuhsBb2";

function cleanEnv(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "");
}

function getSupabaseServerClient() {
  const envUrl = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const url = envUrl.startsWith("http") ? envUrl : FALLBACK_SUPABASE_URL;
  const key =
    cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY) ||
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    FALLBACK_SUPABASE_KEY;

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function LoginForm({ hasError }: { hasError: boolean }) {
  async function handleLogin(formData: FormData) {
    "use server";
    const username = String(formData.get("username") || "");
    const password = String(formData.get("password") || "");
    const res = await loginAdmin(username, password);
    if (!res.ok) {
      redirect("/admin?erro=1");
    }
    redirect("/admin");
  }

  return (
    <main
      className="flex min-h-screen items-center justify-center px-6"
      style={{
        backgroundColor: "var(--bg-page)",
        color: "var(--ink-primary)",
      }}
    >
      <form
        action={handleLogin}
        className="w-full max-w-sm rounded-2xl border p-8 space-y-5"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div>
          <p
            className="text-[10px] font-medium tracking-[0.2em] uppercase"
            style={{ color: "var(--accent-sage)" }}
          >
            Acesso restrito
          </p>
          <h1 className="mt-1 font-serif text-2xl tracking-[0.14em] uppercase">
            PAULA GELL
          </h1>
        </div>

        <div>
          <label
            className="block text-[11px] uppercase tracking-[0.14em] mb-1.5"
            style={{ color: "var(--ink-muted)" }}
          >
            Usuário
          </label>
          <input
            type="text"
            name="username"
            required
            autoComplete="username"
            placeholder="Ex.: paula ou daniel"
            className="w-full rounded-xl border px-4 py-3 text-sm"
            style={{
              backgroundColor: "var(--bg-page)",
              borderColor: "var(--border-subtle)",
            }}
          />
        </div>

        <div>
          <label
            className="block text-[11px] uppercase tracking-[0.14em] mb-1.5"
            style={{ color: "var(--ink-muted)" }}
          >
            Senha
          </label>
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            placeholder="Digite sua senha"
            className="w-full rounded-xl border px-4 py-3 text-sm"
            style={{
              backgroundColor: "var(--bg-page)",
              borderColor: "var(--border-subtle)",
            }}
          />
        </div>

        {hasError && (
          <p className="text-xs" style={{ color: "var(--accent-rose)" }}>
            Usuário ou senha inválidos. Tente novamente.
          </p>
        )}

        <button
          type="submit"
          className="w-full rounded-full py-3 text-xs font-medium tracking-[0.14em] uppercase"
          style={{
            backgroundColor: "var(--accent-olive)",
            color: "#f7f4ee",
          }}
        >
          Entrar
        </button>
      </form>
    </main>
  );
}

async function AdminContent({ hasError }: { hasError: boolean }) {
  const session = await getAuthenticatedAdminSession();

  if (!session) {
    return <LoginForm hasError={hasError} />;
  }

  const supabase = getSupabaseServerClient();

  const [
    { data: coursesData },
    { data: schedulesData },
    { data: participantsData },
    { data: enrollmentsData },
    { data: adminUsersData },
    landingContent,
  ] = await Promise.all([
    supabase.from("courses").select("*"),
    supabase
      .from("course_schedules")
      .select("*")
      .order("schedule_date", { ascending: true }),
    supabase.from("participants").select("*"),
    supabase
      .from("enrollments")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("admin_users")
      .select("id, username, role, is_active, created_at")
      .order("created_at", { ascending: true }),
    getLandingContent(),
  ]);

  const courseNameMap = new Map<string, string>();
  const coursePaymentMap = new Map<string, string | null>();
  const courseMaxMap = new Map<string, number>();

  const courses: AdminCourseOption[] = (coursesData || []).map((c: any) => {
    const label = c.name || c.title || "Experiência";
    const idStr = String(c.id);
    const rawPrice = c.price ?? c.base_price ?? null;
    const numericPrice =
      rawPrice !== null &&
      rawPrice !== undefined &&
      !Number.isNaN(Number(rawPrice))
        ? Number(rawPrice)
        : null;
    const payLink = c.payment_link || null;
    const maxPart =
      typeof c.maximum_participants === "number"
        ? c.maximum_participants
        : Number(c.maximum_participants) || 20;

    courseNameMap.set(idStr, label);
    coursePaymentMap.set(idStr, payLink);
    courseMaxMap.set(idStr, maxPart);

    return {
      id: idStr,
      name: label,
      price: numericPrice,
      maximum_participants: maxPart,
      description: c.description || null,
      payment_link: payLink,
      image_url: c.image_url || c.cover_url || c.image || null,
      is_active: c.is_active !== false,
    };
  });

  const confirmedBySchedule = new Map<string, number>();
  const pendingBySchedule = new Map<string, number>();

  (enrollmentsData || []).forEach((e: any) => {
    if (!e.schedule_id) return;
    const schedId = String(e.schedule_id);
    const st = String(e.status || "PENDENTE").toUpperCase();

    if (st === "CONFIRMADA") {
      confirmedBySchedule.set(
        schedId,
        (confirmedBySchedule.get(schedId) || 0) + 1
      );
    } else if (st === "PENDENTE") {
      pendingBySchedule.set(schedId, (pendingBySchedule.get(schedId) || 0) + 1);
    }
  });

  const scheduleMap = new Map<string, any>();
  const schedules: AdminScheduleItem[] = (schedulesData || []).map((s: any) => {
    scheduleMap.set(String(s.id), s);
    const schedId = String(s.id);
    const courseIdStr = String(s.course_id);
    const maxParticipants = courseMaxMap.get(courseIdStr) ?? 20;
    const confirmedCount = confirmedBySchedule.get(schedId) || 0;
    const pendingCount = pendingBySchedule.get(schedId) || 0;

    return {
      id: schedId,
      course_id: courseIdStr,
      course_name: courseNameMap.get(courseIdStr) || "Experiência",
      schedule_date: s.schedule_date,
      start_time: s.start_time || null,
      end_time: s.end_time || null,
      label: s.label || null,
      is_available: s.is_available !== false,
      maximum_participants: maxParticipants,
      confirmed_count: confirmedCount,
      pending_count: pendingCount,
    };
  });

  const participantMap = new Map<string, any>();
  (participantsData || []).forEach((p: any) => {
    participantMap.set(String(p.id), p);
  });

  const enrollments: AdminEnrollmentItem[] = (enrollmentsData || []).map(
    (e: any) => {
      const participant = participantMap.get(String(e.participant_id)) || {};
      const schedule = e.schedule_id
        ? scheduleMap.get(String(e.schedule_id))
        : null;
      const courseIdStr = String(e.course_id);
      const agreedVal =
        typeof e.agreed_price === "number"
          ? e.agreed_price
          : e.agreed_price !== null && e.agreed_price !== undefined
          ? Number(e.agreed_price)
          : null;

      return {
        id: String(e.id),
        status: e.status || "PENDENTE",
        payment_status: e.payment_status || null,
        agreed_price:
          agreedVal !== null && !Number.isNaN(agreedVal) ? agreedVal : null,
        notes: e.notes || null,
        created_at: e.created_at || "",
        course_name: courseNameMap.get(courseIdStr) || "Experiência",
        payment_link: coursePaymentMap.get(courseIdStr) || null,
        participant_name: participant.full_name || "Participante",
        participant_email: participant.email || "",
        participant_phone: participant.phone || "",
        schedule_date: schedule?.schedule_date || null,
        start_time: schedule?.start_time || null,
        end_time: schedule?.end_time || null,
        schedule_label: schedule?.label || null,
      };
    }
  );

  const adminUsers: AdminUserItem[] = (adminUsersData || []).map((u: any) => ({
    id: String(u.id),
    username: String(u.username),
    role: u.role === "admin" ? "admin" : "staff",
    is_active: u.is_active !== false,
    created_at: String(u.created_at || ""),
  }));

  return (
    <AdminDashboard
      adminUser={session.username}
      adminRole={session.role}
      adminUsers={adminUsers}
      enrollments={enrollments}
      courses={courses}
      schedules={schedules}
      landingContent={landingContent}
    />
  );
}

async function AdminLoader({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const params = await searchParams;
  return <AdminContent hasError={Boolean(params?.erro)} />;
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm">
          Carregando painel...
        </div>
      }
    >
      <AdminLoader searchParams={searchParams} />
    </Suspense>
  );
}