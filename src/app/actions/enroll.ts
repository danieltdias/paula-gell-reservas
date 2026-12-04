"use server";

import { createClient } from "@supabase/supabase-js";

const FALLBACK_SUPABASE_URL = "https://tdxafnsnvvqmghlumazy.supabase.co";
const FALLBACK_SUPABASE_KEY =
  "sb_publishable_dgtNCqjTGfktdXanoMubOQ_AkuhsBb2";

export interface EnrollInput {
  courseId: string;
  courseTitle: string;
  scheduleId?: string | null;
  fullName: string;
  email: string;
  phone: string;
  notes?: string;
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

function extractNumericPrice(courseRow: Record<string, unknown> | null): number {
  if (!courseRow) return 0;

  if (typeof courseRow.price === "number" && !Number.isNaN(courseRow.price)) {
    return courseRow.price;
  }

  if (
    typeof courseRow.price_cents === "number" &&
    !Number.isNaN(courseRow.price_cents)
  ) {
    return courseRow.price_cents / 100;
  }

  if (typeof courseRow.price === "string" && courseRow.price.trim().length > 0) {
    const parsed = Number(courseRow.price.replace(",", "."));
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }

  return 0;
}

export async function submitEnrollment(input: EnrollInput) {
  try {
    const supabase = getSupabaseServerClient();

    const fullName = input.fullName.trim();
    const email = input.email.trim().toLowerCase();
    const phone = input.phone.trim();

    if (!fullName || !email || !phone || !input.courseId) {
      return {
        ok: false,
        error: "Preencha nome, e-mail, WhatsApp e escolha uma experiência.",
      };
    }

    const { data: courseRow } = await supabase
      .from("courses")
      .select("*")
      .eq("id", input.courseId)
      .maybeSingle();

    const agreedPrice = extractNumericPrice(
      (courseRow as Record<string, unknown> | null) || null
    );

    const consentTimestamp = new Date().toISOString();

    // 1. Busca ou cria/atualiza o participante pelo e-mail (permite usar o mesmo e-mail em vários cursos)
    const { data: existingParticipant, error: findError } = await supabase
      .from("participants")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (findError) {
      return {
        ok: false,
        error: `Erro ao consultar participante: ${findError.message}`,
      };
    }

    let participantId = existingParticipant?.id;

    if (!participantId) {
      const { data: newParticipant, error: insertParticipantError } =
        await supabase
          .from("participants")
          .insert({
            full_name: fullName,
            email,
            phone,
            privacy_consent_at: consentTimestamp,
          })
          .select("id")
          .single();

      if (insertParticipantError) {
        return {
          ok: false,
          error: `Erro ao cadastrar participante: ${insertParticipantError.message}`,
        };
      }

      participantId = newParticipant.id;
    } else {
      const { error: updateParticipantError } = await supabase
        .from("participants")
        .update({
          full_name: fullName,
          phone,
          privacy_consent_at: consentTimestamp,
        })
        .eq("id", participantId);

      if (updateParticipantError) {
        return {
          ok: false,
          error: `Erro ao atualizar participante: ${updateParticipantError.message}`,
        };
      }
    }

    const isBalanceamento = input.courseTitle
      .toLowerCase()
      .includes("balanceamento");

    const paymentStatus = isBalanceamento ? "not_required" : "pending";

    // 2. Verifica se já existe inscrição desse participante NESTE curso específico
    const { data: existingEnrollment } = await supabase
      .from("enrollments")
      .select("id")
      .eq("participant_id", participantId)
      .eq("course_id", input.courseId)
      .maybeSingle();

    if (existingEnrollment?.id) {
      const { error: updateEnrollmentError } = await supabase
        .from("enrollments")
        .update({
          schedule_id: input.scheduleId || null,
          status: "PENDENTE",
          payment_status: paymentStatus,
          agreed_price: agreedPrice,
          notes: input.notes?.trim() || null,
        })
        .eq("id", existingEnrollment.id);

      if (updateEnrollmentError) {
        return {
          ok: false,
          error: `Erro ao atualizar inscrição: ${updateEnrollmentError.message}`,
        };
      }

      return {
        ok: true,
        enrollmentId: existingEnrollment.id,
        message: isBalanceamento
          ? "Solicitação atualizada! Paula confirmará seu horário e você receberá o aviso por WhatsApp."
          : "Solicitação atualizada! Assim que Paula confirmar sua vaga, você receberá o link de pagamento por WhatsApp.",
      };
    }

    // 3. Caso seja um novo curso para esse mesmo e-mail, cria uma nova inscrição
    const { data: enrollment, error: enrollmentError } = await supabase
      .from("enrollments")
      .insert({
        participant_id: participantId,
        course_id: input.courseId,
        schedule_id: input.scheduleId || null,
        status: "PENDENTE",
        payment_status: paymentStatus,
        agreed_price: agreedPrice,
        notes: input.notes?.trim() || null,
      })
      .select("id")
      .single();

    if (enrollmentError) {
      return {
        ok: false,
        error: `Erro ao registrar inscrição: ${enrollmentError.message}`,
      };
    }

    return {
      ok: true,
      enrollmentId: enrollment.id,
      message: isBalanceamento
        ? "Solicitação enviada! Paula confirmará seu horário e você receberá o aviso por WhatsApp."
        : "Solicitação enviada! Assim que Paula confirmar sua vaga, você receberá o link de pagamento por WhatsApp.",
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro inesperado ao enviar inscrição.";
    return { ok: false, error: message };
  }
}