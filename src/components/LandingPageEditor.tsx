"use client";

import React, { useState } from "react";
import { upsertLandingContent } from "@/app/actions/admin";
import {
  DEFAULT_LANDING_CONTENT,
  type CustomSectionBlock,
  type LandingPageContent,
} from "@/lib/landing-content";

interface LandingPageEditorProps {
  initialContent: LandingPageContent;
}

function createEmptyBlock(): CustomSectionBlock {
  return {
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `block-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tag: "Nova seção",
    title: "",
    body: "",
    image_url: "",
    cta_label: "",
    cta_href: "#inscricao",
  };
}

export function LandingPageEditor({ initialContent }: LandingPageEditorProps) {
  const [form, setForm] = useState<LandingPageContent>({
    ...DEFAULT_LANDING_CONTENT,
    ...initialContent,
    custom_blocks: Array.isArray(initialContent.custom_blocks)
      ? initialContent.custom_blocks
      : [],
  });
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

  function handleAddBlock() {
    setForm((prev) => ({
      ...prev,
      custom_blocks: [...(prev.custom_blocks || []), createEmptyBlock()],
    }));
    setFeedback(null);
  }

  function handleUpdateBlock<K extends keyof CustomSectionBlock>(
    blockId: string,
    field: K,
    value: CustomSectionBlock[K]
  ) {
    setForm((prev) => ({
      ...prev,
      custom_blocks: (prev.custom_blocks || []).map((block) =>
        block.id === blockId ? { ...block, [field]: value } : block
      ),
    }));
  }

  function handleMoveBlock(index: number, direction: "up" | "down") {
    setForm((prev) => {
      const list = [...(prev.custom_blocks || [])];
      const targetIndex = direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= list.length) return prev;
      const temp = list[index];
      list[index] = list[targetIndex];
      list[targetIndex] = temp;
      return { ...prev, custom_blocks: list };
    });
  }

  function handleRemoveBlock(blockId: string) {
    setForm((prev) => ({
      ...prev,
      custom_blocks: (prev.custom_blocks || []).filter(
        (block) => block.id !== blockId
      ),
    }));
    setFeedback(null);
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
    setForm({
      ...DEFAULT_LANDING_CONTENT,
      custom_blocks: [],
    });
    setFeedback(null);
  }

  const blocks = form.custom_blocks || [];

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
    >
      {/* Topo */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">
            Editar Página Inicial Inteira (Landing Page)
          </h2>
          <p className="text-sm text-stone-500">
            Edite todas as seções fixas, fotos, links e adicione ou remova
            blocos extras para{" "}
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

      {/* 1. Cabeçalho e Navegação */}
      <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50/50 p-4">
        <h3 className="text-sm font-semibold text-stone-800">
          1. Cabeçalho e Menu
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
          <div className="md:col-span-1">
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Marca / Logo
            </label>
            <input
              type="text"
              value={form.brand_name}
              onChange={(e) => handleChange("brand_name", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Link 1
            </label>
            <input
              type="text"
              value={form.nav_essencia_label}
              onChange={(e) =>
                handleChange("nav_essencia_label", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Link 2
            </label>
            <input
              type="text"
              value={form.nav_quem_sou_label}
              onChange={(e) => handleChange("nav_quem_sou_label", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Link 3
            </label>
            <input
              type="text"
              value={form.nav_experiencias_label}
              onChange={(e) =>
                handleChange("nav_experiencias_label", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Botão Menu
            </label>
            <input
              type="text"
              value={form.nav_inscricao_label}
              onChange={(e) =>
                handleChange("nav_inscricao_label", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>
      </div>

      {/* 2. Hero (Topo) */}
      <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50/50 p-4">
        <h3 className="text-sm font-semibold text-stone-800">
          2. Hero (Seção Inicial)
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Chamada superior (Eyebrow)
            </label>
            <input
              type="text"
              value={form.hero_eyebrow}
              onChange={(e) => handleChange("hero_eyebrow", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Título principal (Hero)
            </label>
            <input
              type="text"
              value={form.hero_title}
              onChange={(e) => handleChange("hero_title", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
            Subtítulo / Parágrafos iniciais (separe parágrafos com linha em
            branco)
          </label>
          <textarea
            rows={4}
            value={form.hero_subtitle}
            onChange={(e) => handleChange("hero_subtitle", e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Botão Principal
            </label>
            <input
              type="text"
              value={form.hero_primary_cta_label}
              onChange={(e) =>
                handleChange("hero_primary_cta_label", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Botão Secundário
            </label>
            <input
              type="text"
              value={form.hero_secondary_cta_label}
              onChange={(e) =>
                handleChange("hero_secondary_cta_label", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              URL da Foto Hero
            </label>
            <input
              type="text"
              value={form.hero_image_url}
              onChange={(e) => handleChange("hero_image_url", e.target.value)}
              placeholder="/hero-encontro.jpg ou https://..."
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Descrição acessibilidade (Alt)
            </label>
            <input
              type="text"
              value={form.hero_image_alt}
              onChange={(e) => handleChange("hero_image_alt", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>
      </div>

      {/* 3. Essência e Pilares */}
      <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50/50 p-4">
        <h3 className="text-sm font-semibold text-stone-800">
          3. Seção Essência e Pilares
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Subtítulo superior (Eyebrow)
            </label>
            <input
              type="text"
              value={form.essencia_eyebrow}
              onChange={(e) => handleChange("essencia_eyebrow", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Título da seção Essência
            </label>
            <input
              type="text"
              value={form.essencia_title}
              onChange={(e) => handleChange("essencia_title", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
            Citação em destaque
          </label>
          <input
            type="text"
            value={form.essencia_quote}
            onChange={(e) => handleChange("essencia_quote", e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
            Texto principal da seção Essência
          </label>
          <textarea
            rows={3}
            value={form.essencia_text}
            onChange={(e) => handleChange("essencia_text", e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Pilar 1 — Título
            </label>
            <input
              type="text"
              value={form.pillar_1_title}
              onChange={(e) => handleChange("pillar_1_title", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
            <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Pilar 1 — Texto
            </label>
            <textarea
              rows={5}
              value={form.pillar_1_text}
              onChange={(e) => handleChange("pillar_1_text", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Pilar 2 — Título
            </label>
            <input
              type="text"
              value={form.pillar_2_title}
              onChange={(e) => handleChange("pillar_2_title", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
            <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Pilar 2 — Texto
            </label>
            <textarea
              rows={5}
              value={form.pillar_2_text}
              onChange={(e) => handleChange("pillar_2_text", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>
      </div>

      {/* 4. Quem Sou */}
      <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50/50 p-4">
        <h3 className="text-sm font-semibold text-stone-800">
          4. Seção Quem Sou
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Subtítulo superior (Eyebrow)
            </label>
            <input
              type="text"
              value={form.quem_sou_eyebrow}
              onChange={(e) => handleChange("quem_sou_eyebrow", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Título da seção Quem Sou
            </label>
            <input
              type="text"
              value={form.quem_sou_title}
              onChange={(e) => handleChange("quem_sou_title", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
            Texto da seção Quem Sou
          </label>
          <textarea
            rows={4}
            value={form.quem_sou_text}
            onChange={(e) => handleChange("quem_sou_text", e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              URL da Foto Quem Sou
            </label>
            <input
              type="text"
              value={form.quem_sou_image_url}
              onChange={(e) =>
                handleChange("quem_sou_image_url", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Descrição acessibilidade (Alt)
            </label>
            <input
              type="text"
              value={form.quem_sou_image_alt}
              onChange={(e) =>
                handleChange("quem_sou_image_alt", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Despedida
            </label>
            <input
              type="text"
              value={form.quem_sou_signoff}
              onChange={(e) => handleChange("quem_sou_signoff", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Assinatura
            </label>
            <input
              type="text"
              value={form.quem_sou_signature}
              onChange={(e) =>
                handleChange("quem_sou_signature", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>
      </div>

      {/* 5. Blocos Extras Dinâmicos (Incluir / Reordenar / Excluir) */}
      <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-stone-800">
              5. Blocos Extras Dinâmicos ({blocks.length})
            </h3>
            <p className="text-xs text-stone-500">
              Adicione quantas seções extras quiser (depoimentos, dúvidas,
              avisos) ou remova blocos existentes.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddBlock}
            className="rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            + Incluir novo bloco
          </button>
        </div>

        {blocks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-stone-300 bg-white px-4 py-6 text-center text-xs text-stone-500">
            Nenhum bloco extra adicionado no momento. Clique em{" "}
            <strong>+ Incluir novo bloco</strong> para criar uma nova seção na
            página.
          </p>
        ) : (
          <div className="space-y-4">
            {blocks.map((block, index) => (
              <div
                key={block.id}
                className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                    Bloco #{index + 1}
                    {block.title ? ` — ${block.title}` : ""}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveBlock(index, "up")}
                      className="rounded border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50 disabled:opacity-40"
                    >
                      ↑ Subir
                    </button>
                    <button
                      type="button"
                      disabled={index === blocks.length - 1}
                      onClick={() => handleMoveBlock(index, "down")}
                      className="rounded border border-stone-300 px-2 py-1 text-xs text-stone-700 hover:bg-stone-50 disabled:opacity-40"
                    >
                      ↓ Descer
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveBlock(block.id)}
                      className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                    >
                      Excluir bloco
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                      Etiqueta / Tag
                    </label>
                    <input
                      type="text"
                      value={block.tag}
                      onChange={(e) =>
                        handleUpdateBlock(block.id, "tag", e.target.value)
                      }
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                      Título do bloco
                    </label>
                    <input
                      type="text"
                      value={block.title}
                      onChange={(e) =>
                        handleUpdateBlock(block.id, "title", e.target.value)
                      }
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                    Conteúdo / Texto
                  </label>
                  <textarea
                    rows={3}
                    value={block.body}
                    onChange={(e) =>
                      handleUpdateBlock(block.id, "body", e.target.value)
                    }
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                      URL da imagem (opcional)
                    </label>
                    <input
                      type="text"
                      value={block.image_url || ""}
                      onChange={(e) =>
                        handleUpdateBlock(
                          block.id,
                          "image_url",
                          e.target.value
                        )
                      }
                      placeholder="https://..."
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                      Texto do botão (opcional)
                    </label>
                    <input
                      type="text"
                      value={block.cta_label || ""}
                      onChange={(e) =>
                        handleUpdateBlock(
                          block.id,
                          "cta_label",
                          e.target.value
                        )
                      }
                      placeholder="Ex: Saiba mais"
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                      Link do botão (#ancora ou URL)
                    </label>
                    <input
                      type="text"
                      value={block.cta_href || ""}
                      onChange={(e) =>
                        handleUpdateBlock(block.id, "cta_href", e.target.value)
                      }
                      placeholder="#inscricao"
                      className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. Experiências, Inscrição e Rodapé */}
      <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50/50 p-4">
        <h3 className="text-sm font-semibold text-stone-800">
          6. Experiências, Inscrição e Rodapé
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Subtítulo Experiências
            </label>
            <input
              type="text"
              value={form.experiencias_eyebrow}
              onChange={(e) =>
                handleChange("experiencias_eyebrow", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Título Experiências
            </label>
            <input
              type="text"
              value={form.experiencias_title}
              onChange={(e) =>
                handleChange("experiencias_title", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Introdução de Experiências &amp; Jornadas
            </label>
            <textarea
              rows={2}
              value={form.experiencias_intro}
              onChange={(e) =>
                handleChange("experiencias_intro", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Descrição padrão (quando um curso não tiver descrição própria)
            </label>
            <textarea
              rows={2}
              value={form.default_course_description}
              onChange={(e) =>
                handleChange("default_course_description", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Subtítulo Inscrição
            </label>
            <input
              type="text"
              value={form.inscricao_eyebrow}
              onChange={(e) =>
                handleChange("inscricao_eyebrow", e.target.value)
              }
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Título Inscrição
            </label>
            <input
              type="text"
              value={form.inscricao_title}
              onChange={(e) => handleChange("inscricao_title", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
            Introdução da seção Inscrição
          </label>
          <textarea
            rows={2}
            value={form.inscricao_intro}
            onChange={(e) => handleChange("inscricao_intro", e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Texto do Rodapé
            </label>
            <input
              type="text"
              value={form.footer_text}
              onChange={(e) => handleChange("footer_text", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Arroba Instagram
            </label>
            <input
              type="text"
              value={form.instagram_handle}
              onChange={(e) => handleChange("instagram_handle", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              URL Instagram
            </label>
            <input
              type="text"
              value={form.instagram_url}
              onChange={(e) => handleChange("instagram_url", e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg px-4 py-2.5 text-sm font-medium ${
            feedback.type === "success"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border border-red-200 bg-red-50 text-red-800"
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