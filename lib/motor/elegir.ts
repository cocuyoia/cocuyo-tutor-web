import type { EstadoNube } from "./nube";

export type Motor = "local" | "nube" | "ninguno";

type Situacion = { enLinea: boolean; nube: EstadoNube; localListo: boolean };

// El modelo local responde siempre que está cargado. La nube solo gana cuando
// ya respondió, o cuando no hay modelo local y vale la pena esperar su arranque.
export function elegirMotor({ enLinea, nube, localListo }: Situacion): Motor {
  const nubeUsable = enLinea && nube !== "apagada";
  if (nubeUsable && (nube === "lista" || !localListo)) return "nube";
  return localListo ? "local" : "ninguno";
}
