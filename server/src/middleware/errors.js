// eslint-disable-next-line no-unused-vars
export function manejarErrores(err, _req, res, _next) {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: {
      codigo: err.codigo || (status >= 500 ? 'ERROR_INTERNO' : 'SOLICITUD_INVALIDA'),
      mensaje: status >= 500 ? 'Ocurrió un error en el servidor.' : err.message,
      detalles: err.detalles,
    },
  });
}
