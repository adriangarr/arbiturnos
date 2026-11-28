import { config } from './config.js';
import { crearApp } from './app.js';
import { crearStore } from './data/store.js';
import { crearSemilla } from './data/seed.js';

// En producción se siembra sin partidos de ejemplo y sin las claves de prueba.
function sembrar() {
  if (process.env.NODE_ENV !== 'production') return crearSemilla();
  const { ADMIN_PASSWORD: claveAdmin, ARBITRO_PASSWORD: claveArbitro } = process.env;
  if (!(claveAdmin?.length >= 10 && claveArbitro?.length >= 8)) {
    throw new Error('Define ADMIN_PASSWORD (10+ caracteres) y ARBITRO_PASSWORD (8+) para crear la base de datos.');
  }
  return crearSemilla({ conDemo: false, claveAdmin, claveArbitro });
}

const store = crearStore({ archivo: config.dbFile, semilla: sembrar });

crearApp({ store, secreto: config.jwtSecret, corsOrigin: config.corsOrigin })
  .listen(config.port, () => {
    console.log(`API en http://localhost:${config.port}/api · Swagger en /api/docs`);
  });
