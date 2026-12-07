"use client";

import React, { useMemo, useState } from "react";
import {
  createAdminUser,
  createCourseSchedule,
  deleteEnrollment,
  logoutAdmin,
  toggleAdminUserStatus,
  toggleScheduleAvailability,
  updateEnrollmentStatus,
  upsertCourse,
  upsertLandingContent,
  type AdminRole,
} from "@/app/actions/admin";
import {
  DEFAULT_LANDING_CONTENT,
  type LandingPageContent,
} from "@/lib/landing-content";

export interface AdminEnrollmentItem {
  id: string;
  status: string;
  payment_status: string | null;
  agreed_price: number | null;
  notes: string | null;
  created_at: string;
  course_name: string;
  payment_link: string | null;
  participant_name: string;
  participant_email: string;
  participant_phone: string;
  schedule_date: string | null;
  start_time: string | null;
  end_time: string | null;
  schedule_label: string | null;
}

export interface AdminCourseOption {
  id: string;
  name: string;
  price: number | null;
  maximum_participants?: number | null;
  description: string | null;
  payment_link: string | null;
  image_url: string | null;
  is_active: boolean;
}

export interface AdminScheduleItem {
  id: string;
  course_id: string;
  course_name: string;
  schedule_date: string;
  start_time: string | null;
  end_time: string | null;
  label: string | null;
  is_available: boolean;
  maximum_participants?: number;
  confirmed_count?: number;
  pending_count?: number;
}

export interface AdminUserItem {
  id: string;
  username: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
}

interface AdminDashboardProps {
  adminUser?: string;
  adminRole?: AdminRole;
  adminUsers?: AdminUserItem[];
  enrollments: AdminEnrollmentItem[];
  courses: AdminCourseOption[];
  schedules: AdminScheduleItem[];
  landingContent?: LandingPageContent;
}

