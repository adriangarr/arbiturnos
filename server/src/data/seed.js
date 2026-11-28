import { hashPassword } from '../services/security.js';
import { ahoraLocal, semanaDe, sumarDias } from '../domain/time.js';

const NOMBRES = ['Malaver', 'Godoy', 'Ramirez', 'Nuñez', 'Garcia', 'Victor', 'Camargo', 'Vega', 'Sanchez', 'Troncos'];
export const slug = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// OJO: tarifas y duraciones son DATOS DE PRUEBA. Ajústalas desde el panel.
const CANCHAS = [
  { id: 'can-allianz', nombre: 'Cancha Sintética Allianz', superficie: 'SINTETICA', duracionMin: 60, intervaloMin: 60, arbitrosPorDefecto: 2, tarifa: 30000, activa: true },
  { id: 'can-villa', nombre: 'Cancha Grama Villa Olímpica', superficie: 'GRAMA', duracionMin: 150, intervaloMin: 150, arbitrosPorDefecto: 3, tarifa: 40000, activa: true },
  { id: 'can-sifalu', nombre: 'Cancha Grama Sifalu', superficie: 'GRAMA', duracionMin: 75, intervaloMin: 75, arbitrosPorDefecto: 1, tarifa: 35000, activa: true },
];

export function crearSemilla({ hoy = ahoraLocal().fecha, conDemo = true, claveAdmin = 'admin123', claveArbitro = 'arbi123' } = {}) {
  const arbitros = NOMBRES.map((nombre) => ({ id: `arb-${slug(nombre)}`, nombre, activo: true }));
  const usuarios = [
    { id: 'usr-admin', usuario: 'admin', nombre: 'Designador', rol: 'admin', arbitroId: null, passwordHash: hashPassword(claveAdmin) },
    ...arbitros.map((a) => ({
      id: `usr-${slug(a.nombre)}`, usuario: slug(a.nombre), nombre: a.nombre, rol: 'arbitro', arbitroId: a.id, passwordHash: hashPassword(claveArbitro),
    })),
  ];
  const db = { usuarios, arbitros, canchas: structuredClone(CANCHAS), partidos: [], disponibilidad: [] };
  if (!conDemo) return db;

  // Jornada de ejemplo en el fin de semana de la semana actual.
  const sabado = sumarDias(semanaDe(hoy).desde, 5);
  let n = 0;
  const partido = (canchaId, fecha, hora, local, visitante, ids = []) => {
    const c = CANCHAS.find((x) => x.id === canchaId);
    db.partidos.push({
      id: `par-demo-${++n}`, canchaId, fecha, hora, duracionMin: c.duracionMin, equipoLocal: local, equipoVisitante: visitante,
      arbitrosRequeridos: c.arbitrosPorDefecto, tarifa: c.tarifa, estado: 'PROGRAMADO',
      asignaciones: ids.map((i) => ({ arbitroId: `arb-${i}`, estado: 'PENDIENTE', motivo: null })),
    });
  };
  partido('can-allianz', sabado, '16:00', 'Equipo A', 'Equipo B', ['malaver', 'godoy']);
  partido('can-allianz', sabado, '17:00', 'Equipo C', 'Equipo D', ['malaver']);
  partido('can-allianz', sabado, '18:00', 'Equipo E', 'Equipo F');
  partido('can-sifalu', sabado, '17:00', 'Equipo G', 'Equipo H', ['ramirez']);
  partido('can-sifalu', sabado, '18:15', 'Equipo I', 'Equipo J');
  partido('can-villa', sumarDias(sabado, 1), '08:00', 'Equipo K', 'Equipo L', ['nunez', 'garcia', 'victor']);
  partido('can-villa', sumarDias(sabado, 1), '10:30', 'Equipo M', 'Equipo N');
  db.disponibilidad.push(
    { arbitroId: 'arb-camargo', fecha: sabado, reglas: [{ tipo: 'NO_DISPONIBLE_TODO_EL_DIA' }] },
    { arbitroId: 'arb-vega', fecha: sabado, reglas: [{ tipo: 'DISPONIBLE_DESPUES_DE', hora: '19:00' }] },
  );
  return db;
}
