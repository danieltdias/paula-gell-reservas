export interface CustomSectionBlock {
  id: string;
  tag: string;
  title: string;
  body: string;
  image_url?: string;
  cta_label?: string;
  cta_href?: string;
}

export interface LandingPageContent {
  brand_name: string;
  nav_essencia_label: string;
  nav_quem_sou_label: string;
  nav_experiencias_label: string;
  nav_inscricao_label: string;

  hero_eyebrow: string;
  hero_title: string;
  hero_subtitle: string;
  hero_primary_cta_label: string;
  hero_secondary_cta_label: string;
  hero_image_url: string;
  hero_image_alt: string;

  essencia_eyebrow: string;
  essencia_title: string;
  essencia_quote: string;
  essencia_text: string;
  pillar_1_title: string;
  pillar_1_text: string;
  pillar_2_title: string;
  pillar_2_text: string;

  quem_sou_eyebrow: string;
  quem_sou_title: string;
  quem_sou_text: string;
  quem_sou_image_url: string;
  quem_sou_image_alt: string;
  quem_sou_signoff: string;
  quem_sou_signature: string;

  experiencias_eyebrow: string;
  experiencias_title: string;
  experiencias_intro: string;
  default_course_description: string;
  course_cta_label: string;

  inscricao_eyebrow: string;
  inscricao_title: string;
  inscricao_intro: string;

  footer_text: string;
  instagram_url: string;
  instagram_handle: string;

  custom_blocks: CustomSectionBlock[];
}

