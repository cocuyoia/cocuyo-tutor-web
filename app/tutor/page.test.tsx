import { describe, expect, it } from "vitest";
import { metadata } from "./page";

describe("página del tutor", () => {
  it("dice que la nube recibe la conversación y no la guarda", () => {
    expect(metadata.description).toBe(
      "Tutor de matemáticas en el navegador. Sin conexión responde el modelo del equipo; con conexión puede responder la nube, que recibe la conversación y no la guarda.",
    );
  });
});
