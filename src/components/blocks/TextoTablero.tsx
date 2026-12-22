import { Save } from 'lucide-react';
import { Button } from '../ui/Button';
import { SIN_INFORMACION } from '../../lib/textosTablero';

interface Props {
  titulo: string;
  guardado: string | null; // null = nunca guardado: se muestra la plantilla
  plantilla: string;
  borrador?: string;
  onChange: (texto: string) => void;
  onSave: (texto: string) => void;
  loading: boolean;
  disponible: boolean;
  error: boolean;
}

// Texto del tablero de visualización al final de una subsección (solo admin).
export function TextoTablero({ titulo, guardado, plantilla, borrador, onChange, onSave, loading, disponible, error }: Props) {
  const id = `texto-${titulo}`;
  const actual = guardado ?? plantilla;
  const texto = borrador ?? actual;
  return (
    <div className="rounded-lg border border-guinda-200 bg-white p-5">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-900 mb-1">Texto para el tablero de visualización: {titulo}</label>
      <p className="text-xs text-gray-500 mb-2">
        {error
          ? 'No se pudieron cargar los textos guardados. Recargue la página.'
          : `Solo visible para administradores. ${guardado === null ? 'Generado con la información capturada; al guardarlo queda como texto fijo.' : 'Texto guardado.'}`}
      </p>
      <textarea
        id={id}
        value={disponible ? texto : ''}
        onChange={e => onChange(e.target.value)}
        disabled={!disponible}
        rows={4}
        placeholder={disponible && guardado === null && !plantilla ? SIN_INFORMACION : ''}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-guinda-700 focus:ring-1 focus:ring-guinda-700"
      />
      <div className="flex justify-end mt-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<Save size={14} />}
          onClick={() => onSave(texto)}
          loading={loading}
          disabled={!disponible || texto === actual}
        >
          Guardar texto
        </Button>
      </div>
    </div>
  );
}