export const DEFAULT_LANDING_CONTENT: LandingPageContent = {
  brand_name: "PAULA GELL",
  nav_essencia_label: "Essência",
  nav_quem_sou_label: "Quem sou",
  nav_experiencias_label: "Experiências",
  nav_inscricao_label: "Inscrição",

  hero_eyebrow: "Espiritualidade contemporânea & consciência",
  hero_title:
    "Um olhar mais profundo sobre quem somos e sobre a maneira como vivemos.",
  hero_subtitle: [
    "Acredito que a espiritualidade não precisa estar distante da vida cotidiana. Ela se revela na capacidade de estar presente, na qualidade das nossas escolhas, na maneira como nos relacionamos e na consciência que desenvolvemos sobre nós mesmos.",
    "É a partir dessa compreensão que nasce minha visão sobre o desenvolvimento humano: uma integração entre autoconhecimento, sensibilidade, consciência e conhecimento, que nos convida a compreender nossas experiências, reconhecer padrões e ampliar nossa percepção sobre a vida.",
    "Meu trabalho propõe um espaço de reflexão e descoberta, onde profundidade e simplicidade caminham juntas. Um lugar em que a escuta respeita a individualidade, as experiências despertam novas perspectivas e o conhecimento encontra significado na vivência.",
    "Não se trata de buscar uma versão ideal de nós mesmos, mas de desenvolver uma relação mais consciente e verdadeira com quem somos. Sem excessos, fórmulas prontas ou promessas imediatas. Com presença, clareza e respeito à singularidade de cada jornada.",
    "Porque acredito que as transformações mais significativas não acontecem apenas nos momentos extraordinários, mas na maneira como passamos a viver o cotidiano.",
    "Uma espiritualidade que se integra à vida. Uma consciência que transforma o olhar. Um desenvolvimento que respeita a essência de cada pessoa.",
  ].join("\n\n"),
  hero_primary_cta_label: "Conhecer experiências",
  hero_secondary_cta_label: "Reservar vaga",
  hero_image_url: "/hero-encontro.jpg",
  hero_image_alt:
    "Encontro coletivo intimista ao ar livre em jardim com luz natural",

  essencia_eyebrow: "Filosofia",
  essencia_title:
    "Espiritualidade com sensibilidade, consciência e propósito.",
  essencia_quote:
    "“A verdadeira transformação acontece quando o ritmo desacelera e a consciência encontra espaço para se sustentar.”",
  essencia_text: [
    "Acredito em uma espiritualidade que se conecta com a vida real. Que não exige afastamento do mundo, mas nos convida a viver nele com mais presença, consciência e sensibilidade.",
    "Para mim, espiritualidade é também a capacidade de olhar para dentro, reconhecer nossas emoções, compreender nossos padrões e desenvolver uma relação mais profunda e verdadeira com nós mesmos.",
    "É nesse encontro entre espiritualidade, autoconhecimento e desenvolvimento humano que encontro o sentido do meu trabalho.",
    "Minha visão une sensibilidade e clareza, respeitando a individualidade de cada pessoa e valorizando experiências que façam sentido para além de um momento específico. Afinal, acredito que uma vivência verdadeiramente transformadora não termina quando acaba um encontro: ela continua presente nas escolhas, nas relações, nos pensamentos e nas pequenas atitudes do cotidiano.",
    "Não acredito em excessos, fórmulas universais ou respostas prontas. Acredito em caminhos possíveis, construídos com consciência, respeito e autenticidade.",
    "Meu propósito é criar experiências que despertem novas percepções, ampliem o olhar sobre a vida e nos aproximem daquilo que realmente importa.",
    "Uma espiritualidade que se vive, uma consciência que se amplia e uma transformação que se manifesta na vida.",
  ].join("\n\n"),
  pillar_1_title: "Escuta e profundidade",
  pillar_1_text: [
    "Acredito que todo processo de transformação começa com a capacidade de escutar verdadeiramente. Escutar a si mesmo, reconhecer emoções, compreender padrões e acolher questões que muitas vezes permanecem silenciadas.",
    "Meu trabalho valoriza a reflexão genuína, respeitando a história, a individualidade e o tempo de cada pessoa. Não acredito em respostas prontas ou mudanças superficiais, mas em experiências que convidam a olhar para dentro com sensibilidade, consciência e profundidade.",
    "Porque transformar-se exige mais do que pressa: exige presença, disponibilidade e disposição para se conhecer.",
  ].join("\n\n"),
  pillar_2_title: "Acolhimento com medida",
  pillar_2_text: [
    "Acredito que cada pessoa merece ser acolhida em sua singularidade, com respeito à sua história, às suas necessidades e ao seu próprio tempo.",
    "Por isso, valorizo encontros conduzidos com presença, sensibilidade e atenção aos detalhes. Cada experiência é pensada para proporcionar um ambiente de confiança, conforto e tranquilidade, no qual cada pessoa possa se sentir à vontade para viver seu próprio processo.",
    "Acolher, para mim, é estar presente com cuidado e respeito, sem julgamentos, sem excessos e sem impor caminhos. É reconhecer que cada jornada é única e merece ser conduzida com delicadeza e intenção.",
  ].join("\n\n"),

  quem_sou_eyebrow: "Quem sou",
  quem_sou_title:
    "Um convite ao autoconhecimento e à descoberta da sua essência.",
  quem_sou_text: [
    "Acredito que o desenvolvimento humano começa quando nos permitimos olhar para dentro, ampliar nossa consciência e compreender com mais profundidade quem somos.",
    "Meu interesse pelo universo humano nasceu da busca por compreender as conexões entre pensamentos, emoções, comportamentos e energia, e como esses aspectos influenciam a maneira como vivemos, sentimos e nos relacionamos com o mundo.",
    "Sou pós-graduada em Neurociência e Comportamento pela PUC-RS e, ao longo da minha trajetória, venho aprofundando meus estudos sobre o desenvolvimento humano, o autoconhecimento e as conexões entre mente, corpo, emoções e energia.",
    "Minha abordagem reúne conhecimento, sensibilidade e experiências de transformação. Entre as práticas que integram meu trabalho está a Medicina Bioenergética, por meio do Balanceamento Bioenergético, que considero um recurso importante na busca por maior percepção e equilíbrio energético.",
    "Acredito que cada pessoa possui uma história, características e possibilidades únicas. Por isso, meu trabalho não se baseia em fórmulas prontas, mas no respeito à individualidade e na compreensão de que cada processo de desenvolvimento acontece em seu próprio tempo.",
    "Mais do que buscar respostas prontas, acredito na importância de desenvolver um olhar mais consciente sobre nós mesmos. É nesse movimento que podemos reconhecer padrões, ressignificar experiências e construir uma relação mais verdadeira com a vida.",
    "Meu propósito é inspirar pessoas a descobrirem sua própria essência e a reconhecerem o potencial de transformação que existe dentro de cada uma.",
  ].join("\n\n"),
  quem_sou_image_url: "/paula-quem-sou.jpeg",
  quem_sou_image_alt:
    "Paula Gell sorrindo ao ar livre com paisagem de montanha",
  quem_sou_signoff: "Com carinho,",
  quem_sou_signature: "Paula Gell",

  experiencias_eyebrow: "Experiências & jornadas",
  experiencias_title: "Percursos desenhados para o seu momento",
  experiencias_intro:
    "Cada jornada possui sua própria narrativa e fotografia, preservando a mesma unidade sensível e acolhedora de cada encontro.",
  default_course_description:
    "Narrativa autoral da experiência, propondo pausa, escuta e transformação consciente.",
  course_cta_label: "Solicitar participação",

  inscricao_eyebrow: "Participação",
  inscricao_title: "Solicite seu lugar na próxima experiência",
  inscricao_intro:
    "Deixe seus dados para receber as orientações e os próximos passos com tranquilidade.",

  footer_text: "PAULA GELL · Espiritualidade contemporânea & consciência",
  instagram_url:
    "https://www.instagram.com/paulagell?evlk=MWx6ZGloNHk4OTNwaQ==",
  instagram_handle: "@paulagell",

  custom_blocks: [],
};