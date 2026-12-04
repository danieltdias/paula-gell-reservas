"use client";

import React, { useState } from "react";
import { upsertLandingContent } from "@/app/actions/admin";
import {
  DEFAULT_LANDING_CONTENT,
  type LandingPageContent,
} from "@/lib/landing-content";

interface LandingPageEditorProps {
  initialContent: LandingPageContent;
}

export function LandingPageEditor({ initialContent }: LandingPageEditorProps) {
  const [form, setForm] = useState<LandingPageContent>(initialContent);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function handleChange<K extends keyof LandingPageContent>(
    field: K,
    value: LandingPageContent[K]
  ) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const res = await upsertLandingContent(form);
    setSaving(false);

    if (!res.ok) {
      setFeedback({
        type: "error",
        text: res.error || "Não foi possível salvar as alterações.",
      });
      return;
    }

    setFeedback({
      type: "success",
      text: "Página inicial atualizada e publicada com sucesso!",
    });
  }

  function handleResetDefaults() {
    setForm(DEFAULT_LANDING_CONTENT);
    setFeedback(null);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">
            Editar Página Inicial (Landing Page)
          </h2>
          <p className="text-sm text-stone-500">
            Alterações salvas aqui atualizam imediatamente os textos públicos em{" "}
            <span className="font-medium text-stone-700">/</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
        >
          Restaurar texto padrão
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1">
            Título principal (Hero)
          </label>
          <input
            type="text"
            value={form.hero_title}
            onChange={(e) => handleChange("hero_title", e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1">
            Subtítulo / chamada inicial
          </label>
          <input
            type="text"
            value={form.hero_subtitle}
            onChange={(e) => handleChange("hero_subtitle", e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1">
            Título da seção Essência
          </label>
          <input
            type="text"
            value={form.essencia_title}
            onChange={(e) => handleChange("essencia_title", e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1">
            Título da seção Quem Sou
          </label>
          <input
            type="text"
            value={form.quem_sou_title}
            onChange={(e) => handleChange("quem_sou_title", e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1">
          Texto da seção Essência
        </label>
        <textarea
          rows={3}
          value={form.essencia_text}
          onChange={(e) => handleChange("essencia_text", e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1">
          Texto da seção Quem Sou
        </label>
        <textarea
          rows={4}
          value={form.quem_sou_text}
          onChange={(e) => handleChange("quem_sou_text", e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1">
            Introdução de Experiências & Jornadas
          </label>
          <textarea
            rows={2}
            value={form.experiencias_intro}
            onChange={(e) => handleChange("experiencias_intro", e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1">
            Introdução da seção Inscrição
          </label>
          <textarea
            rows={2}
            value={form.inscricao_intro}
            onChange={(e) => handleChange("inscricao_intro", e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1">
          Descrição padrão (quando um curso não tiver descrição própria)
        </label>
        <input
          type="text"
          value={form.default_course_description}
          onChange={(e) =>
            handleChange("default_course_description", e.target.value)
          }
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
        />
      </div>

      {feedback && (
        <div
          className={`rounded-lg px-4 py-2.5 text-sm font-medium ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
        >
          {saving ? "Salvando..." : "Salvar página inicial"}
        </button>
      </div>
    </form>
  );
}