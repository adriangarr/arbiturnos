export default function Aviso({ aviso, onCerrar }) {
  if (!aviso) return null;
  return (
    <div className={`aviso ${aviso.tipo || 'error'}`} role="status">
      <span>{aviso.texto}</span>
      {onCerrar && <button onClick={onCerrar} aria-label="Cerrar aviso">×</button>}
    </div>
  );
}
