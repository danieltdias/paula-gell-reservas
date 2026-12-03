import { Suspense } from 'react'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import {
  EnrollmentForm,
  type CourseWithSchedules,
  type ScheduleItem,
} from '@/components/EnrollmentForm'
import { SelectCourseButton } from '@/components/SelectCourseButton'

type CourseRow = Record<string, unknown>

const DEFAULT_HERO_IMAGE = '/hero-encontro.jpg'
const DEFAULT_ABOUT_IMAGE = '/paula-quem-sou.jpeg'
const INSTAGRAM_URL =
  'https://www.instagram.com/paulagell?evlk=MWx6ZGloNHk4OTNwaQ=='
const FALLBACK_SUPABASE_URL = 'https://tdxafnsnvvqmghlumazy.supabase.co'
const FALLBACK_SUPABASE_KEY =
  'sb_publishable_dgtNCqjTGfktdXanoMubOQ_AkuhsBb2'

const DEFAULT_COURSE_IMAGES = [
  'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=1200&q=80',
]

function cleanEnv(value: string | undefined): string {
  if (!value) return ''
  return value.trim().replace(/^["']|["']$/g, '')
}

function getServerSupabase() {
  const envUrl = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const url = envUrl.startsWith('http') ? envUrl : FALLBACK_SUPABASE_URL
  const key =
    cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY) ||
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    FALLBACK_SUPABASE_KEY

  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function getText(row: CourseRow, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const val = row[key]
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim()
    }
  }
  return fallback
}

function getNumberLabel(row: CourseRow, keys: string[]): string | null {
  for (const key of keys) {
    const val = row[key]
    if (typeof val === 'number' && !Number.isNaN(val) && val > 0) {
      return String(val)
    }
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim()
    }
  }
  return null
}

function formatPrice(row: CourseRow): string | null {
  if (typeof row.price === 'number') {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(row.price)
  }
  if (typeof row.price_cents === 'number') {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(row.price_cents / 100)
  }
  if (typeof row.price === 'string' && row.price.trim().length > 0) {
    const numeric = Number(row.price.replace(',', '.'))
    if (!Number.isNaN(numeric)) {
      return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(numeric)
    }
    return row.price.trim()
  }
  return null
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
  )
}

