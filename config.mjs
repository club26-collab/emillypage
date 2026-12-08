export const BUSINESS = {
  name: "Emily Nathália",
  instagram: "https://www.instagram.com/emillyy.naildesigner/",
  whatsapp: "5583988899331",
  location: "Campina Grande · PB",
  openHour: 9,
  closeHour: 18,
  workingDays: [1, 2, 3, 4, 5, 6],
  slotStepMinutes: 30,
  bufferMinutes: 15,
  holdMinutes: 30
};

// Preços e durações são exemplos iniciais. Ajuste conforme a tabela da profissional.
export const SERVICES = [
  { id: "gel-tips", name: "Alongamento em Gel na Tips", category: "Estrutura · acabamento", description: "Alongamento com gel na tips, feito para combinar com seu estilo e sua rotina.", duration: 150, price: 160, image: "fotosserviços/serviço1.png", imageAlt: "Unhas alongadas em gel com nail art azul e prateada" },
  { id: "nail-art", name: "Nail Art Personalizada", category: "Criatividade · detalhes", description: "Desenhos e detalhes escolhidos por você para deixar cada unha com a sua cara.", duration: 60, price: 40, image: "fotosserviços/serviço2.png", imageAlt: "Nail art colorida com desenhos delicados" },
  { id: "gel-nail-art", name: "Gel na Tips + Nail Art", category: "Experiência completa", description: "Alongamento em gel com uma composição de nail art criada para o seu momento.", duration: 180, price: 190, image: "fotosserviços/serviço3.png", imageAlt: "Unhas com nail art autoral em preto, branco e nude" },
  { id: "anti-basic", name: "Nail Art Anti Basic", category: "Coleção · personalidade", description: "Uma proposta marcante com acabamento artístico e detalhes que não passam despercebidos.", duration: 75, price: 50, image: "fotosserviços/serviço4.png", imageAlt: "Nail art azul escura com detalhes pretos estilo anti basic" }
];
