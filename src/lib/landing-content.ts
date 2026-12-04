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