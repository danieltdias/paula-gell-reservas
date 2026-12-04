"use server";

import crypto from "crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";

const ADMIN_COOKIE_NAME = "paula_admin_session";
const FALLBACK_SUPABASE_URL = "https://tdxafnsnvvqmghlumazy.supabase.co";
const FALLBACK_SUPABASE_KEY =
  "sb_publishable_dgtNCqjTGfktdXanoMubOQ_AkuhsBb2";

export type AdminRole = "admin" | "staff";

export interface AuthenticatedAdminSession {
  username: string;
  role: AdminRole;
}

export interface LandingPageContent {
  hero_title: string;
  hero_subtitle: string;
  essencia_title: string;
  essencia_text: string;
  quem_sou_title: string;
  quem_sou_text: string;
  experiencias_intro: string;
  inscricao_intro: string;
  default_course_description: string;
}

export const DEFAULT_LANDING_CONTENT: LandingPageContent = {
  hero_title: "Paula Gell",
  hero_subtitle: "Método Essência — Experiências, jornadas e atendimentos.",
  essencia_title: "Essência",
  essencia_text:
    "Um espaço de escuta, consciência e reconexão com o que é essencial.",
  quem_sou_title: "Quem Sou",
  quem_sou_text:
    "Conheça a trajetória e a abordagem por trás do Método Essência.",
  experiencias_intro:
    "Escolha uma experiência, jornada ou atendimento disponível e veja as datas abertas.",
  inscricao_intro:
    "Preencha seus dados para solicitar sua vaga. Após a confirmação, você receberá as orientações por WhatsApp.",
  default_course_description:
    "Experiência conduzida por Paula Gell dentro do Método Essência.",
};

interface FallbackCredential {
  username: string;
  password: string;
  role: AdminRole;
}

function cleanEnv(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "");
}

function getSupabaseAdminClient() {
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

function toSlug(text: string): string {
  const base = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return base || `experiencia-${Date.now()}`;
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function getAuthSecret(): string {
  return cleanEnv(process.env.ADMIN_PASSWORD) || "paulagell2026";
}

function normalizeRole(role: unknown): AdminRole {
  return role === "admin" ? "admin" : "staff";
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const [salt, originalHex] = storedHash.split(":");
  if (!salt || !originalHex) return false;

  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, "hex");
  if (derivedBuf.length !== originalBuf.length) return false;

  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

function getDefaultBootstrapAdmins(): FallbackCredential[] {
  const defaultSecret = getAuthSecret().trim();
  const rawList = cleanEnv(process.env.ADMIN_USERS);

  if (rawList) {
    const parsed = rawList
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const colonIdx = entry.indexOf(":");
        if (colonIdx === -1) return null;
        const username = entry.slice(0, colonIdx).trim().toLowerCase();
        const password = entry.slice(colonIdx + 1).trim();
        if (!username || !password) return null;
        return { username, password, role: "admin" as AdminRole };
      })
      .filter((item): item is FallbackCredential => item !== null);

    if (parsed.length > 0) {
      return parsed;
    }
  }

  return [
    {
      username: (cleanEnv(process.env.ADMIN_USER_1) || "paula").toLowerCase(),
      password: cleanEnv(process.env.ADMIN_PASSWORD_1) || defaultSecret,
      role: "admin",
    },
    {
      username: (cleanEnv(process.env.ADMIN_USER_2) || "daniel").toLowerCase(),
      password: cleanEnv(process.env.ADMIN_PASSWORD_2) || defaultSecret,
      role: "admin",
    },
  ];
}

function signSession(username: string, role: AdminRole): string {
  const normalizedUser = username.trim().toLowerCase();
  const normalizedRole = normalizeRole(role);
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(`paula_admin_session_v3:${normalizedUser}:${normalizedRole}`)
    .digest("hex");

  return `${normalizedUser}.${normalizedRole}.${sig}`;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function getAuthenticatedAdminSession(): Promise<AuthenticatedAdminSession | null> {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_COOKIE_NAME);
  if (!session?.value) return null;

  const parts = session.value.split(".");
  if (parts.length !== 3) return null;

  const username = parts[0].trim().toLowerCase();
  const role = normalizeRole(parts[1]);
  if (!username || parts[1] !== role) return null;

  const expectedToken = signSession(username, role);
  if (!safeEqual(session.value, expectedToken)) {
    return null;
  }

  return { username, role };
}

export async function getAuthenticatedAdminUser(): Promise<string | null> {
  const session = await getAuthenticatedAdminSession();
  return session?.username || null;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const session = await getAuthenticatedAdminSession();
  return Boolean(session);
}

