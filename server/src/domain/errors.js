export class AppError extends Error {
  constructor(status, codigo, mensaje, detalles) {
    super(mensaje);
    this.status = status;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}
export const invalido = (msg, det) => new AppError(400, 'VALIDACION', msg, det);
export const noEncontrado = (msg) => new AppError(404, 'NO_ENCONTRADO', msg);
export const conflicto = (codigo, msg, det) => new AppError(409, codigo, msg, det);
