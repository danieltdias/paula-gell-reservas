"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { sendEnrollmentEmails } from "@/lib/enrollment-email";

const FALLBACK_SUPABASE_URL = "https://tdxafnsnvvqmghlumazy.supabase.co";
const FALLBACK_SUPABASE_KEY =
  "sb_publishable_dgtNCqjTGfktdXanoMubOQ_AkuhsBb2";

export interface SubmitEnrollmentInput {
  courseId?: string | null;
  courseTitle: string;
  scheduleId?: string | null;
  fullName: string;
  email: string;
  phone: string;
  notes?: string;
}

export interface SubmitEnrollmentResult {
  ok: boolean;
  message?: string;
  error?: string;
}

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

function formatScheduleText(schedule: {
  schedule_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  label?: string | null;
} | null): string | null {
  if (!schedule) return null;

  const datePart = schedule.schedule_date
    ? (() => {
        const [y, m, d] = String(schedule.schedule_date).split("-");
        return y && m && d ? `${d}/${m}/${y}` : String(schedule.schedule_date);
      })()
    : "";

  const timePart =
    schedule.start_time && schedule.end_time
      ? `${String(schedule.start_time).slice(0, 5)} às ${String(schedule.end_time).slice(0, 5)}`
      : schedule.start_time
      ? `${String(schedule.start_time).slice(0, 5)}`
      : "";

  const pieces = [datePart, timePart, schedule.label?.trim() || ""].filter(
    Boolean
  );

  return pieces.length > 0 ? pieces.join(" · ") : null;
}

export async function submitEnrollment(
  input: SubmitEnrollmentInput
): Promise<SubmitEnrollmentResult> {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const notes = input.notes?.trim() || null;
  const courseTitle = input.courseTitle.trim();

  if (!fullName || !email || !phone || !courseTitle) {
    return {
      ok: false,
      error: "Preencha nome completo, e-mail, WhatsApp e experiência.",
    };
  }

  try {
    const supabase = getSupabaseServerClient();

    // 1. Localiza ou cria o curso/experiência
    let courseRecord: {
      id: string;
      name: string;
      price?: number | string | null;
      base_price?: number | string | null;
    } | null = null;

    if (input.courseId) {
      const { data: byId } = await supabase
        .from("courses")
        .select("id, name, price, base_price")
        .eq("id", input.courseId)
        .maybeSingle();

      if (byId) {
        courseRecord = byId;
      }
    }

    if (!courseRecord) {
      const { data: byName } = await supabase
        .from("courses")
        .select("id, name, price, base_price")
        .ilike("name", courseTitle)
        .limit(1)
        .maybeSingle();

      if (byName) {
        courseRecord = byName;
      }
    }

    if (!courseRecord) {
      const today = getTodayIsoDate();
      const { data: createdCourse, error: createCourseError } = await supabase
        .from("courses")
        .insert({
          name: courseTitle,
          slug: toSlug(courseTitle),
          start_date: today,
          end_date: today,
          registration_start: today,
          registration_end: today,
          is_active: true,
        })
        .select("id, name, price, base_price")
        .single();

      if (createCourseError || !createdCourse) {
        return {
          ok: false,
          error:
            createCourseError?.message ||
            "Não foi possível vincular a experiência selecionada.",
        };
      }

      courseRecord = createdCourse;
    }

    // 2. Busca informações do horário selecionado (se houver)
    let scheduleLabel: string | null = null;
    let validScheduleId: string | null = null;

    if (input.scheduleId) {
      const { data: scheduleRow } = await supabase
        .from("course_schedules")
        .select("id, schedule_date, start_time, end_time, label")
        .eq("id", input.scheduleId)
        .maybeSingle();

      if (scheduleRow) {
        validScheduleId = scheduleRow.id;
        scheduleLabel = formatScheduleText(scheduleRow);
      }
    }

    // 3. Localiza ou cria o participante pelo e-mail
    let participantId: string;
    const { data: existingParticipant } = await supabase
      .from("participants")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existingParticipant?.id) {
      participantId = existingParticipant.id;
      await supabase
        .from("participants")
        .update({
          full_name: fullName,
          phone,
        })
        .eq("id", participantId);
    } else {
      const { data: newParticipant, error: participantError } = await supabase
        .from("participants")
        .insert({
          full_name: fullName,
          email,
          phone,
        })
        .select("id")
        .single();

      if (participantError || !newParticipant?.id) {
        return {
          ok: false,
          error:
            participantError?.message ||
            "Não foi possível cadastrar seus dados de participante.",
        };
      }

      participantId = newParticipant.id;
    }

    // 4. Calcula valor de referência do curso
    const rawPrice = courseRecord.price ?? courseRecord.base_price ?? null;
    const numericPrice =
      rawPrice !== null && rawPrice !== undefined && !Number.isNaN(Number(rawPrice))
        ? Number(rawPrice)
        : null;

    // 5. Verifica se já existe inscrição do participante NESTE MESMO curso
    // (permite que o mesmo e-mail se inscreva em vários cursos diferentes)
    const { data: existingEnrollment } = await supabase
      .from("enrollments")
      .select("id")
      .eq("participant_id", participantId)
      .eq("course_id", courseRecord.id)
      .maybeSingle();

    let isUpdate = false;

    if (existingEnrollment?.id) {
      isUpdate = true;
      const { error: updateError } = await supabase
        .from("enrollments")
        .update({
          schedule_id: validScheduleId,
          status: "PENDENTE",
          agreed_price: numericPrice,
          notes,
        })
        .eq("id", existingEnrollment.id);

      if (updateError) {
        return {
          ok: false,
          error:
            updateError.message ||
            "Não foi possível atualizar sua solicitação de inscrição.",
        };
      }
    } else {
      const { error: insertError } = await supabase.from("enrollments").insert({
        participant_id: participantId,
        course_id: courseRecord.id,
        schedule_id: validScheduleId,
        status: "PENDENTE",
        payment_status: "pending",
        agreed_price: numericPrice,
        notes,
      });

      if (insertError) {
        return {
          ok: false,
          error:
            insertError.message || "Não foi possível registrar sua inscrição.",
        };
      }
    }

    // 6. Dispara e-mails de confirmação/aviso sem bloquear a resposta em caso de falha externa
    try {
      await sendEnrollmentEmails({
        participantName: fullName,
        participantEmail: email,
        participantPhone: phone,
        courseName: courseRecord.name || courseTitle,
        scheduleLabel,
        agreedPrice: numericPrice,
        notes,
        isUpdate,
      });
    } catch {
      // Falha no envio de e-mail não impede a conclusão da inscrição
    }

    revalidatePath("/");
    revalidatePath("/admin");

    return {
      ok: true,
      message: isUpdate
        ? "Sua solicitação para esta experiência foi atualizada! Enviamos um e-mail com os detalhes e os próximos passos."
        : "Solicitação recebida com sucesso! Enviamos um e-mail de confirmação e entraremos em contato pelo WhatsApp.",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Erro inesperado ao processar sua inscrição.",
    };
  }
}