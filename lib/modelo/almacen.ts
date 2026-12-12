export type MarcaModelo = { sha256: string; tamaño: number };

// La descarga y la verificación solo hablan con esta interfaz, para poder
// probarlas sin OPFS.
export interface AlmacenModelo {
  tamaño(): Promise<number>;
  // Conserva [0, desde), escribe `datos` a partir de `desde` y descarta el
  // resto. Cada llamada queda guardada en disco al terminar. La primera
  // llamada deja el archivo abierto y bloqueado hasta `cerrar()`.
  escribir(desde: number, datos: Uint8Array): Promise<void>;
  // Libera el archivo; hay que llamarlo antes de `archivo()` y `borrar()`.
  cerrar(): Promise<void>;
  archivo(): Promise<Blob>;
  // Borra el archivo y la marca.
  borrar(): Promise<void>;
  leerMarca(): Promise<MarcaModelo | null>;
  guardarMarca(marca: MarcaModelo): Promise<void>;
}

export class ErrorModelo extends Error {
  constructor(
    readonly codigo:
      | "sha256_distinto"
      | "nombre_distinto"
      | "respuesta_invalida"
      | "tamaño_invalido"
      | "sin_cuerpo",
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ErrorModelo";
  }
}
