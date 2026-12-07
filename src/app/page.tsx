import { Suspense } from "react";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getLandingContent } from "@/app/actions/admin";
import {
  EnrollmentForm,
  type CourseWithSchedules,
  type ScheduleItem,
} from "@/components/EnrollmentForm";
import { SelectCourseButton } from "@/components/SelectCourseButton";

export const instant = false;

type CourseRow = Record<string, unknown>;

const DEFAULT_HERO_IMAGE = "/hero-encontro.jpg";
const DEFAULT_ABOUT_IMAGE = "/paula-quem-sou.jpeg";
const INSTAGRAM_URL =
  "https://www.instagram.com/paulagell?evlk=MWx6ZGloNHk4OTNwaQ==";
const FALLBACK_SUPABASE_URL = "https://tdxafnsnvvqmghlumazy.supabase.co";
const FALLBACK_SUPABASE_KEY =
  "sb_publishable_dgtNCqjTGfktdXanoMubOQ_AkuhsBb2";

const DEFAULT_COURSE_IMAGES = [
  "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=1200&q=80",
];

function cleanEnv(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "");
}

function getServerSupabase() {
  const envUrl = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const url = envUrl.startsWith("http") ? envUrl : FALLBACK_SUPABASE_URL;
  const key =
    cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY) ||
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    FALLBACK_SUPABASE_KEY;

  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function getText(row: CourseRow, keys: string[], fallback = ""): string {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return fallback;
}

function getNumberLabel(row: CourseRow, keys: string[]): string | null {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === "number" && !Number.isNaN(val) && val > 0) {
      return String(val);
    }
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

function formatPrice(row: CourseRow): string | null {
  if (typeof row.price === "number") {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(row.price);
  }
  if (typeof row.price_cents === "number") {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(row.price_cents / 100);
  }
  if (typeof row.price === "string" && row.price.trim().length > 0) {
    const numeric = Number(row.price.replace(",", "."));
    if (!Number.isNaN(numeric)) {
      return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
      }).format(numeric);
    }
    return row.price.trim();
  }
  return null;
}

function InstagramIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

