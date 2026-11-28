import express, { Router } from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { openapi } from './docs/openapi.js';
import { authRoutes } from './routes/auth.js';
import { adminRoutes } from './routes/admin.js';
import { meRoutes } from './routes/me.js';
import { autenticar, requiereRol } from './middleware/auth.js';
import { manejarErrores } from './middleware/errors.js';
import { ahoraLocal } from './domain/time.js';

export function crearApp({ store, secreto, corsOrigin, ahora = () => ahoraLocal() }) {
  const deps = { store, secreto, ahora };
  const app = express();
  app.use(cors({ origin: corsOrigin.split(',') }));
  app.use(express.json({ limit: '50kb' }));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi));

  app.use('/api/auth', authRoutes(deps));

  const arbitro = Router();
  arbitro.use(autenticar(deps), requiereRol('arbitro'), meRoutes(deps));
  app.use('/api/me', arbitro);

  const admin = Router();
  admin.use(autenticar(deps), requiereRol('admin'), adminRoutes(deps));
  app.use('/api/admin', admin);

  app.use(manejarErrores);
  return app;
}
