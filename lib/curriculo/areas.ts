export const AREAS = [
  { id: "matematicas", es: "Matemáticas", en: "Math" },
  { id: "lenguaje", es: "Lenguaje", en: "Language" },
  { id: "ciencias_naturales", es: "Ciencias naturales", en: "Natural sciences" },
  { id: "ciencias_sociales", es: "Ciencias sociales", en: "Social studies" },
  { id: "ingles", es: "Inglés", en: "English" },
  { id: "tecnologia", es: "Tecnología", en: "Technology" },
  { id: "competencias_ciudadanas", es: "Competencias ciudadanas", en: "Citizenship skills" },
] as const;

export type Area = (typeof AREAS)[number]["id"];

export function areaDeEnlace(hash: string) {
  return AREAS.find(({ id }) => hash === `#area=${id}`)?.id ?? null;
}