function formatDatePtBr(dateStr: string | null) {
  if (!dateStr) return "Sem data definida";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTimeShort(timeStr: string | null) {
  if (!timeStr) return "";
  return timeStr.slice(0, 5);
}

function formatBrl(value: number | null) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function buildWhatsAppUrl(item: AdminEnrollmentItem) {
  const digits = item.participant_phone.replace(/\D/g, "");
  const phoneWithCountry =
    digits.startsWith("55") && digits.length >= 12 ? digits : `55${digits}`;

  const firstName = item.participant_name.split(" ")[0] || item.participant_name;
  const isBalanceamento = item.course_name
    .toLowerCase()
    .includes("balanceamento");

  const datePart = item.schedule_date
    ? ` no dia ${formatDatePtBr(item.schedule_date)}${
        item.start_time ? ` às ${formatTimeShort(item.start_time)}` : ""
      }`
    : "";

  const paymentPart = item.payment_link
    ? `\n\nAqui está o link para concluir sua inscrição: ${item.payment_link}`
    : "\n\nVou te enviar agora as orientações e o link de pagamento para concluirmos sua inscrição.";

  const message = isBalanceamento
    ? `Olá, ${firstName}! Aqui é a Paula Gell. Recebi sua solicitação para o atendimento de Balanceamento Bioenergético${datePart} e está tudo confirmado por aqui. Nos vemos em breve!`
    : `Olá, ${firstName}! Aqui é a Paula Gell. Que alegria receber sua solicitação para "${item.course_name}"${datePart}! Sua vaga está pré-reservada.${paymentPart}`;

  return `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(message)}`;
}

export function AdminDashboard({
  adminUser,
  adminRole = "admin",
  adminUsers = [],
  enrollments,
  courses,
  schedules,
  landingContent = DEFAULT_LANDING_CONTENT,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<
    "enrollments" | "schedules" | "courses" | "landing" | "users"
  >("enrollments");
  const [statusFilter, setStatusFilter] = useState<string>("TODOS");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const canManageUsers = adminRole === "admin";

  // Conteúdo da página inicial
  const [heroTitle, setHeroTitle] = useState<string>(landingContent.hero_title);
  const [heroSubtitle, setHeroSubtitle] = useState<string>(
    landingContent.hero_subtitle
  );
  const [essenciaTitle, setEssenciaTitle] = useState<string>(
    landingContent.essencia_title
  );
  const [essenciaText, setEssenciaText] = useState<string>(
    landingContent.essencia_text
  );
  const [quemSouTitle, setQuemSouTitle] = useState<string>(
    landingContent.quem_sou_title
  );
  const [quemSouText, setQuemSouText] = useState<string>(
    landingContent.quem_sou_text
  );
  const [experienciasIntro, setExperienciasIntro] = useState<string>(
    landingContent.experiencias_intro
  );
  const [inscricaoIntro, setInscricaoIntro] = useState<string>(
    landingContent.inscricao_intro
  );
  const [defaultCourseDescription, setDefaultCourseDescription] =
    useState<string>(landingContent.default_course_description);
  const [savingLanding, setSavingLanding] = useState<boolean>(false);

  // Novo usuário admin/equipe
  const [newUsername, setNewUsername] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [newUserRole, setNewUserRole] = useState<AdminRole>("staff");
  const [creatingUser, setCreatingUser] = useState<boolean>(false);

  // Nova data/horário
  const [newCourseId, setNewCourseId] = useState<string>(courses[0]?.id || "");
  const [newDate, setNewDate] = useState<string>("");
  const [newStartTime, setNewStartTime] = useState<string>("");
  const [newEndTime, setNewEndTime] = useState<string>("");
  const [newLabel, setNewLabel] = useState<string>("");
  const [creatingSchedule, setCreatingSchedule] = useState(false);

  // Criar / editar curso
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseName, setCourseName] = useState<string>("");
  const [coursePrice, setCoursePrice] = useState<string>("");
  const [courseMaxParticipants, setCourseMaxParticipants] =
    useState<string>("20");
  const [courseDescription, setCourseDescription] = useState<string>("");
  const [coursePaymentLink, setCoursePaymentLink] = useState<string>("");
  const [courseImageUrl, setCourseImageUrl] = useState<string>("");
  const [courseIsActive, setCourseIsActive] = useState<boolean>(true);
  const [courseScheduleDate, setCourseScheduleDate] = useState<string>("");
  const [courseStartTime, setCourseStartTime] = useState<string>("");
  const [courseEndTime, setCourseEndTime] = useState<string>("");
  const [courseScheduleLabel, setCourseScheduleLabel] = useState<string>("");
  const [savingCourse, setSavingCourse] = useState(false);

  const filteredEnrollments = useMemo(() => {
    if (statusFilter === "TODOS") return enrollments;
    return enrollments.filter((e) => e.status === statusFilter);
  }, [enrollments, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: enrollments.length,
      pendente: enrollments.filter((e) => e.status === "PENDENTE").length,
      confirmada: enrollments.filter((e) => e.status === "CONFIRMADA").length,
    };
  }, [enrollments]);

  function startEditCourse(course: AdminCourseOption) {
    setEditingCourseId(course.id);
    setCourseName(course.name);
    setCoursePrice(course.price !== null ? String(course.price) : "");
    setCourseMaxParticipants(
      course.maximum_participants ? String(course.maximum_participants) : "20"
    );
    setCourseDescription(course.description || "");
    setCoursePaymentLink(course.payment_link || "");
    setCourseImageUrl(course.image_url || "");
    setCourseIsActive(course.is_active);
    setCourseScheduleDate("");
    setCourseStartTime("");
    setCourseEndTime("");
    setCourseScheduleLabel("");
    setBanner(null);
  }

  function resetCourseForm() {
    setEditingCourseId(null);
    setCourseName("");
    setCoursePrice("");
    setCourseMaxParticipants("20");
    setCourseDescription("");
    setCoursePaymentLink("");
    setCourseImageUrl("");
    setCourseIsActive(true);
    setCourseScheduleDate("");
    setCourseStartTime("");
    setCourseEndTime("");
    setCourseScheduleLabel("");
  }

  function handleImageFile(file: File | undefined) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setBanner("Selecione um arquivo de imagem (JPG, PNG, WEBP).");
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      setBanner("Escolha uma imagem de até 1,5 MB ou use uma URL.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCourseImageUrl(reader.result);
        setBanner(null);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveLandingContent(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    setSavingLanding(true);

    const res = await upsertLandingContent({
      ...DEFAULT_LANDING_CONTENT,
      hero_title: heroTitle,
      hero_subtitle: heroSubtitle,
      essencia_title: essenciaTitle,
      essencia_text: essenciaText,
      quem_sou_title: quemSouTitle,
      quem_sou_text: quemSouText,
      experiencias_intro: experienciasIntro,
      inscricao_intro: inscricaoIntro,
      default_course_description: defaultCourseDescription,
    });

    setSavingLanding(false);

    if (!res.ok) {
      setBanner(`Erro ao salvar textos do site: ${res.error}`);
      return;
    }

    setBanner("Textos da página inicial atualizados com sucesso!");
  }

  function handleRestoreLandingDefaults() {
    setHeroTitle(DEFAULT_LANDING_CONTENT.hero_title);
    setHeroSubtitle(DEFAULT_LANDING_CONTENT.hero_subtitle);
    setEssenciaTitle(DEFAULT_LANDING_CONTENT.essencia_title);
    setEssenciaText(DEFAULT_LANDING_CONTENT.essencia_text);
    setQuemSouTitle(DEFAULT_LANDING_CONTENT.quem_sou_title);
    setQuemSouText(DEFAULT_LANDING_CONTENT.quem_sou_text);
    setExperienciasIntro(DEFAULT_LANDING_CONTENT.experiencias_intro);
    setInscricaoIntro(DEFAULT_LANDING_CONTENT.inscricao_intro);
    setDefaultCourseDescription(
      DEFAULT_LANDING_CONTENT.default_course_description
    );
    setBanner(
      "Textos padrão carregados no formulário. Clique em Salvar alterações para publicar."
    );
  }

  async function handleCreateAdminUser(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    setCreatingUser(true);

    const res = await createAdminUser(newUsername, newPassword, newUserRole);
    setCreatingUser(false);

    if (!res.ok) {
      setBanner(`Erro ao criar usuário: ${res.error}`);
      return;
    }

    setNewUsername("");
    setNewPassword("");
    setNewUserRole("staff");
    setBanner("Novo usuário criado com sucesso!");
  }

  async function handleToggleUserStatus(userId: string, currentActive: boolean) {
    setBusyId(userId);
    setBanner(null);
    const res = await toggleAdminUserStatus(userId, !currentActive);
    setBusyId(null);

    if (!res.ok) {
      setBanner(`Erro: ${res.error}`);
    } else {
      setBanner("Status do usuário atualizado.");
    }
  }

  async function handleStatusChange(
    id: string,
    nextStatus: "PENDENTE" | "CONFIRMADA" | "CANCELADA" | "LISTA_ESPERA",
    paymentStatus?: string
  ) {
    setBusyId(id);
    setBanner(null);
    const res = await updateEnrollmentStatus(id, nextStatus, paymentStatus);
    setBusyId(null);

    if (!res.ok) {
      setBanner(`Erro: ${res.error}`);
    } else {
      setBanner(`Status atualizado para ${nextStatus}.`);
    }
  }

  async function handleDeleteEnrollment(id: string) {
    setBusyId(id);
    setBanner(null);

    const res = await deleteEnrollment(id);

    setBusyId(null);
    setConfirmDeleteId(null);

    if (!res.ok) {
      setBanner(`Erro ao excluir inscrição: ${res.error}`);
    } else {
      setBanner("Inscrição excluída com sucesso.");
    }
  }

  async function handleCreateSchedule(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    setCreatingSchedule(true);

    const res = await createCourseSchedule({
      courseId: newCourseId,
      scheduleDate: newDate,
      startTime: newStartTime,
      endTime: newEndTime,
      label: newLabel,
    });

    setCreatingSchedule(false);

    if (!res.ok) {
      setBanner(`Erro ao criar data: ${res.error}`);
      return;
    }

    setNewDate("");
    setNewStartTime("");
    setNewEndTime("");
    setNewLabel("");
    setBanner("Nova data/horário adicionada com sucesso!");
  }

  async function handleToggleAvailability(id: string, current: boolean) {
    setBusyId(id);
    const res = await toggleScheduleAvailability(id, !current);
    setBusyId(null);
    if (!res.ok) {
      setBanner(`Erro: ${res.error}`);
    }
  }

  async function handleSaveCourse(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    setSavingCourse(true);

    const parsedPrice =
      coursePrice.trim() === "" ? null : Number(coursePrice.replace(",", "."));
    const parsedMax = Number(courseMaxParticipants);

    const res = await upsertCourse({
      id: editingCourseId || undefined,
      name: courseName,
      price:
        parsedPrice !== null && !Number.isNaN(parsedPrice) ? parsedPrice : null,
      maximumParticipants:
        !Number.isNaN(parsedMax) && parsedMax > 0 ? parsedMax : 20,
      description: courseDescription,
      paymentLink: coursePaymentLink,
      imageUrl: courseImageUrl,
      isActive: courseIsActive,
      scheduleDate: editingCourseId ? undefined : courseScheduleDate,
      startTime: editingCourseId ? undefined : courseStartTime,
      endTime: editingCourseId ? undefined : courseEndTime,
      scheduleLabel: editingCourseId ? undefined : courseScheduleLabel,
    });

    setSavingCourse(false);

    if (!res.ok) {
      setBanner(`Erro ao salvar curso: ${res.error}`);
      return;
    }

    setBanner(
      editingCourseId
        ? "Curso atualizado com sucesso!"
        : courseScheduleDate
        ? "Nova experiência e data/horário cadastrados com sucesso!"
        : "Novo curso/experiência cadastrado com sucesso!"
    );
    resetCourseForm();
  }

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: "var(--bg-page)",
        color: "var(--ink-primary)",
      }}
    >
      <header
        className="border-b"
        style={{
          borderColor: "var(--border-subtle)",
          backgroundColor: "var(--bg-surface)",
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-10">
          <div>
            <p
              className="text-[10px] font-medium tracking-[0.2em] uppercase"
              style={{ color: "var(--accent-sage)" }}
            >
              Área Administrativa
            </p>
            <h1 className="font-serif text-2xl tracking-[0.12em] uppercase">
              PAULA GELL
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {adminUser && (
              <span
                className="hidden sm:inline text-[11px] uppercase tracking-[0.14em]"
                style={{ color: "var(--ink-muted)" }}
              >
                @{adminUser} · {canManageUsers ? "Admin" : "Equipe"}
              </span>
            )}
            <a
              href="/"
              className="text-xs tracking-[0.12em] uppercase underline underline-offset-4"
              style={{ color: "var(--ink-muted)" }}
            >
              Ver site
            </a>
            <form action={logoutAdmin}>
              <button
                type="submit"
                className="rounded-full border px-4 py-2 text-xs tracking-[0.12em] uppercase"
                style={{
                  borderColor: "var(--border-subtle)",
                  color: "var(--ink-primary)",
                }}
              >
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10 space-y-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div
            className="rounded-2xl border p-5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <p
              className="text-[11px] uppercase tracking-[0.16em]"
              style={{ color: "var(--ink-muted)" }}
            >
              Aguardando confirmação
            </p>
            <p className="mt-2 font-serif text-3xl">{counts.pendente}</p>
          </div>

          <div
            className="rounded-2xl border p-5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <p
              className="text-[11px] uppercase tracking-[0.16em]"
              style={{ color: "var(--ink-muted)" }}
            >
              Confirmadas
            </p>
            <p className="mt-2 font-serif text-3xl">{counts.confirmada}</p>
          </div>

          <div
            className="rounded-2xl border p-5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <p
              className="text-[11px] uppercase tracking-[0.16em]"
              style={{ color: "var(--ink-muted)" }}
            >
              Total de solicitações
            </p>
            <p className="mt-2 font-serif text-3xl">{counts.total}</p>
          </div>
        </div>

        <div
          className="flex flex-wrap gap-3 border-b pb-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <button
            type="button"
            onClick={() => setActiveTab("enrollments")}
            className="rounded-full px-5 py-2.5 text-xs font-medium tracking-[0.14em] uppercase transition"
            style={{
              backgroundColor:
                activeTab === "enrollments"
                  ? "var(--accent-olive)"
                  : "var(--bg-surface)",
              color:
                activeTab === "enrollments" ? "#f7f4ee" : "var(--ink-primary)",
            }}
          >
            Inscrições e Agendamentos
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("schedules")}
            className="rounded-full px-5 py-2.5 text-xs font-medium tracking-[0.14em] uppercase transition"
            style={{
              backgroundColor:
                activeTab === "schedules"
                  ? "var(--accent-olive)"
                  : "var(--bg-surface)",
              color:
                activeTab === "schedules" ? "#f7f4ee" : "var(--ink-primary)",
            }}
          >
            Agenda de Datas e Horários
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("courses")}
            className="rounded-full px-5 py-2.5 text-xs font-medium tracking-[0.14em] uppercase transition"
            style={{
              backgroundColor:
                activeTab === "courses"
                  ? "var(--accent-olive)"
                  : "var(--bg-surface)",
              color:
                activeTab === "courses" ? "#f7f4ee" : "var(--ink-primary)",
            }}
          >
            Cursos e Valores
          </button>

          {canManageUsers && (
            <button
              type="button"
              onClick={() => setActiveTab("landing")}
              className="rounded-full px-5 py-2.5 text-xs font-medium tracking-[0.14em] uppercase transition"
              style={{
                backgroundColor:
                  activeTab === "landing"
                    ? "var(--accent-olive)"
                    : "var(--bg-surface)",
                color:
                  activeTab === "landing" ? "#f7f4ee" : "var(--ink-primary)",
              }}
            >
              Página Inicial
            </button>
          )}

          {canManageUsers && (
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className="rounded-full px-5 py-2.5 text-xs font-medium tracking-[0.14em] uppercase transition"
              style={{
                backgroundColor:
                  activeTab === "users"
                    ? "var(--accent-olive)"
                    : "var(--bg-surface)",
                color:
                  activeTab === "users" ? "#f7f4ee" : "var(--ink-primary)",
              }}
            >
              Usuários
            </button>
          )}
        </div>

        {banner && (
          <div
            className="rounded-xl border px-4 py-3 text-sm"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--accent-olive)",
            }}
          >
            {banner}
          </div>
        )}

        {/* ABA 1: INSCRIÇÕES */}
        {activeTab === "enrollments" && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {["TODOS", "PENDENTE", "CONFIRMADA", "LISTA_ESPERA", "CANCELADA"].map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className="rounded-full border px-3.5 py-1.5 text-[11px] font-medium tracking-[0.12em] uppercase"
                    style={{
                      backgroundColor:
                        statusFilter === st
                          ? "var(--ink-primary)"
                          : "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color:
                        statusFilter === st ? "#f7f4ee" : "var(--ink-muted)",
                    }}
                  >
                    {st}
                  </button>
                )
              )}
            </div>

            {filteredEnrollments.length === 0 ? (
              <p
                className="py-10 font-serif text-xl italic"
                style={{ color: "var(--ink-muted)" }}
              >
                Nenhuma solicitação neste filtro.
              </p>
            ) : (
              <div className="space-y-4">
                {filteredEnrollments.map((item) => {
                  const isBusy = busyId === item.id;
                  const waUrl = buildWhatsAppUrl(item);

                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl border p-6 space-y-4"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className="rounded-full px-3 py-0.5 text-[10px] font-medium tracking-[0.14em] uppercase"
                              style={{
                                backgroundColor:
                                  item.status === "CONFIRMADA"
                                    ? "var(--accent-olive)"
                                    : "var(--bg-page)",
                                color:
                                  item.status === "CONFIRMADA"
                                    ? "#f7f4ee"
                                    : "var(--ink-primary)",
                                border: "1px solid var(--border-subtle)",
                              }}
                            >
                              {item.status}
                            </span>

                            <span
                              className="text-xs font-medium tracking-[0.12em] uppercase"
                              style={{ color: "var(--accent-sage)" }}
                            >
                              {item.course_name}
                            </span>
                          </div>

                          <h2 className="mt-2 font-serif text-2xl">
                            {item.participant_name}
                          </h2>

                          <p
                            className="mt-1 text-xs"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            {item.participant_phone} · {item.participant_email}
                          </p>
                        </div>

                        <div className="text-right text-sm">
                          <div className="font-medium">
                            {formatDatePtBr(item.schedule_date)}
                            {item.start_time
                              ? ` · ${formatTimeShort(item.start_time)}`
                              : ""}
                          </div>
                          {item.schedule_label && (
                            <div
                              className="text-xs"
                              style={{ color: "var(--ink-muted)" }}
                            >
                              {item.schedule_label}
                            </div>
                          )}
                          <div
                            className="mt-1 font-serif text-base"
                            style={{ color: "var(--ink-primary)" }}
                          >
                            {formatBrl(item.agreed_price)}
                          </div>
                        </div>
                      </div>

                      {item.notes && (
                        <div
                          className="rounded-xl border p-3.5 text-sm"
                          style={{
                            backgroundColor: "var(--bg-page)",
                            borderColor: "var(--border-subtle)",
                            color: "var(--ink-muted)",
                          }}
                        >
                          <span
                            className="block text-[10px] font-medium uppercase tracking-[0.14em] mb-1"
                            style={{ color: "var(--ink-primary)" }}
                          >
                            O que está precisando:
                          </span>
                          {item.notes}
                        </div>
                      )}

                      <div
                        className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(item.id, "CONFIRMADA")
                            }
                            className="rounded-full px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase disabled:opacity-50"
                            style={{
                              backgroundColor: "var(--accent-olive)",
                              color: "#f7f4ee",
                            }}
                          >
                            Confirmar
                          </button>

                          {item.payment_status === "pending" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleStatusChange(
                                  item.id,
                                  "CONFIRMADA",
                                  "paid"
                                )
                              }
                              className="rounded-full border px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase disabled:opacity-50"
                              style={{
                                backgroundColor: "var(--bg-page)",
                                borderColor: "var(--border-subtle)",
                              }}
                            >
                              Marcar como Pago
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(item.id, "LISTA_ESPERA")
                            }
                            className="rounded-full border px-3.5 py-2 text-xs tracking-[0.1em] uppercase disabled:opacity-50"
                            style={{
                              borderColor: "var(--border-subtle)",
                              color: "var(--ink-muted)",
                            }}
                          >
                            Lista de espera
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(item.id, "CANCELADA")
                            }
                            className="rounded-full border px-3.5 py-2 text-xs tracking-[0.1em] uppercase disabled:opacity-50"
                            style={{
                              borderColor: "var(--border-subtle)",
                              color: "var(--accent-rose)",
                            }}
                          >
                            Cancelar
                          </button>

                          {confirmDeleteId === item.id ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteEnrollment(item.id)}
                                className="rounded-full px-3.5 py-2 text-xs font-medium tracking-[0.1em] uppercase disabled:opacity-50"
                                style={{
                                  backgroundColor: "var(--accent-rose)",
                                  color: "#f7f4ee",
                                }}
                              >
                                {isBusy ? "Excluindo..." : "Confirmar exclusão"}
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-full border px-3 py-2 text-xs tracking-[0.1em] uppercase disabled:opacity-50"
                                style={{
                                  borderColor: "var(--border-subtle)",
                                  color: "var(--ink-muted)",
                                }}
                              >
                                Não excluir
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="rounded-full border px-3.5 py-2 text-xs tracking-[0.1em] uppercase disabled:opacity-50"
                              style={{
                                borderColor: "var(--border-subtle)",
                                color: "var(--accent-rose)",
                              }}
                            >
                              Excluir
                            </button>
                          )}
                        </div>

                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full border px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase transition hover:opacity-80"
                          style={{
                            backgroundColor: "var(--bg-page)",
                            borderColor: "var(--accent-olive)",
                            color: "var(--accent-olive)",
                          }}
                        >
                          Enviar WhatsApp ↗
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ABA 2: AGENDA DE DATAS E HORÁRIOS */}
        {activeTab === "schedules" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleCreateSchedule}
              className="lg:col-span-5 rounded-2xl border p-6 space-y-4 h-fit"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <h2 className="font-serif text-2xl">Adicionar data ou horário</h2>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Experiência / Atendimento
                </label>
                <select
                  value={newCourseId}
                  onChange={(e) => setNewCourseId(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Data
                </label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                    Início
                  </label>
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                    style={{
                      backgroundColor: "var(--bg-page)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                    Fim
                  </label>
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                    style={{
                      backgroundColor: "var(--bg-page)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Rótulo opcional (ex.: Turma de Janeiro)
                </label>
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Deixe vazio para atendimento individual"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={creatingSchedule}
                className="w-full rounded-full py-3 text-xs font-medium tracking-[0.14em] uppercase disabled:opacity-50"
                style={{
                  backgroundColor: "var(--accent-olive)",
                  color: "#f7f4ee",
                }}
              >
                {creatingSchedule ? "Salvando..." : "Adicionar à agenda"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-serif text-2xl mb-2">Datas cadastradas</h2>

              {schedules.map((sch) => (
                <div
                  key={sch.id}
                  className="rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div>
                    <p
                      className="text-xs font-medium uppercase tracking-[0.12em]"
                      style={{ color: "var(--accent-sage)" }}
                    >
                      {sch.course_name}
                    </p>
                    <p className="mt-1 font-serif text-xl">
                      {formatDatePtBr(sch.schedule_date)}
                      {sch.start_time
                        ? ` · ${formatTimeShort(sch.start_time)}`
                        : ""}
                      {sch.end_time ? ` às ${formatTimeShort(sch.end_time)}` : ""}
                    </p>
                    {sch.label && (
                      <p
                        className="text-xs mt-0.5"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {sch.label}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={busyId === sch.id}
                    onClick={() =>
                      handleToggleAvailability(sch.id, sch.is_available)
                    }
                    className="rounded-full border px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase disabled:opacity-50"
                    style={{
                      backgroundColor: sch.is_available
                        ? "var(--accent-olive)"
                        : "var(--bg-page)",
                      borderColor: "var(--border-subtle)",
                      color: sch.is_available ? "#f7f4ee" : "var(--ink-muted)",
                    }}
                  >
                    {sch.is_available ? "Disponível" : "Indisponível"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA 3: CURSOS E VALORES */}
        {activeTab === "courses" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveCourse}
              className="lg:col-span-5 rounded-2xl border p-6 space-y-4 h-fit"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-2xl">
                  {editingCourseId ? "Editar experiência" : "Nova experiência"}
                </h2>
                {editingCourseId && (
                  <button
                    type="button"
                    onClick={resetCourseForm}
                    className="text-xs underline"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Cancelar edição
                  </button>
                )}
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Nome
                </label>
                <input
                  type="text"
                  required
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                    Valor (R$)
                  </label>
                  <input
                    type="text"
                    value={coursePrice}
                    onChange={(e) => setCoursePrice(e.target.value)}
                    placeholder="Ex.: 500 ou vazio"
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                    style={{
                      backgroundColor: "var(--bg-page)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                    Máx. participantes
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={courseMaxParticipants}
                    onChange={(e) => setCourseMaxParticipants(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                    style={{
                      backgroundColor: "var(--bg-page)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Descrição
                </label>
                <textarea
                  rows={3}
                  value={courseDescription}
                  onChange={(e) => setCourseDescription(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Link de pagamento
                </label>
                <input
                  type="url"
                  value={coursePaymentLink}
                  onChange={(e) => setCoursePaymentLink(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Imagem (URL ou upload)
                </label>
                <input
                  type="text"
                  value={courseImageUrl}
                  onChange={(e) => setCourseImageUrl(e.target.value)}
                  placeholder="https://... ou faça upload abaixo"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm mb-2"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageFile(e.target.files?.[0])}
                  className="text-xs"
                />
              </div>

              {!editingCourseId && (
                <div
                  className="rounded-xl border p-4 space-y-3"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em]">
                    Primeira data opcional
                  </p>
                  <input
                    type="date"
                    value={courseScheduleDate}
                    onChange={(e) => setCourseScheduleDate(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="time"
                      value={courseStartTime}
                      onChange={(e) => setCourseStartTime(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    />
                    <input
                      type="time"
                      value={courseEndTime}
                      onChange={(e) => setCourseEndTime(e.target.value)}
                      className="w-full rounded-xl border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    />
                  </div>
                  <input
                    type="text"
                    value={courseScheduleLabel}
                    onChange={(e) => setCourseScheduleLabel(e.target.value)}
                    placeholder="Rótulo da data (opcional)"
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                </div>
              )}

              <label className="flex items-center gap-2 text-xs uppercase tracking-[0.12em]">
                <input
                  type="checkbox"
                  checked={courseIsActive}
                  onChange={(e) => setCourseIsActive(e.target.checked)}
                />
                Ativo no site
              </label>

              <button
                type="submit"
                disabled={savingCourse}
                className="w-full rounded-full py-3 text-xs font-medium tracking-[0.14em] uppercase disabled:opacity-50"
                style={{
                  backgroundColor: "var(--accent-olive)",
                  color: "#f7f4ee",
                }}
              >
                {savingCourse ? "Salvando..." : "Salvar experiência"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-serif text-2xl mb-2">
                Experiências cadastradas
              </h2>

              {courses.map((course) => (
                <div
                  key={course.id}
                  className="rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-xl">{course.name}</h3>
                      <span
                        className="rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em]"
                        style={{
                          borderColor: "var(--border-subtle)",
                          color: course.is_active
                            ? "var(--accent-olive)"
                            : "var(--ink-muted)",
                        }}
                      >
                        {course.is_active ? "Ativo" : "Inativo"}
                      </span>
                    </div>
                    <p className="text-sm mt-1">{formatBrl(course.price)}</p>
                    {course.description && (
                      <p
                        className="text-xs mt-1"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        {course.description}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => startEditCourse(course)}
                    className="rounded-full border px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase"
                    style={{
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    Editar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA 4: PÁGINA INICIAL */}
        {activeTab === "landing" && canManageUsers && (
          <form
            onSubmit={handleSaveLandingContent}
            className="rounded-2xl border p-6 sm:p-8 space-y-8"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5" style={{ borderColor: "var(--border-subtle)" }}>
              <div>
                <h2 className="font-serif text-2xl">
                  Textos da Página Inicial
                </h2>
                <p
                  className="mt-1 text-xs"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Separe parágrafos deixando uma linha em branco entre eles.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRestoreLandingDefaults}
                className="rounded-full border px-4 py-2 text-xs tracking-[0.12em] uppercase"
                style={{
                  borderColor: "var(--border-subtle)",
                  color: "var(--ink-muted)",
                }}
              >
                Carregar textos padrão
              </button>
            </div>

            {/* Bloco 1: Abertura / Hero */}
            <div className="space-y-4">
              <h3
                className="text-xs font-medium uppercase tracking-[0.16em]"
                style={{ color: "var(--accent-sage)" }}
              >
                1. Abertura (Topo)
              </h3>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Título principal
                </label>
                <input
                  type="text"
                  required
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Texto de abertura (o último parágrafo aparece em destaque)
                </label>
                <textarea
                  rows={8}
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>
            </div>

            {/* Bloco 2: Essência / Filosofia */}
            <div
              className="space-y-4 border-t pt-6"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <h3
                className="text-xs font-medium uppercase tracking-[0.16em]"
                style={{ color: "var(--accent-sage)" }}
              >
                2. Seção Essência / Filosofia
              </h3>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Título da seção Essência
                </label>
                <input
                  type="text"
                  required
                  value={essenciaTitle}
                  onChange={(e) => setEssenciaTitle(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Texto da filosofia (o último parágrafo aparece em destaque)
                </label>
                <textarea
                  rows={8}
                  value={essenciaText}
                  onChange={(e) => setEssenciaText(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>
            </div>

            {/* Bloco 3: Quem Sou */}
            <div
              className="space-y-4 border-t pt-6"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <h3
                className="text-xs font-medium uppercase tracking-[0.16em]"
                style={{ color: "var(--accent-sage)" }}
              >
                3. Seção Quem Sou
              </h3>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Título da seção Quem Sou
                </label>
                <input
                  type="text"
                  required
                  value={quemSouTitle}
                  onChange={(e) => setQuemSouTitle(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Biografia / Apresentação
                </label>
                <textarea
                  rows={8}
                  value={quemSouText}
                  onChange={(e) => setQuemSouText(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>
            </div>

            {/* Bloco 4: Experiências e Inscrição */}
            <div
              className="space-y-4 border-t pt-6"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <h3
                className="text-xs font-medium uppercase tracking-[0.16em]"
                style={{ color: "var(--accent-sage)" }}
              >
                4. Introduções de Experiências e Inscrição
              </h3>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Texto introdutório de Experiências &amp; Jornadas
                </label>
                <textarea
                  rows={2}
                  value={experienciasIntro}
                  onChange={(e) => setExperienciasIntro(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Descrição padrão (quando um curso não tiver descrição própria)
                </label>
                <input
                  type="text"
                  value={defaultCourseDescription}
                  onChange={(e) => setDefaultCourseDescription(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Texto introdutório da seção de Inscrição
                </label>
                <textarea
                  rows={2}
                  value={inscricaoIntro}
                  onChange={(e) => setInscricaoIntro(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingLanding}
                className="rounded-full px-8 py-3 text-xs font-medium tracking-[0.14em] uppercase disabled:opacity-50"
                style={{
                  backgroundColor: "var(--accent-olive)",
                  color: "#f7f4ee",
                }}
              >
                {savingLanding ? "Salvando..." : "Salvar alterações"}
              </button>
            </div>
          </form>
        )}

        {/* ABA 5: USUÁRIOS */}
        {activeTab === "users" && canManageUsers && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleCreateAdminUser}
              className="lg:col-span-5 rounded-2xl border p-6 space-y-4 h-fit"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <h2 className="font-serif text-2xl">Novo usuário</h2>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Usuário
                </label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Senha
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] mb-1.5">
                  Perfil
                </label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as AdminRole)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <option value="staff">Equipe</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={creatingUser}
                className="w-full rounded-full py-3 text-xs font-medium tracking-[0.14em] uppercase disabled:opacity-50"
                style={{
                  backgroundColor: "var(--accent-olive)",
                  color: "#f7f4ee",
                }}
              >
                {creatingUser ? "Criando..." : "Criar usuário"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-serif text-2xl mb-2">Usuários cadastrados</h2>

              {adminUsers.map((u) => (
                <div
                  key={u.id}
                  className="rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div>
                    <p className="font-medium text-sm">@{u.username}</p>
                    <p
                      className="text-xs uppercase tracking-[0.12em] mt-0.5"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      {u.role === "admin" ? "Admin" : "Equipe"} ·{" "}
                      {u.is_active ? "Ativo" : "Inativo"}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => handleToggleUserStatus(u.id, u.is_active)}
                    className="rounded-full border px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase disabled:opacity-50"
                    style={{
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {u.is_active ? "Desativar" : "Ativar"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}