export async function loginAdmin(username: string, password: string) {
  const cleanUser = username.trim().toLowerCase();
  const cleanPass = password.trim();

  if (!cleanUser || !cleanPass) {
    return { ok: false, error: "Informe usuário e senha." };
  }

  const supabase = getSupabaseAdminClient();
  const bootstrapAdmins = getDefaultBootstrapAdmins();

  const { data: dbUsers, error: dbError } = await supabase
    .from("admin_users")
    .select("id, username, password_hash, role, is_active");

  let authenticated: AuthenticatedAdminSession | null = null;

  if (!dbError && dbUsers && dbUsers.length > 0) {
    const found = dbUsers.find(
      (u: any) =>
        u.is_active !== false &&
        safeEqual(String(u.username || "").toLowerCase(), cleanUser)
    );

    if (found && verifyPasswordHash(cleanPass, String(found.password_hash || ""))) {
      authenticated = {
        username: String(found.username).toLowerCase(),
        role: normalizeRole(found.role),
      };
    }
  }

  if (!authenticated) {
    const fallbackMatch = bootstrapAdmins.find(
      (u) =>
        safeEqual(u.username, cleanUser) && safeEqual(u.password, cleanPass)
    );

    if (fallbackMatch) {
      authenticated = {
        username: fallbackMatch.username,
        role: fallbackMatch.role,
      };
    }
  }

  if (!authenticated) {
    return { ok: false, error: "Usuário ou senha incorretos." };
  }

  const cookieStore = await cookies();
  cookieStore.set(
    ADMIN_COOKIE_NAME,
    signSession(authenticated.username, authenticated.role),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    }
  );

  revalidatePath("/admin");
  return { ok: true, username: authenticated.username, role: authenticated.role };
}

export async function createAdminUser(
  username: string,
  password: string,
  role: AdminRole = "staff"
) {
  const session = await getAuthenticatedAdminSession();
  if (!session) {
    return { ok: false, error: "Sessão expirada. Faça login novamente." };
  }

  if (session.role !== "admin") {
    return {
      ok: false,
      error: "Apenas administradores podem criar novos usuários.",
    };
  }

  const cleanUser = username
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .trim();
  const cleanPass = password.trim();
  const targetRole = normalizeRole(role);

  if (!cleanUser || cleanUser.length < 2) {
    return { ok: false, error: "Use um usuário com pelo menos 2 caracteres." };
  }

  if (cleanPass.length < 4) {
    return { ok: false, error: "A senha deve ter pelo menos 4 caracteres." };
  }

  const supabase = getSupabaseAdminClient();
  const passwordHash = hashPassword(cleanPass);

  const { error } = await supabase.from("admin_users").insert({
    username: cleanUser,
    password_hash: passwordHash,
    role: targetRole,
    is_active: true,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "Esse nome de usuário já existe." };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function toggleAdminUserStatus(userId: string, isActive: boolean) {
  const session = await getAuthenticatedAdminSession();
  if (!session) {
    return { ok: false, error: "Sessão expirada. Faça login novamente." };
  }

  if (session.role !== "admin") {
    return {
      ok: false,
      error: "Apenas administradores podem alterar usuários.",
    };
  }

  const supabase = getSupabaseAdminClient();
  const { error } = await supabase
    .from("admin_users")
    .update({ is_active: isActive })
    .eq("id", userId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function logoutAdmin() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  revalidatePath("/admin");
}

export async function updateEnrollmentStatus(
  enrollmentId: string,
  status: "PENDENTE" | "CONFIRMADA" | "CANCELADA" | "LISTA_ESPERA",
  paymentStatus?: string
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return { ok: false, error: "Sessão expirada. Faça login novamente." };
  }

  const supabase = getSupabaseAdminClient();

  const updatePayload: Record<string, unknown> = { status };
  if (paymentStatus) {
    updatePayload.payment_status = paymentStatus;
  }

  const { error } = await supabase
    .from("enrollments")
    .update(updatePayload)
    .eq("id", enrollmentId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function createCourseSchedule(input: {
  courseId: string;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  label: string;
}) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return { ok: false, error: "Sessão expirada. Faça login novamente." };
  }

  if (!input.courseId || !input.scheduleDate) {
    return { ok: false, error: "Selecione a experiência e a data." };
  }

  const supabase = getSupabaseAdminClient();

  const { error } = await supabase.from("course_schedules").insert({
    course_id: input.courseId,
    schedule_date: input.scheduleDate,
    start_time: input.startTime || null,
    end_time: input.endTime || null,
    label: input.label.trim() || null,
    is_available: true,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true };
}

export async function toggleScheduleAvailability(
  scheduleId: string,
  isAvailable: boolean
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return { ok: false, error: "Sessão expirada. Faça login novamente." };
  }

  const supabase = getSupabaseAdminClient();

  const { error } = await supabase
    .from("course_schedules")
    .update({ is_available: isAvailable })
    .eq("id", scheduleId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true };
}

export async function upsertCourse(input: {
  id?: string;
  name: string;
  price: number | null;
  maximumParticipants?: number | null;
  description: string;
  paymentLink: string;
  imageUrl?: string;
  isActive: boolean;
  scheduleDate?: string;
  startTime?: string;
  endTime?: string;
  scheduleLabel?: string;
}) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return { ok: false, error: "Sessão expirada. Faça login novamente." };
  }

  if (!input.name.trim()) {
    return { ok: false, error: "Informe o nome do curso ou atendimento." };
  }

  const supabase = getSupabaseAdminClient();
  const cleanName = input.name.trim();
  const today = getTodayIsoDate();
  const fallbackDate = input.scheduleDate || today;
  const maxParticipants =
    typeof input.maximumParticipants === "number" &&
    !Number.isNaN(input.maximumParticipants) &&
    input.maximumParticipants > 0
      ? Math.floor(input.maximumParticipants)
      : 20;

  const payload: Record<string, unknown> = {
    name: cleanName,
    price: input.price,
    maximum_participants: maxParticipants,
    description: input.description.trim() || null,
    payment_link: input.paymentLink.trim() || null,
    image_url: input.imageUrl?.trim() || null,
    is_active: input.isActive,
  };

  if (input.scheduleDate) {
    payload.start_date = input.scheduleDate;
    payload.end_date = input.scheduleDate;
  }

  if (input.id) {
    const { error } = await supabase
      .from("courses")
      .update(payload)
      .eq("id", input.id);

    if (error) {
      return { ok: false, error: error.message };
    }
  } else {
    const { data: created, error } = await supabase
      .from("courses")
      .insert({
        ...payload,
        slug: toSlug(cleanName),
        start_date: fallbackDate,
        end_date: fallbackDate,
        registration_start: today,
        registration_end: fallbackDate,
      })
      .select("id")
      .single();

    if (error) {
      return { ok: false, error: error.message };
    }

    if (input.scheduleDate && created?.id) {
      const { error: scheduleError } = await supabase
        .from("course_schedules")
        .insert({
          course_id: created.id,
          schedule_date: input.scheduleDate,
          start_time: input.startTime || null,
          end_time: input.endTime || null,
          label: input.scheduleLabel?.trim() || null,
          is_available: true,
        });

      if (scheduleError) {
        return {
          ok: false,
          error: `Curso criado, mas houve erro ao salvar a data: ${scheduleError.message}`,
        };
      }
    }
  }

  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true };
}

