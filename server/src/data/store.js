// Persistencia en un archivo JSON. Sirve para una sola instancia del servidor.
// Para migrar a una base de datos, reemplaza este módulo.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export function crearStore({ archivo = null, semilla }) {
  let db;
  const guardar = () => {
    if (!archivo) return;
    mkdirSync(dirname(archivo), { recursive: true });
    writeFileSync(`${archivo}.tmp`, JSON.stringify(db, null, 2));
    renameSync(`${archivo}.tmp`, archivo); // escritura atómica
  };
  if (archivo && existsSync(archivo)) db = JSON.parse(readFileSync(archivo, 'utf8'));
  else { db = semilla(); guardar(); }

  return {
    get db() { return db; },
    // Si fn lanza un error, no queda ningún cambio a medias.
    tx(fn) {
      const copia = structuredClone(db);
      const resultado = fn(copia);
      db = copia;
      guardar();
      return resultado;
    },
  };
}
