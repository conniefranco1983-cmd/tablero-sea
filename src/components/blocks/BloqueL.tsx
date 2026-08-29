import { Textarea, TextInput } from '../ui/Input';
import { Select } from '../ui/Select';
import { Toggle } from '../ui/Toggle';
import type { BloqueLData } from '../../types';

interface Props {
  data: BloqueLData;
  onChange?: (patch: Partial<BloqueLData>) => void;
  readOnly?: boolean;
}

// El valor guardado es la etiqueta completa (igual que `cuerpos_no_sesionan`
// en el bloque E): la descarga vuelca el campo tal cual, sin tabla de códigos.
const RETOS_OPTIONS = [
  'Coordinación de cuerpos colegiados',
  'Inconsistencias en implementación vinculadas a atribuciones de los actores',
  'Cambios administrativos',
  'Cambios normativos',
  'Otro',
].map(v => ({ value: v, label: v }));

const ETAPA_OPTIONS = ['Implementación', 'Seguimiento', 'Evaluación'].map(v => ({ value: v, label: v }));

// Hijos que solo aplican cuando hay buenas prácticas: se vacían al responder
// "No" para no arrastrarlos al CSV ni al período siguiente.
const BP_HIJOS_VACIOS = { bp_etapa: '', bp_desc: '', bp_problema: '', bp_liga: '' };

export function BloqueL({ data, onChange, readOnly }: Props) {
  const set = (patch: Partial<BloqueLData>) => !readOnly && onChange?.(patch);

  return (
    <div className="space-y-6">
      <p className="text-sm text-gray-500">
        Espacio de texto para compartir experiencias, avances o buenas prácticas del sistema estatal que puedan ser de utilidad para otras entidades o para el informe nacional.
      </p>

      <div className="card p-5">
        <Textarea
          label="Experiencias subnacionales"
          value={data.experiencias}
          onChange={e => set({ experiencias: e.target.value })}
          readOnly={readOnly}
          rows={6}
          placeholder="Describa aquí experiencias, avances o buenas prácticas relevantes del período. Por ejemplo: intercambios con otros sistemas estatales, implementaciones exitosas, lecciones aprendidas..."
          hint="Máximo 2,000 caracteres"
        />
      </div>

      <div className="card p-5">
        <Textarea
          label="Notas y observaciones adicionales"
          value={data.notas}
          onChange={e => set({ notas: e.target.value })}
          readOnly={readOnly}
          rows={4}
          placeholder="Cualquier observación que desee comunicar a la Secretaría Ejecutiva del Sistema Nacional Anticorrupción sobre el período de reporte..."
          hint="Esta sección no es pública y es de uso interno de la Secretaría Ejecutiva del Sistema Nacional Anticorrupción."
        />
      </div>

      <div className="card p-5">
        <div className="space-y-5">
          <Select
            label="¿En qué categoría se encuentran los principales retos que ha tenido su entidad durante la implementación del PI-PEA?"
            value={data.retos_categoria ?? ''}
            // Al salir de "Otro" se limpia el texto en el mismo patch para no
            // arrastrar un hijo huérfano al CSV ni al período siguiente.
            onChange={e => set(e.target.value === 'Otro'
              ? { retos_categoria: e.target.value }
              : { retos_categoria: e.target.value, retos_otro: '' })}
            disabled={readOnly}
            options={RETOS_OPTIONS}
            placeholder="Seleccione..."
          />
          {data.retos_categoria === 'Otro' && (
            <TextInput
              label="Especifique el reto"
              value={data.retos_otro ?? ''}
              onChange={e => set({ retos_otro: e.target.value })}
              readOnly={readOnly}
              maxLength={50}
              hint="Máximo 50 caracteres"
            />
          )}
          <Textarea
            label="Describa de manera breve, los dos principales retos que se han observado durante la implementación del PI-PEA"
            value={data.retos_desc ?? ''}
            onChange={e => set({ retos_desc: e.target.value })}
            readOnly={readOnly}
            rows={4}
            maxLength={500}
            hint="Máximo 500 caracteres"
          />
        </div>
      </div>

      <div className="card p-5">
        <div className="space-y-5">
          <Toggle
            label="¿Se han desarrollado buenas prácticas con resultados favorables en la implementación de la PEA o en los procesos de seguimiento y evaluación?"
            value={data.bp_desarrolladas ?? null}
            onChange={v => set(v ? { bp_desarrolladas: true } : { bp_desarrolladas: false, ...BP_HIJOS_VACIOS })}
            disabled={readOnly}
          />
          {data.bp_desarrolladas === true && (
            <>
              <Select
                label="¿A qué etapa están asociadas las buenas prácticas?"
                value={data.bp_etapa ?? ''}
                onChange={e => set({ bp_etapa: e.target.value })}
                required
                disabled={readOnly}
                options={ETAPA_OPTIONS}
                placeholder="Seleccione..."
                hint="Si aplica más de una, elija la que tenga más buenas prácticas alineadas."
              />
              <Textarea
                label="Realice una descripción breve sobre las buenas prácticas desarrolladas"
                value={data.bp_desc ?? ''}
                onChange={e => set({ bp_desc: e.target.value })}
                required
                readOnly={readOnly}
                rows={4}
                maxLength={500}
                hint="Máximo 500 caracteres"
              />
              <Textarea
                label="¿Cuál es el problema específico que atendieron o resolvieron?"
                value={data.bp_problema ?? ''}
                onChange={e => set({ bp_problema: e.target.value })}
                required
                readOnly={readOnly}
                rows={4}
                maxLength={500}
                hint="Máximo 500 caracteres"
              />
              <TextInput
                label="Coloque la liga de internet, la liga a una carpeta compartida o adjunte a un correo la carpeta con la información solicitada"
                value={data.bp_liga ?? ''}
                onChange={e => set({ bp_liga: e.target.value })}
                required
                readOnly={readOnly}
                maxLength={200}
                hint="Máximo 200 caracteres"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