async function CourseCatalog({
  defaultDescription,
}: {
  defaultDescription: string;
}) {
  let courses: unknown[] = [];
  let errorMessage: string | null = null;

  try {
    const supabase = getServerSupabase();
    const res = await supabase.from("courses").select("*");
    if (res.error) {
      errorMessage = res.error.message;
    } else if (Array.isArray(res.data)) {
      courses = res.data;
    }
  } catch (err) {
    errorMessage =
      err instanceof Error ? err.message : "Erro ao conectar ao banco.";
  }

  const courseList: CourseRow[] = (
    Array.isArray(courses) ? (courses as CourseRow[]) : []
  ).filter((c) => c.is_active !== false);

  if (errorMessage) {
    return (
      <div
        className="border-t pt-8"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <p
          className="text-sm font-medium"
          style={{ color: "var(--accent-olive)" }}
        >
          Não foi possível carregar as experiências agora.
        </p>
        <p className="mt-1 text-sm" style={{ color: "var(--ink-muted)" }}>
          {errorMessage}
        </p>
      </div>
    );
  }

  if (courseList.length === 0) {
    return (
      <div
        className="border-t py-14"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <p
          className="font-serif text-2xl font-normal italic"
          style={{ color: "var(--ink-muted)" }}
        >
          Novas experiências em preparação.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-16">
      {courseList.map((course, index) => {
        const id = getText(course, ["id"], String(index));
        const title = getText(
          course,
          ["name", "title", "course_name"],
          `Experiência ${index + 1}`
        );
        const description = getText(
          course,
          ["description", "summary", "subtitle"],
          defaultDescription
        );
        const status = getText(course, ["status", "state"], "");
        const priceLabel = formatPrice(course);
        const spotsLabel = getNumberLabel(course, [
          "maximum_participants",
          "max_participants",
          "spots",
        ]);
        const imageUrl = getText(
          course,
          ["image_url", "cover_url", "image"],
          DEFAULT_COURSE_IMAGES[index % DEFAULT_COURSE_IMAGES.length]
        );

        return (
          <article key={id} className="group flex flex-col">
            <div
              className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl"
              style={{ backgroundColor: "var(--bg-surface)" }}
            >
              <img
                src={imageUrl}
                alt={title}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
              />
              {status && (
                <span
                  className="absolute top-4 left-4 rounded-full px-3.5 py-1 text-[10px] font-medium tracking-[0.16em] uppercase"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    color: "var(--accent-olive)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  {status}
                </span>
              )}
            </div>

            <div className="mt-6 flex flex-1 flex-col justify-between">
              <div>
                <div className="flex items-baseline justify-between gap-4">
                  <span
                    className="text-[11px] font-medium tracking-[0.18em] uppercase"
                    style={{ color: "var(--accent-sage)" }}
                  >
                    Experiência
                  </span>
                  {priceLabel && (
                    <span
                      className="font-serif text-xl font-normal"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      {priceLabel}
                    </span>
                  )}
                </div>

                <h3
                  className="mt-2 font-serif text-3xl leading-snug font-normal tracking-tight sm:text-[2.15rem]"
                  style={{ color: "var(--ink-primary)" }}
                >
                  {title}
                </h3>

                <p
                  className="mt-3 text-sm leading-relaxed"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {description}
                </p>

                {spotsLabel && (
                  <p
                    className="mt-3 text-xs tracking-[0.06em]"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Grupo intimista · até {spotsLabel} participantes
                  </p>
                )}
              </div>

              <div
                className="mt-6 border-t pt-4 text-sm font-medium"
                style={{
                  borderColor: "var(--border-subtle)",
                  color: "var(--accent-olive)",
                }}
              >
                <SelectCourseButton
                  courseId={id}
                  label="Solicitar participação"
                />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

async function EnrollmentSection() {
  let courses: CourseRow[] = [];
  let schedules: ScheduleItem[] = [];

  try {
    const supabase = getServerSupabase();
    const [coursesRes, schedulesRes] = await Promise.all([
      supabase.from("courses").select("*"),
      supabase.from("course_schedules").select("*"),
    ]);

    if (Array.isArray(coursesRes.data)) {
      courses = coursesRes.data as CourseRow[];
    }
    if (Array.isArray(schedulesRes.data)) {
      schedules = schedulesRes.data as ScheduleItem[];
    }
  } catch {
    courses = [];
    schedules = [];
  }

  const courseList: CourseRow[] = courses.filter((c) => c.is_active !== false);
  const scheduleList: ScheduleItem[] = schedules;

  const options: CourseWithSchedules[] = courseList.map((course, index) => {
    const courseId = getText(course, ["id"], String(index));
    const courseSchedules = scheduleList.filter(
      (slot) => String(slot.course_id) === String(courseId)
    );

    return {
      id: courseId,
      name: getText(
        course,
        ["name", "title", "course_name"],
        `Experiência ${index + 1}`
      ),
      description: getText(course, ["description", "summary", "subtitle"], ""),
      priceLabel: formatPrice(course),
      course_schedules: courseSchedules,
    };
  });

  return <EnrollmentForm courses={options} />;
}

export default async function HomePage() {
  const content = await getLandingContent();

  const heroParagraphs = splitParagraphs(content.hero_subtitle);
  const essenciaParagraphs = splitParagraphs(content.essencia_text);
  const quemSouParagraphs = splitParagraphs(content.quem_sou_text);

  return (
    <div
      className="min-h-screen scroll-smooth"
      style={{
        backgroundColor: "var(--bg-page)",
        color: "var(--ink-primary)",
      }}
    >
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-md"
        style={{
          borderColor: "var(--border-subtle)",
          backgroundColor:
            "color-mix(in srgb, var(--bg-page) 92%, transparent)",
        }}
      >
        <div className="mx-auto max-w-6xl px-6 py-5 sm:px-10">
          <div className="relative flex items-center justify-between">
            <nav
              aria-label="Navegação principal esquerda"
              className="flex items-center gap-6 text-xs font-medium tracking-[0.14em] uppercase"
            >
              <a
                href="#essencia"
                className="hidden transition-opacity hover:opacity-70 md:inline"
                style={{ color: "var(--ink-muted)" }}
              >
                Essência
              </a>
              <a
                href="#quem-sou"
                className="hidden transition-opacity hover:opacity-70 md:inline"
                style={{ color: "var(--ink-muted)" }}
              >
                Quem sou
              </a>
            </nav>

            <a
              href="#topo"
              className="mx-auto font-serif text-2xl font-normal tracking-[0.16em] uppercase sm:text-3xl md:mx-0"
              style={{ color: "var(--ink-primary)" }}
            >
              PAULA GELL
            </a>

            <nav
              aria-label="Navegação principal direita"
              className="flex items-center gap-6 text-xs font-medium tracking-[0.14em] uppercase"
            >
              <a
                href="#experiencias"
                className="hidden transition-opacity hover:opacity-70 sm:inline"
                style={{ color: "var(--ink-muted)" }}
              >
                Experiências
              </a>
              <a
                href="#inscricao"
                className="rounded-full px-5 py-2.5 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: "var(--accent-olive)",
                  color: "#f7f4ee",
                }}
              >
                Inscrição
              </a>
            </nav>
          </div>
        </div>
      </header>

      <main id="topo">
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-28 sm:px-10 sm:pt-24 sm:pb-36">
          <div className="grid items-start gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <p
                className="text-[11px] font-medium tracking-[0.2em] uppercase"
                style={{ color: "var(--accent-rose)" }}
              >
                Espiritualidade contemporânea &amp; consciência
              </p>

              <h1
                className="mt-5 font-serif text-4xl leading-[1.12] font-normal tracking-tight sm:text-5xl"
                style={{ color: "var(--ink-primary)" }}
              >
                {content.hero_title}
              </h1>

              <div
                className="mt-7 max-w-lg space-y-4 text-base leading-relaxed"
                style={{ color: "var(--ink-muted)" }}
              >
                {heroParagraphs.map((paragraph, index) => {
                  const isLast =
                    heroParagraphs.length > 1 &&
                    index === heroParagraphs.length - 1;
                  return isLast ? (
                    <p
                      key={index}
                      className="font-serif text-lg italic"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      {paragraph}
                    </p>
                  ) : (
                    <p key={index}>{paragraph}</p>
                  );
                })}
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <a
                  href="#experiencias"
                  className="rounded-full px-7 py-3.5 text-xs font-medium tracking-[0.14em] uppercase transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: "var(--accent-olive)",
                    color: "#f7f4ee",
                  }}
                >
                  Conhecer experiências
                </a>
                <a
                  href="#inscricao"
                  className="rounded-full border px-6 py-3.5 text-xs font-medium tracking-[0.14em] uppercase transition-colors"
                  style={{
                    borderColor: "var(--border-subtle)",
                    color: "var(--ink-primary)",
                  }}
                >
                  Reservar vaga
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 lg:sticky lg:top-28">
              <div
                className="overflow-hidden rounded-2xl border p-3"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="aspect-[4/5] overflow-hidden rounded-xl">
                  <img
                    src={DEFAULT_HERO_IMAGE}
                    alt="Encontro coletivo intimista ao ar livre em jardim com luz natural"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="essencia"
          className="border-y"
          style={{
            borderColor: "var(--border-subtle)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          <div className="mx-auto max-w-6xl px-6 py-28 sm:px-10 sm:py-32">
            <div className="grid gap-14 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p
                  className="text-[11px] font-medium tracking-[0.2em] uppercase"
                  style={{ color: "var(--accent-sage)" }}
                >
                  Filosofia
                </p>
                <h2
                  className="mt-3 font-serif text-4xl leading-tight font-normal tracking-tight sm:text-5xl"
                  style={{ color: "var(--ink-primary)" }}
                >
                  {content.essencia_title}
                </h2>
              </div>

              <div className="space-y-8 lg:col-span-7">
                <p
                  className="font-serif text-2xl leading-relaxed font-normal italic sm:text-3xl"
                  style={{ color: "var(--ink-primary)" }}
                >
                  “A verdadeira transformação acontece quando o ritmo desacelera
                  e a consciência encontra espaço para se sustentar.”
                </p>

                <div
                  className="space-y-5 text-base leading-relaxed"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {essenciaParagraphs.map((paragraph, index) => {
                    const isLast =
                      essenciaParagraphs.length > 1 &&
                      index === essenciaParagraphs.length - 1;
                    return isLast ? (
                      <p
                        key={index}
                        className="font-serif text-xl italic"
                        style={{ color: "var(--ink-primary)" }}
                      >
                        {paragraph}
                      </p>
                    ) : (
                      <p key={index}>{paragraph}</p>
                    );
                  })}
                </div>

                <div
                  className="grid gap-10 border-t pt-8 sm:grid-cols-2"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <h3
                      className="font-serif text-2xl font-normal"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      Escuta e profundidade
                    </h3>
                    <div
                      className="mt-3 space-y-3 text-sm leading-relaxed"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      <p>
                        Acredito que todo processo de transformação começa com a
                        capacidade de escutar verdadeiramente. Escutar a si
                        mesmo, reconhecer emoções, compreender padrões e acolher
                        questões que muitas vezes permanecem silenciadas.
                      </p>
                      <p>
                        Meu trabalho valoriza a reflexão genuína, respeitando a
                        história, a individualidade e o tempo de cada pessoa.
                        Não acredito em respostas prontas ou mudanças
                        superficiais, mas em experiências que convidam a olhar
                        para dentro com sensibilidade, consciência e
                        profundidade.
                      </p>
                      <p>
                        Porque transformar-se exige mais do que pressa: exige
                        presença, disponibilidade e disposição para se conhecer.
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3
                      className="font-serif text-2xl font-normal"
                      style={{ color: "var(--ink-primary)" }}
                    >
                      Acolhimento com medida
                    </h3>
                    <div
                      className="mt-3 space-y-3 text-sm leading-relaxed"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      <p>
                        Acredito que cada pessoa merece ser acolhida em sua
                        singularidade, com respeito à sua história, às suas
                        necessidades e ao seu próprio tempo.
                      </p>
                      <p>
                        Por isso, valorizo encontros conduzidos com presença,
                        sensibilidade e atenção aos detalhes. Cada experiência é
                        pensada para proporcionar um ambiente de confiança,
                        conforto e tranquilidade, no qual cada pessoa possa se
                        sentir à vontade para viver seu próprio processo.
                      </p>
                      <p>
                        Acolher, para mim, é estar presente com cuidado e
                        respeito, sem julgamentos, sem excessos e sem impor
                        caminhos. É reconhecer que cada jornada é única e merece
                        ser conduzida com delicadeza e intenção.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="quem-sou"
          className="mx-auto max-w-6xl px-6 py-28 sm:px-10 sm:py-32"
        >
          <div className="grid items-start gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <div
                className="overflow-hidden rounded-2xl border p-3"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="aspect-[4/5] overflow-hidden rounded-xl">
                  <img
                    src={DEFAULT_ABOUT_IMAGE}
                    alt="Paula Gell sorrindo ao ar livre com paisagem de montanha"
                    className="h-full w-full object-cover object-[50%_75%]"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p
                className="text-[11px] font-medium tracking-[0.2em] uppercase"
                style={{ color: "var(--accent-sage)" }}
              >
                Quem sou
              </p>

              <h2
                className="mt-3 font-serif text-4xl leading-tight font-normal tracking-tight sm:text-5xl"
                style={{ color: "var(--ink-primary)" }}
              >
                {content.quem_sou_title}
              </h2>

              <div
                className="mt-7 space-y-5 text-base leading-relaxed"
                style={{ color: "var(--ink-muted)" }}
              >
                {quemSouParagraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}

                <div
                  className="border-t pt-6"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <p
                    className="font-serif text-xl italic"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    Com carinho,
                  </p>
                  <p
                    className="mt-1 font-serif text-2xl font-normal tracking-[0.12em] uppercase"
                    style={{ color: "var(--ink-primary)" }}
                  >
                    Paula Gell
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="experiencias"
          className="border-t"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="mx-auto max-w-6xl px-6 py-28 sm:px-10 sm:py-32">
            <div className="mb-16 max-w-2xl">
              <p
                className="text-[11px] font-medium tracking-[0.2em] uppercase"
                style={{ color: "var(--accent-sage)" }}
              >
                Experiências &amp; jornadas
              </p>
              <h2
                className="mt-3 font-serif text-4xl leading-tight font-normal tracking-tight sm:text-5xl"
                style={{ color: "var(--ink-primary)" }}
              >
                Percursos desenhados para o seu momento
              </h2>
              {content.experiencias_intro && (
                <p
                  className="mt-4 text-base leading-relaxed"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {content.experiencias_intro}
                </p>
              )}
            </div>

            <Suspense
              fallback={
                <div
                  className="border-t py-10 font-serif text-xl italic"
                  style={{
                    borderColor: "var(--border-subtle)",
                    color: "var(--ink-muted)",
                  }}
                >
                  Preparando as experiências...
                </div>
              }
            >
              <CourseCatalog
                defaultDescription={content.default_course_description}
              />
            </Suspense>
          </div>
        </section>

        <section
          id="inscricao"
          className="border-t"
          style={{
            borderColor: "var(--border-subtle)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          <div className="mx-auto max-w-3xl px-6 py-28 text-center sm:px-10 sm:py-32">
            <p
              className="text-[11px] font-medium tracking-[0.2em] uppercase"
              style={{ color: "var(--accent-rose)" }}
            >
              Participação
            </p>
            <h2
              className="mt-3 font-serif text-4xl leading-tight font-normal tracking-tight sm:text-5xl"
              style={{ color: "var(--ink-primary)" }}
            >
              Solicite seu lugar na próxima experiência
            </h2>
            {content.inscricao_intro && (
              <p
                className="mx-auto mt-4 max-w-lg text-base leading-relaxed"
                style={{ color: "var(--ink-muted)" }}
              >
                {content.inscricao_intro}
              </p>
            )}

            <Suspense
              fallback={
                <div
                  className="mx-auto mt-10 max-w-xl py-8 font-serif text-lg italic"
                  style={{ color: "var(--ink-muted)" }}
                >
                  Carregando formulário...
                </div>
              }
            >
              <EnrollmentSection />
            </Suspense>
          </div>
        </section>
      </main>

      <footer
        className="border-t"
        style={{
          borderColor: "var(--border-subtle)",
          backgroundColor: "var(--bg-page)",
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-10 text-xs sm:flex-row sm:px-10">
          <p style={{ color: "var(--ink-muted)" }}>
            PAULA GELL · Espiritualidade contemporânea &amp; consciência
          </p>

          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 transition-opacity hover:opacity-70"
            style={{ color: "var(--ink-primary)" }}
          >
            <InstagramIcon />
            <span>@paulagell</span>
          </a>
        </div>
      </footer>
    </div>
  );
}