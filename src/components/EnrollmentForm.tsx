"use client";

import React, { useEffect, useMemo, useState } from "react";
import { submitEnrollment } from "@/app/actions/enroll";

export interface ScheduleItem {
  id: string;
  course_id: string;
  schedule_date: string;
  start_time: string | null;
  end_time: string | null;
  label: string | null;
  max_spots: number | null;
  is_available: boolean;
}

export interface CourseWithSchedules {
  id: string;
  name?: string;
  title?: string;
  description?: string | null;
  priceLabel?: string | null;
  course_schedules?: ScheduleItem[];
}

interface EnrollmentFormProps {
  courses: CourseWithSchedules[];
  selectedCourseId?: string;
}

function formatDatePtBr(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTimeShort(timeStr: string | null) {
  if (!timeStr) return "";
  return timeStr.slice(0, 5);
}

export function EnrollmentForm({
  courses,
  selectedCourseId,
}: EnrollmentFormProps) {
  const [courseId, setCourseId] = useState<string>(
    selectedCourseId || courses[0]?.id || ""
  );
  const [selectedDay, setSelectedDay] = useState<string>("");
  const [scheduleId, setScheduleId] = useState<string>("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    if (selectedCourseId) {
      setCourseId(selectedCourseId);
    }
  }, [selectedCourseId]);

  const activeCourse = useMemo(
    () => courses.find((c) => c.id === courseId) || null,
    [courses, courseId]
  );

  const activeCourseTitle = useMemo(() => {
    return (activeCourse?.name || activeCourse?.title || "Experiência").trim();
  }, [activeCourse]);

  const isBalanceamento = useMemo(() => {
    return activeCourseTitle.toLowerCase().includes("balanceamento");
  }, [activeCourseTitle]);

  const availableSchedules = useMemo(() => {
    const list = activeCourse?.course_schedules || [];
    return list
      .filter((s) => s.is_available !== false)
      .sort((a, b) => {
        const d = a.schedule_date.localeCompare(b.schedule_date);
        if (d !== 0) return d;
        return (a.start_time || "").localeCompare(b.start_time || "");
      });
  }, [activeCourse]);

  const availableDaysSet = useMemo(() => {
    return new Set(availableSchedules.map((s) => s.schedule_date));
  }, [availableSchedules]);

  const slotsForSelectedDay = useMemo(() => {
    if (!selectedDay) return [];
    return availableSchedules.filter((s) => s.schedule_date === selectedDay);
  }, [availableSchedules, selectedDay]);

  useEffect(() => {
    setSelectedDay("");
    setScheduleId("");
    setFeedback(null);

    if (!isBalanceamento && availableSchedules.length === 1) {
      setScheduleId(availableSchedules[0].id);
    }

    if (isBalanceamento && availableSchedules.length > 0) {
      const firstDate = availableSchedules[0].schedule_date;
      const [y, m] = firstDate.split("-").map(Number);
      setCurrentMonth(new Date(y, (m || 1) - 1, 1));
    }
  }, [courseId, isBalanceamento, availableSchedules]);

  const calendarCells = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ dayNumber: number | null; isoDate: string | null }> =
      [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ dayNumber: null, isoDate: null });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      cells.push({
        dayNumber: d,
        isoDate: `${year}-${mm}-${dd}`,
      });
    }

    return cells;
  }, [currentMonth]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setFeedback(null);

    if (!activeCourse) {
      setFeedback({
        type: "error",
        text: "Selecione uma experiência para continuar.",
      });
      return;
    }

    if (availableSchedules.length > 0 && !scheduleId) {
      setFeedback({
        type: "error",
        text: isBalanceamento
          ? "Escolha um dia e um horário disponível no calendário."
          : "Escolha uma das datas disponíveis para este curso.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitEnrollment({
        courseId: activeCourse.id,
        courseTitle: activeCourseTitle,
        scheduleId: scheduleId || null,
        fullName,
        email,
        phone,
        notes,
      });

      if (!res || !res.ok) {
        setFeedback({
          type: "error",
          text: res?.error || "Não foi possível enviar sua inscrição.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: res.message || "Solicitação enviada com sucesso!",
      });
      setFullName("");
      setEmail("");
      setPhone("");
      setNotes("");
      setScheduleId("");
      setSelectedDay("");
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error && err.message
            ? `Erro ao enviar: ${err.message}`
            : "A requisição demorou ou falhou no servidor. Tente novamente em instantes.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto mt-10 max-w-xl rounded-2xl border p-6 text-left sm:p-10 space-y-6"
      style={{
        backgroundColor: "var(--bg-page)",
        borderColor: "var(--border-subtle)",
      }}
    >
      {/* 1. Escolha da Experiência + Preço */}
      <div>
        <label
          className="block text-[11px] font-medium tracking-[0.18em] uppercase mb-2"
          style={{ color: "var(--ink-muted)" }}
        >
          Experiência ou Atendimento
        </label>
        <select
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          className="w-full rounded-xl border px-4 py-3 text-sm focus:outline-none"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
            color: "var(--ink-primary)",
          }}
        >
          {courses.map((course) => {
            const label = course.name || course.title || "Experiência";
            return (
              <option key={course.id} value={course.id}>
                {label}
              </option>
            );
          })}
        </select>

        {activeCourse?.priceLabel && (
          <div
            className="mt-3 flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <span style={{ color: "var(--ink-muted)" }}>Investimento</span>
            <span
              className="font-serif text-lg"
              style={{ color: "var(--ink-primary)" }}
            >
              {activeCourse.priceLabel}
            </span>
          </div>
        )}
      </div>

      {/* 2A. Se for CURSO: exibe datas disponíveis */}
      {!isBalanceamento && (
        <div>
          <label
            className="block text-[11px] font-medium tracking-[0.18em] uppercase mb-2"
            style={{ color: "var(--ink-muted)" }}
          >
            Datas disponíveis
          </label>

          {availableSchedules.length === 0 ? (
            <p
              className="text-sm italic"
              style={{ color: "var(--ink-muted)" }}
            >
              Novas datas serão divulgadas em breve. Você ainda pode enviar seu
              interesse abaixo.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {availableSchedules.map((item) => {
                const active = scheduleId === item.id;
                const timeText = item.start_time
                  ? `${formatTimeShort(item.start_time)}${
                      item.end_time ? ` às ${formatTimeShort(item.end_time)}` : ""
                    }`
                  : "";

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setScheduleId(item.id)}
                    className="rounded-xl border px-4 py-3 text-left transition"
                    style={{
                      backgroundColor: active
                        ? "var(--accent-olive)"
                        : "var(--bg-surface)",
                      borderColor: active
                        ? "var(--accent-olive)"
                        : "var(--border-subtle)",
                      color: active ? "#f7f4ee" : "var(--ink-primary)",
                    }}
                  >
                    <div className="text-sm font-medium">
                      {item.label || formatDatePtBr(item.schedule_date)}
                    </div>
                    <div className="text-xs mt-0.5 opacity-80">
                      {formatDatePtBr(item.schedule_date)}
                      {timeText ? ` · ${timeText}` : ""}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2B. Se for BALANCEAMENTO BIOENERGÉTICO: mini-calendário + horários */}
      {isBalanceamento && (
        <div
          className="space-y-4 rounded-xl border p-4 sm:p-5"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="text-xs font-medium tracking-[0.16em] uppercase"
              style={{ color: "var(--ink-primary)" }}
            >
              {currentMonth.toLocaleDateString("pt-BR", {
                month: "long",
                year: "numeric",
              })}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth(
                    new Date(
                      currentMonth.getFullYear(),
                      currentMonth.getMonth() - 1,
                      1
                    )
                  )
                }
                className="rounded-lg border px-2.5 py-1 text-xs"
                style={{
                  backgroundColor: "var(--bg-page)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--ink-primary)",
                }}
              >
                ←
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth(
                    new Date(
                      currentMonth.getFullYear(),
                      currentMonth.getMonth() + 1,
                      1
                    )
                  )
                }
                className="rounded-lg border px-2.5 py-1 text-xs"
                style={{
                  backgroundColor: "var(--bg-page)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--ink-primary)",
                }}
              >
                →
              </button>
            </div>
          </div>

          <div
            className="grid grid-cols-7 text-center text-[11px] uppercase tracking-wider"
            style={{ color: "var(--ink-muted)" }}
          >
            <span>Dom</span>
            <span>Seg</span>
            <span>Ter</span>
            <span>Qua</span>
            <span>Qui</span>
            <span>Sex</span>
            <span>Sáb</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {calendarCells.map((cell, idx) => {
              if (!cell.dayNumber || !cell.isoDate) {
                return <div key={`empty-${idx}`} className="h-9" />;
              }

              const hasSlots = availableDaysSet.has(cell.isoDate);
              const isSelectedDay = selectedDay === cell.isoDate;

              return (
                <button
                  key={cell.isoDate}
                  type="button"
                  disabled={!hasSlots}
                  onClick={() => {
                    setSelectedDay(cell.isoDate!);
                    setScheduleId("");
                  }}
                  className="h-9 rounded-lg text-sm transition"
                  style={{
                    backgroundColor: isSelectedDay
                      ? "var(--accent-olive)"
                      : hasSlots
                      ? "var(--bg-page)"
                      : "transparent",
                    color: isSelectedDay
                      ? "#f7f4ee"
                      : hasSlots
                      ? "var(--ink-primary)"
                      : "var(--ink-muted)",
                    border: hasSlots
                      ? "1px solid var(--accent-olive)"
                      : "1px solid transparent",
                    opacity: hasSlots || isSelectedDay ? 1 : 0.35,
                    cursor: hasSlots ? "pointer" : "not-allowed",
                    fontWeight: hasSlots || isSelectedDay ? 600 : 400,
                  }}
                >
                  {cell.dayNumber}
                </button>
              );
            })}
          </div>

          {selectedDay && (
            <div
              className="pt-3 border-t"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <p
                className="text-xs font-medium tracking-[0.14em] uppercase mb-2.5"
                style={{ color: "var(--ink-muted)" }}
              >
                Horários em {formatDatePtBr(selectedDay)}
              </p>
              <div className="flex flex-wrap gap-2">
                {slotsForSelectedDay.map((slot) => {
                  const active = scheduleId === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setScheduleId(slot.id)}
                      className="rounded-lg border px-3.5 py-2 text-xs font-medium transition"
                      style={{
                        backgroundColor: active
                          ? "var(--accent-olive)"
                          : "var(--bg-page)",
                        borderColor: active
                          ? "var(--accent-olive)"
                          : "var(--border-subtle)",
                        color: active ? "#f7f4ee" : "var(--ink-primary)",
                      }}
                    >
                      {formatTimeShort(slot.start_time) ||
                        slot.label ||
                        "Disponível"}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Nome e WhatsApp */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            className="block text-[11px] font-medium tracking-[0.18em] uppercase mb-2"
            style={{ color: "var(--ink-muted)" }}
          >
            Nome completo
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Seu nome"
            className="w-full rounded-xl border px-4 py-3 text-sm focus:outline-none"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--ink-primary)",
            }}
          />
        </div>

        <div>
          <label
            className="block text-[11px] font-medium tracking-[0.18em] uppercase mb-2"
            style={{ color: "var(--ink-muted)" }}
          >
            WhatsApp (com DDD)
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(21) 99999-9999"
            className="w-full rounded-xl border px-4 py-3 text-sm focus:outline-none"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--ink-primary)",
            }}
          />
        </div>
      </div>

      {/* 4. E-mail */}
      <div>
        <label
          className="block text-[11px] font-medium tracking-[0.18em] uppercase mb-2"
          style={{ color: "var(--ink-muted)" }}
        >
          E-mail
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@exemplo.com"
          className="w-full rounded-xl border px-4 py-3 text-sm focus:outline-none"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
            color: "var(--ink-primary)",
          }}
        />
      </div>

      {/* 5. O que a pessoa está precisando */}
      <div>
        <label
          className="block text-[11px] font-medium tracking-[0.18em] uppercase mb-2"
          style={{ color: "var(--ink-muted)" }}
        >
          O que você está precisando neste momento?
        </label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Compartilhe o que você busca, o que sente ou o que está precisando agora..."
          className="w-full rounded-xl border px-4 py-3 text-sm focus:outline-none"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
            color: "var(--ink-primary)",
          }}
        />
      </div>

      {feedback && (
        <div
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor:
              feedback.type === "success"
                ? "var(--accent-olive)"
                : "var(--accent-rose)",
            color: "var(--ink-primary)",
          }}
        >
          {feedback.text}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full px-7 py-3.5 text-xs font-medium tracking-[0.16em] uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
        style={{
          backgroundColor: "var(--accent-olive)",
          color: "#f7f4ee",
        }}
      >
        {submitting ? "Enviando..." : "Enviar solicitação"}
      </button>
    </form>
  );
}