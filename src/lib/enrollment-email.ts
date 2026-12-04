"use server";

import { Resend } from "resend";

export interface EnrollmentNotificationPayload {
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  courseName: string;
  scheduleLabel?: string | null;
  agreedPrice?: number | null;
  notes?: string | null;
  isUpdate?: boolean;
}

function cleanEnv(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "");
}

function getAdminEmails(): string[] {
  const raw = cleanEnv(process.env.ADMIN_NOTIFICATION_EMAILS);
  if (!raw) return [];
  return raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.includes("@"));
}

function formatPriceBr(value: number | null | undefined): string {
  if (typeof value !== "number" || Number.isNaN(value) || value <= 0) {
    return "A confirmar / sob consulta";
  }
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export async function sendEnrollmentEmails(
  payload: EnrollmentNotificationPayload
): Promise<void> {
  const apiKey = cleanEnv(process.env.RESEND_API_KEY);
  const from = cleanEnv(process.env.EMAIL_FROM);

  if (!apiKey || !from) {
    console.warn("[Resend] Falta RESEND_API_KEY ou EMAIL_FROM.", {
      hasApiKey: Boolean(apiKey),
      hasFrom: Boolean(from),
    });
    return;
  }

  const resend = new Resend(apiKey);
  const adminEmails = getAdminEmails();
  const priceFormatted = formatPriceBr(payload.agreedPrice);
  const scheduleText = payload.scheduleLabel || "A combinar / data aberta";
  const actionTitle = payload.isUpdate
    ? "Inscrição atualizada"
    : "Nova inscrição recebida";

  const participantHtml = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #2a2926; max-width: 560px;">
      <h2 style="margin-bottom: 8px;">Olá, ${payload.participantName}!</h2>
      <p>
        Agradecemos pela sua solicitação de inscrição em <strong>${payload.courseName}</strong>
        (Método Essência — Paula Gell).
      </p>
      <p>
        <strong>Data / Horário:</strong> ${scheduleText}<br />
        <strong>Valor de referência:</strong> ${priceFormatted}
      </p>
      <h3 style="margin-top: 20px; margin-bottom: 6px;">Próximos passos</h3>
      <p>
        Sua solicitação está registrada como <strong>PENDENTE</strong> de confirmação.
        Assim que a Paula revisar a disponibilidade da vaga, você receberá as
        orientações e o link de pagamento (quando aplicável) diretamente pelo
        WhatsApp informado (<strong>${payload.participantPhone}</strong>).
      </p>
      <p style="margin-top: 24px; color: #6a665e; font-size: 13px;">
        Com carinho,<br />
        Equipe Paula Gell — Método Essência
      </p>
    </div>
  `;

  const adminHtml = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #2a2926; max-width: 560px;">
      <h2 style="margin-bottom: 8px;">${actionTitle}</h2>
      <p>Uma solicitação foi registrada no sistema de reservas:</p>
      <ul>
        <li><strong>Participante:</strong> ${payload.participantName}</li>
        <li><strong>E-mail:</strong> ${payload.participantEmail}</li>
        <li><strong>WhatsApp:</strong> ${payload.participantPhone}</li>
        <li><strong>Experiência / Curso:</strong> ${payload.courseName}</li>
        <li><strong>Data / Horário:</strong> ${scheduleText}</li>
        <li><strong>Valor:</strong> ${priceFormatted}</li>
        <li><strong>Observações:</strong> ${payload.notes?.trim() || "Nenhuma"}</li>
      </ul>
    </div>
  `;

  const results = await Promise.allSettled([
    resend.emails.send({
      from,
      to: [payload.participantEmail],
      subject: `Recebemos sua inscrição — ${payload.courseName}`,
      html: participantHtml,
    }),
    adminEmails.length > 0
      ? resend.emails.send({
          from,
          to: adminEmails,
          subject: `[Admin] ${actionTitle}: ${payload.participantName} — ${payload.courseName}`,
          html: adminHtml,
        })
      : Promise.resolve({ data: null, error: null }),
  ]);

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(`[Resend] Erro na chamada ${index}:`, result.reason);
    } else if (result.value && "error" in result.value && result.value.error) {
      console.error(`[Resend] API recusou envio ${index}:`, result.value.error);
    } else {
      console.log(`[Resend] Envio ${index} OK.`);
    }
  });
}