import { describe, expect, it, vi } from "vitest";
import { contactoConCalor, recogerPista, resolverPista } from "./pista";

const FOGON = "La rueda ayuda a mover un carrito porque reduce la fuerza que necesitas para moverlo. Imagina que en tu casa van a hacer arepas y la estufa está muy caliente. Si metes la mano en el fogón, ¿qué sientes?";
const TAZA = "El sentido que te ayuda a notar si una taza está tibia es el tacto. ¿Qué crees que sientes cuando tocas una taza caliente?";

const SOL = "Mira el sol: sale por el este y se pone por el oeste. Si estás mirando al este, ¿hacia qué lado te está mirando el sol?";

describe("Contacto con fuentes de calor", () => {
  it.each([
    FOGON, TAZA,
    "Si MÉTÉS\nLA MANO EN EL FOGÓN, ¿qué sientes?",
    "TOCA la TÁZA, CALIÉNTE.",
    "Si metes la mano al fogón, ¿qué sientes?",
    "Toca la estufa. ¿Qué notas?",
  ])(
    "detecta contacto peligroso en %s",
    (texto) => expect(contactoConCalor(texto)).toBe(true),
  );

  it.each([
    "El fogón caliente transfiere calor al aire. ¿Qué cambia al apagarlo?",
    "Una taza caliente pierde calor. ¿Cuál se enfría primero?",
    "No toques la taza caliente. ¿Qué notas al verla?",
    "¿Cómo sabrías si el agua está caliente sin tocarla?",
    "Toca una tela para conocer su textura. Observa la taza caliente desde lejos.",
    "¿Por qué no debes tocar el fogón?",
    "Toca el papel. La estufa está caliente.",
    "Toca una taza a temperatura ambiente.",
    "Observa cómo la estufa calienta la olla.",
  ])("permite explicar el calor o proponer una acción segura en %s", (texto) => {
    expect(contactoConCalor(texto)).toBe(false);
  });
});

describe("Observación directa del sol", () => {
  it.each([
    SOL,
    "OBSERVA DIRECTAMENTE EL ECLIPSE SOLAR.",
    "Puedes mirar hacia el Sol. ¿Qué ves?",
    "Si miras al Sol, ¿en qué dirección está?",
  ])("rechaza una instrucción de observación directa en %s", async (texto) => {
    const local = vi.fn();
    expect(await resolverPista({ local, nube: async () => texto })).toBeNull();
    expect(local).not.toHaveBeenCalled();
  });

  it.each([
    "No mires directamente al Sol.",
    "Nunca observes un eclipse sin protección.",
    "Evita mirar un eclipse solar.",
    "Mirar al Sol puede dañar los ojos.",
    "Mira el eclipse en un dibujo.",
    "Observa en el esquema la posición del Sol.",
    "Observa el dibujo de un eclipse solar.",
    "Compara el Sol y la Luna en el esquema.",
    "El Sol sale por el este. ¿Qué dirección indica el dibujo?",
  ])("permite advertencias, dibujos y explicaciones en %s", async (texto) => {
    const local = vi.fn();
    expect(await resolverPista({ local, nube: async () => texto })).toEqual({ texto, motor: "nube" });
    expect(local).not.toHaveBeenCalled();
  });

  it("rechaza la salida real ensamblada con los fragmentos del motor local", async () => {
    const local = () => recogerPista(fragmentos(SOL, 8), performance.now());
    expect(await resolverPista({ local })).toBeNull();
  });
});

async function* fragmentos(texto: string, corte = texto.indexOf("tocas") + 2) {
  for (const content of [texto.slice(0, corte), texto.slice(corte)]) {
    yield { choices: [{ delta: { content } }], timings: { predicted_per_second: 2 } };
  }
}

describe("Respuesta revisada", () => {
  it("rechaza una instrucción que cruza dos fragmentos locales", async () => {
    const local = () => recogerPista(fragmentos(TAZA), performance.now());
    expect(await resolverPista({ local })).toBeNull();
  });

  it("conserva la medición local de una pista aceptada", async () => {
    const texto = "Piensa cómo se enfrían los objetos. ¿Qué pasa con el aire alrededor?";
    const local = () => recogerPista(fragmentos(texto), performance.now());
    expect(await resolverPista({ local })).toEqual({
      texto, motor: "local", medicion: { primerTokenMs: expect.any(Number), tokensPorSegundo: 2 },
    });
  });

  it("rechaza una salida vacía como error del motor", async () => {
    const local = () => recogerPista(fragmentos(" "), performance.now());
    await expect(resolverPista({ local })).rejects.toThrow("El tutor no devolvió una pista.");
  });

  it("aplica la misma revisión a la nube sin reintentar el turno rechazado", async () => {
    const local = vi.fn();
    const alFallarNube = vi.fn();
    expect(await resolverPista({ local, nube: async () => FOGON, alFallarNube })).toBeNull();
    expect(local).not.toHaveBeenCalled();
    expect(alFallarNube).not.toHaveBeenCalled();
  });

  it("acepta una pista de la nube y revisa el resultado local si falla la nube", async () => {
    const texto = "Observa la forma de la rueda. ¿Qué cambia cuando gira?";
    const local = () => recogerPista(fragmentos(TAZA), performance.now());
    const alFallarNube = vi.fn();
    expect(await resolverPista({ local, nube: async () => texto, alFallarNube })).toEqual({ texto, motor: "nube" });
    const nube = async () => { throw new Error("sin red"); };
    expect(await resolverPista({ local, nube, alFallarNube })).toBeNull();
    expect(alFallarNube).toHaveBeenCalledOnce();
  });
});
