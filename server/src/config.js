const produccion = process.env.NODE_ENV === 'production';
const secreto = process.env.JWT_SECRET || '';

if (produccion && secreto.length < 32) {
  throw new Error('Define JWT_SECRET (mínimo 32 caracteres) antes de arrancar en producción.');
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  jwtSecret: secreto || 'solo-para-desarrollo-local',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  dbFile: process.env.DB_FILE || './data/db.json',
  margenTrasladoMin: 30,
  zonaHoraria: 'America/Bogota',
};