export async function getLandingContent(): Promise<LandingPageContent> {
  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("site_content")
      .select(
        "hero_title, hero_subtitle, essencia_title, essencia_text, quem_sou_title, quem_sou_text, experiencias_intro, inscricao_intro, default_course_description"
      )
      .eq("id", "main")
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_LANDING_CONTENT;
    }

    return {
      hero_title: data.hero_title ?? DEFAULT_LANDING_CONTENT.hero_title,
      hero_subtitle: data.hero_subtitle ?? DEFAULT_LANDING_CONTENT.hero_subtitle,
      essencia_title: data.essencia_title ?? DEFAULT_LANDING_CONTENT.essencia_title,
      essencia_text: data.essencia_text ?? DEFAULT_LANDING_CONTENT.essencia_text,
      quem_sou_title: data.quem_sou_title ?? DEFAULT_LANDING_CONTENT.quem_sou_title,
      quem_sou_text: data.quem_sou_text ?? DEFAULT_LANDING_CONTENT.quem_sou_text,
      experiencias_intro:
        data.experiencias_intro ?? DEFAULT_LANDING_CONTENT.experiencias_intro,
      inscricao_intro:
        data.inscricao_intro ?? DEFAULT_LANDING_CONTENT.inscricao_intro,
      default_course_description:
        data.default_course_description ??
        DEFAULT_LANDING_CONTENT.default_course_description,
    };
  } catch {
    return DEFAULT_LANDING_CONTENT;
  }
}

export async function upsertLandingContent(input: LandingPageContent) {
  const session = await getAuthenticatedAdminSession();
  if (!session) {
    return { ok: false, error: "Sessão expirada. Faça login novamente." };
  }

  if (session.role !== "admin") {
    return {
      ok: false,
      error: "Apenas administradores podem modificar a página inicial.",
    };
  }

  const supabase = getSupabaseAdminClient();
  const payload = {
    id: "main",
    hero_title: input.hero_title.trim() || DEFAULT_LANDING_CONTENT.hero_title,
    hero_subtitle: input.hero_subtitle.trim(),
    essencia_title:
      input.essencia_title.trim() || DEFAULT_LANDING_CONTENT.essencia_title,
    essencia_text: input.essencia_text.trim(),
    quem_sou_title:
      input.quem_sou_title.trim() || DEFAULT_LANDING_CONTENT.quem_sou_title,
    quem_sou_text: input.quem_sou_text.trim(),
    experiencias_intro: input.experiencias_intro.trim(),
    inscricao_intro: input.inscricao_intro.trim(),
    default_course_description:
      input.default_course_description.trim() ||
      DEFAULT_LANDING_CONTENT.default_course_description,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("site_content")
    .upsert(payload, { onConflict: "id" });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}