async function CourseCatalog() {
  let courses: unknown[] = []
  let errorMessage: string | null = null

  try {
    const supabase = getServerSupabase()
    const res = await supabase.from('courses').select('*')
    if (res.error) {
      errorMessage = res.error.message
    } else if (Array.isArray(res.data)) {
      courses = res.data
    }
  } catch (err) {
    errorMessage =
      err instanceof Error ? err.message : 'Erro ao conectar ao banco.'
  }

  const courseList: CourseRow[] = (
    Array.isArray(courses) ? (courses as CourseRow[]) : []
  ).filter((c) => c.is_active !== false)

  if (errorMessage) {
    return (
      <div
        className="border-t pt-8"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <p
          className="text-sm font-medium"
          style={{ color: 'var(--accent-olive)' }}
        >
          Não foi possível carregar as experiências agora.
        </p>
        <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
          {errorMessage}
        </p>
      </div>
    )
  }

  if (courseList.length === 0) {
    return (
      <div
        className="border-t py-14"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <p
          className="font-serif text-2xl font-normal italic"
          style={{ color: 'var(--ink-muted)' }}
        >
          Novas experiências em preparação.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-16">
      {courseList.map((course, index) => {
        const id = getText(course, ['id'], String(index))
        const title = getText(
          course,
          ['name', 'title', 'course_name'],
          `Experiência ${index + 1}`
        )
        const description = getText(
          course,
          ['description', 'summary', 'subtitle'],
          '[Seu texto aqui] Narrativa autoral da experiência, propondo pausa, escuta e transformação consciente.'
        )
        const status = getText(course, ['status', 'state'], '')
        const priceLabel = formatPrice(course)
        const spotsLabel = getNumberLabel(course, [
          'maximum_participants',
          'max_participants',
          'spots',
        ])
        const imageUrl = getText(
          course,
          ['image_url', 'cover_url', 'image'],
          DEFAULT_COURSE_IMAGES[index % DEFAULT_COURSE_IMAGES.length]
        )

        return (
          <article key={id} className="group flex flex-col">
            <div
              className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl"
              style={{ backgroundColor: 'var(--bg-surface)' }}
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
                    backgroundColor: 'var(--bg-page)',
                    color: 'var(--accent-olive)',
                    border: '1px solid var(--border-subtle)',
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
                    style={{ color: 'var(--accent-sage)' }}
                  >
                    Experiência
                  </span>
                  {priceLabel && (
                    <span
                      className="font-serif text-xl font-normal"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {priceLabel}
                    </span>
                  )}
                </div>

                <h3
                  className="mt-2 font-serif text-3xl leading-snug font-normal tracking-tight sm:text-[2.15rem]"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {title}
                </h3>

                <p
                  className="mt-3 text-sm leading-relaxed"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {description}
                </p>

                {spotsLabel && (
                  <p
                    className="mt-3 text-xs tracking-[0.06em]"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    Grupo intimista · até {spotsLabel} participantes
                  </p>
                )}
              </div>

              <div
                className="mt-6 border-t pt-4 text-sm font-medium"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-olive)',
                }}
              >
                <SelectCourseButton
                  courseId={id}
                  label="Solicitar participação"
                />
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

async function EnrollmentSection() {
  let courses: CourseRow[] = []
  let schedules: ScheduleItem[] = []

  try {
    const supabase = getServerSupabase()
    const [coursesRes, schedulesRes] = await Promise.all([
      supabase.from('courses').select('*'),
      supabase.from('course_schedules').select('*'),
    ])

    if (Array.isArray(coursesRes.data)) {
      courses = coursesRes.data as CourseRow[]
    }
    if (Array.isArray(schedulesRes.data)) {
      schedules = schedulesRes.data as ScheduleItem[]
    }
  } catch {
    courses = []
    schedules = []
  }

  const courseList: CourseRow[] = courses.filter((c) => c.is_active !== false)
  const scheduleList: ScheduleItem[] = schedules

  const options: CourseWithSchedules[] = courseList.map((course, index) => {
    const courseId = getText(course, ['id'], String(index))
    const courseSchedules = scheduleList.filter(
      (slot) => String(slot.course_id) === String(courseId)
    )

    return {
      id: courseId,
      name: getText(
        course,
        ['name', 'title', 'course_name'],
        `Experiência ${index + 1}`
      ),
      description: getText(course, ['description', 'summary', 'subtitle'], ''),
      priceLabel: formatPrice(course),
      course_schedules: courseSchedules,
    }
  })

  return <EnrollmentForm courses={options} />
}

export default function HomePage() {
  return (
    <div
      className="min-h-screen scroll-smooth"
      style={{
        backgroundColor: 'var(--bg-page)',
        color: 'var(--ink-primary)',
      }}
    >
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-md"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'color-mix(in srgb, var(--bg-page) 92%, transparent)',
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
                style={{ color: 'var(--ink-muted)' }}
              >
                Essência
              </a>
              <a
                href="#quem-sou"
                className="hidden transition-opacity hover:opacity-70 md:inline"
                style={{ color: 'var(--ink-muted)' }}
              >
                Quem sou
              </a>
            </nav>

            <a
              href="#topo"
              className="mx-auto font-serif text-2xl font-normal tracking-[0.16em] uppercase sm:text-3xl md:mx-0"
              style={{ color: 'var(--ink-primary)' }}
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
                style={{ color: 'var(--ink-muted)' }}
              >
                Experiências
              </a>
              <a
                href="#inscricao"
                className="rounded-full px-5 py-2.5 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-olive)',
                  color: '#f7f4ee',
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
                style={{ color: 'var(--accent-rose)' }}
              >
                Espiritualidade contemporânea &amp; consciência
              </p>

              <h1
                className="mt-5 font-serif text-4xl leading-[1.12] font-normal tracking-tight sm:text-5xl"
                style={{ color: 'var(--ink-primary)' }}
              >
                Um olhar mais profundo sobre quem somos e sobre a maneira como
                vivemos.
              </h1>

              <div
                className="mt-7 max-w-lg space-y-4 text-base leading-relaxed"
                style={{ color: 'var(--ink-muted)' }}
              >
                <p>
                  Acredito que a espiritualidade não precisa estar distante da
                  vida cotidiana. Ela se revela na capacidade de estar presente,
                  na qualidade das nossas escolhas, na maneira como nos
                  relacionamos e na consciência que desenvolvemos sobre nós
                  mesmos.
                </p>

                <p>
                  É a partir dessa compreensão que nasce minha visão sobre o
                  desenvolvimento humano: uma integração entre autoconhecimento,
                  sensibilidade, consciência e conhecimento, que nos convida a
                  compreender nossas experiências, reconhecer padrões e ampliar
                  nossa percepção sobre a vida.
                </p>

                <p>
                  Meu trabalho propõe um espaço de reflexão e descoberta, onde
                  profundidade e simplicidade caminham juntas. Um lugar em que a
                  escuta respeita a individualidade, as experiências despertam
                  novas perspectivas e o conhecimento encontra significado na
                  vivência.
                </p>

                <p>
                  Não se trata de buscar uma versão ideal de nós mesmos, mas de
                  desenvolver uma relação mais consciente e verdadeira com quem
                  somos. Sem excessos, fórmulas prontas ou promessas imediatas.
                  Com presença, clareza e respeito à singularidade de cada
                  jornada.
                </p>

                <p>
                  Porque acredito que as transformações mais significativas não
                  acontecem apenas nos momentos extraordinários, mas na maneira
                  como passamos a viver o cotidiano.
                </p>

                <p
                  className="font-serif text-lg italic"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  Uma espiritualidade que se integra à vida. Uma consciência que
                  transforma o olhar. Um desenvolvimento que respeita a essência
                  de cada pessoa.
                </p>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <a
                  href="#experiencias"
                  className="rounded-full px-7 py-3.5 text-xs font-medium tracking-[0.14em] uppercase transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-olive)',
                    color: '#f7f4ee',
                  }}
                >
                  Conhecer experiências
                </a>
                <a
                  href="#inscricao"
                  className="rounded-full border px-6 py-3.5 text-xs font-medium tracking-[0.14em] uppercase transition-colors"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--ink-primary)',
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
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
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
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="mx-auto max-w-6xl px-6 py-28 sm:px-10 sm:py-32">
            <div className="grid gap-14 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p
                  className="text-[11px] font-medium tracking-[0.2em] uppercase"
                  style={{ color: 'var(--accent-sage)' }}
                >
                  Filosofia
                </p>
                <h2
                  className="mt-3 font-serif text-4xl leading-tight font-normal tracking-tight sm:text-5xl"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  Espiritualidade com sensibilidade, consciência e propósito.
                </h2>
              </div>

              <div className="space-y-8 lg:col-span-7">
                <p
                  className="font-serif text-2xl leading-relaxed font-normal italic sm:text-3xl"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  “A verdadeira transformação acontece quando o ritmo desacelera
                  e a consciência encontra espaço para se sustentar.”
                </p>

                <div
                  className="space-y-5 text-base leading-relaxed"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <p>
                    Acredito em uma espiritualidade que se conecta com a vida
                    real. Que não exige afastamento do mundo, mas nos convida a
                    viver nele com mais presença, consciência e sensibilidade.
                  </p>

                  <p>
                    Para mim, espiritualidade é também a capacidade de olhar para
                    dentro, reconhecer nossas emoções, compreender nossos
                    padrões e desenvolver uma relação mais profunda e verdadeira
                    com nós mesmos.
                  </p>

                  <p>
                    É nesse encontro entre espiritualidade, autoconhecimento e
                    desenvolvimento humano que encontro o sentido do meu
                    trabalho.
                  </p>

                  <p>
                    Minha visão une sensibilidade e clareza, respeitando a
                    individualidade de cada pessoa e valorizando experiências que
                    façam sentido para além de um momento específico. Afinal,
                    acredito que uma vivência verdadeiramente transformadora não
                    termina quando acaba um encontro: ela continua presente nas
                    escolhas, nas relações, nos pensamentos e nas pequenas
                    atitudes do cotidiano.
                  </p>

                  <p>
                    Não acredito em excessos, fórmulas universais ou respostas
                    prontas. Acredito em caminhos possíveis, construídos com
                    consciência, respeito e autenticidade.
                  </p>

                  <p>
                    Meu propósito é criar experiências que despertem novas
                    percepções, ampliem o olhar sobre a vida e nos aproximem
                    daquilo que realmente importa.
                  </p>

                  <p
                    className="font-serif text-xl italic"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    Uma espiritualidade que se vive, uma consciência que se
                    amplia e uma transformação que se manifesta na vida.
                  </p>
                </div>

                <div
                  className="grid gap-10 border-t pt-8 sm:grid-cols-2"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div>
                    <h3
                      className="font-serif text-2xl font-normal"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      Escuta e profundidade
                    </h3>
                    <div
                      className="mt-3 space-y-3 text-sm leading-relaxed"
                      style={{ color: 'var(--ink-muted)' }}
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
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      Acolhimento com medida
                    </h3>
                    <div
                      className="mt-3 space-y-3 text-sm leading-relaxed"
                      style={{ color: 'var(--ink-muted)' }}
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
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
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
                style={{ color: 'var(--accent-sage)' }}
              >
                Quem sou
              </p>

              <h2
                className="mt-3 font-serif text-4xl leading-tight font-normal tracking-tight sm:text-5xl"
                style={{ color: 'var(--ink-primary)' }}
              >
                Um convite ao autoconhecimento e à descoberta da sua essência.
              </h2>

              <div
                className="mt-7 space-y-5 text-base leading-relaxed"
                style={{ color: 'var(--ink-muted)' }}
              >
                <p>
                  Acredito que o desenvolvimento humano começa quando nos
                  permitimos olhar para dentro, ampliar nossa consciência e
                  compreender com mais profundidade quem somos.
                </p>

                <p>
                  Meu interesse pelo universo humano nasceu da busca por
                  compreender as conexões entre pensamentos, emoções,
                  comportamentos e energia, e como esses aspectos influenciam a
                  maneira como vivemos, sentimos e nos relacionamos com o mundo.
                </p>

                <p>
                  Sou pós-graduada em Neurociência e Comportamento pela PUC-RS e,
                  ao longo da minha trajetória, venho aprofundando meus estudos
                  sobre o desenvolvimento humano, o autoconhecimento e as
                  conexões entre mente, corpo, emoções e energia.
                </p>

                <p>
                  Minha abordagem reúne conhecimento, sensibilidade e
                  experiências de transformação. Entre as práticas que integram
                  meu trabalho está a Medicina Bioenergética, por meio do
                  Balanceamento Bioenergético, que considero um recurso
                  importante na busca por maior percepção e equilíbrio
                  energético.
                </p>

                <p>
                  Acredito que cada pessoa possui uma história, características e
                  possibilidades únicas. Por isso, meu trabalho não se baseia em
                  fórmulas prontas, mas no respeito à individualidade e na
                  compreensão de que cada processo de desenvolvimento acontece em
                  seu próprio tempo.
                </p>

                <p>
                  Mais do que buscar respostas prontas, acredito na importância
                  de desenvolver um olhar mais consciente sobre nós mesmos. É
                  nesse movimento que podemos reconhecer padrões, ressignificar
                  experiências e construir uma relação mais verdadeira com a vida.
                </p>

                <p>
                  Meu propósito é inspirar pessoas a descobrirem sua própria
                  essência e a reconhecerem o potencial de transformação que
                  existe dentro de cada uma.
                </p>

                <div
                  className="border-t pt-6"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <p
                    className="font-serif text-xl italic"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    Com carinho,
                  </p>
                  <p
                    className="mt-1 font-serif text-2xl font-normal tracking-[0.12em] uppercase"
                    style={{ color: 'var(--ink-primary)' }}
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
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="mx-auto max-w-6xl px-6 py-28 sm:px-10 sm:py-32">
            <div className="mb-16 max-w-2xl">
              <p
                className="text-[11px] font-medium tracking-[0.2em] uppercase"
                style={{ color: 'var(--accent-sage)' }}
              >
                Experiências &amp; jornadas
              </p>
              <h2
                className="mt-3 font-serif text-4xl leading-tight font-normal tracking-tight sm:text-5xl"
                style={{ color: 'var(--ink-primary)' }}
              >
                Percursos desenhados para o seu momento
              </h2>
              <p
                className="mt-4 text-base leading-relaxed"
                style={{ color: 'var(--ink-muted)' }}
              >
                [Seu texto aqui] Cada jornada possui sua própria narrativa e
                fotografia, preservando a mesma unidade sensível da marca.
              </p>
            </div>

            <Suspense
              fallback={
                <div
                  className="border-t py-10 font-serif text-xl italic"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--ink-muted)',
                  }}
                >
                  Preparando as experiências...
                </div>
              }
            >
              <CourseCatalog />
            </Suspense>
          </div>
        </section>

        <section
          id="inscricao"
          className="border-t"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="mx-auto max-w-3xl px-6 py-28 text-center sm:px-10 sm:py-32">
            <p
              className="text-[11px] font-medium tracking-[0.2em] uppercase"
              style={{ color: 'var(--accent-rose)' }}
            >
              Participação
            </p>
            <h2
              className="mt-3 font-serif text-4xl leading-tight font-normal tracking-tight sm:text-5xl"
              style={{ color: 'var(--ink-primary)' }}
            >
              Solicite seu lugar na próxima experiência
            </h2>
            <p
              className="mx-auto mt-4 max-w-lg text-base leading-relaxed"
              style={{ color: 'var(--ink-muted)' }}
            >
              [Seu texto aqui] Deixe seus dados para receber as orientações e
              os próximos passos com tranquilidade.
            </p>

            <Suspense
              fallback={
                <div
                  className="mx-auto mt-10 max-w-xl py-8 font-serif text-lg italic"
                  style={{ color: 'var(--ink-muted)' }}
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
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-page)',
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-10 text-xs sm:flex-row sm:px-10">
          <p style={{ color: 'var(--ink-muted)' }}>
            PAULA GELL · Espiritualidade contemporânea &amp; consciência
          </p>

          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 transition-opacity hover:opacity-70"
            style={{ color: 'var(--ink-primary)' }}
          >
            <InstagramIcon />
            <span>@paulagell</span>
          </a>
        </div>
      </footer>
    </div>
  )
}