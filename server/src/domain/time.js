// Fechas como 'YYYY-MM-DD' y horas como 'HH:mm' (24 h), siempre en hora de Colombia.
// Los cálculos se hacen en minutos desde la medianoche.
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export const esHora = (v) => typeof v === 'string' && HORA.test(v);

export function esFecha(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export const aMinutos = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const aHora = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export function hora12(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

export const intervalo = (p) => {
  const inicio = aMinutos(p.hora);
  return { inicio, fin: inicio + p.duracionMin };
};

// Intervalos semiabiertos [inicio, fin): 4:00-5:00 y 5:00-6:00 NO se cruzan.
export const seCruzan = (a, b) => a.inicio < b.fin && b.inicio < a.fin;

export function sumarDias(fecha, n) {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Semana de lunes a domingo.
export function semanaDe(fecha) {
  const dia = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  const desde = sumarDias(fecha, -((dia + 6) % 7));
  return { desde, hasta: sumarDias(desde, 6) };
}

export function ahoraLocal(zona = 'America/Bogota', base = new Date()) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(base).map((p) => [p.type, p.value]),
  );
  return { fecha: `${partes.year}-${partes.month}-${partes.day}`, hora: `${partes.hour}:${partes.minute}` };
}

export function fechaLarga(fecha) {
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  }).format(new Date(`${fecha}T12:00:00Z`));
}
