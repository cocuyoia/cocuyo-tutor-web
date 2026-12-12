import { createSHA256 } from "hash-wasm";

const TROZO_LECTURA = 16 * 1024 * 1024;

// Lee el Blob por partes: el modelo pesa más de 1 GB y no debe entrar entero
// en memoria.
export async function* trozosDeBlob(
  blob: Blob,
  tamañoTrozo = TROZO_LECTURA,
): AsyncGenerator<Uint8Array> {
  for (let inicio = 0; inicio < blob.size; inicio += tamañoTrozo) {
    const parte = blob.slice(inicio, inicio + tamañoTrozo);
    yield new Uint8Array(await parte.arrayBuffer());
  }
}

export async function calcularSha256(
  trozos: AsyncIterable<Uint8Array>,
): Promise<string> {
  const hash = await createSHA256();
  hash.init();
  for await (const trozo of trozos) hash.update(trozo);
  return hash.digest("hex");
}
