import type { MarcaModelo } from "./almacen";

// El único modelo que esta página acepta cargar.
export const MODELO_ESPERADO: MarcaModelo = {
  sha256: "e42106c2bf983ba54e4f8879cf2d0ac2fa9bbb7c4c86b4ac3c74a77deab4edec",
  tamaño: 1_274_396_192,
};

// Nombre con el que se reparte el archivo; el tutor también se carga desde
// una copia local con este nombre.
export const NOMBRE_MODELO = "cocuyo-2b-Q4_K_M.gguf";
