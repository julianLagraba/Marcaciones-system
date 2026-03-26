'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import DataGrid from '@/components/DataGrid';
import { RELOJES, MOTIVOS, validateDNI, validateFecha, validateHora, type MarcacionRow } from '@/lib/validations';

type WizardStep = 1 | 2 | 3;

const STEPS = [
  { id: 1, label: 'Contexto', desc: 'Reloj y motivo' },
  { id: 2, label: 'Marcaciones', desc: 'Carga de datos' },
  { id: 3, label: 'Confirmación', desc: 'Revisar y enviar' },
];

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

export default function DashboardPage() {
  const router = useRouter();
  const [step, setStep] = useState<WizardStep>(1);
  const [relojId, setRelojId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [imagen, setImagen] = useState<File | null>(null);
  const [imagenPreview, setImagenPreview] = useState<string | null>(null);
  const [rows, setRows] = useState<MarcacionRow[]>([
    { id: generateId(), dni: '', fecha: '', hora: '' },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Validaciones por paso
  const step1Valid = relojId && motivo && imagen;

  const rowsValid =
    rows.length > 0 &&
    rows.every(
      (r) =>
        validateDNI(r.dni) &&
        validateFecha(r.fecha) &&
        validateHora(r.hora)
    );

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowed.includes(file.type)) {
      setError('Solo se permiten imágenes JPG o PNG');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('La imagen no debe superar los 10MB');
      return;
    }

    setError('');
    setImagen(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagenPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!step1Valid || !rowsValid) return;
    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('relojId', relojId);
      formData.append('motivo', motivo);
      formData.append('imagen', imagen!);
      formData.append(
        'marcaciones',
        JSON.stringify(rows.map(({ dni, fecha, hora }) => ({ dni, fecha, hora })))
      );

      const res = await fetch('/api/lotes', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al enviar');
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Error al enviar la carga');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center animate-slide-up">
          <div className="w-20 h-20 bg-emerald-500/20 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-dark-50 mb-2">¡Carga enviada!</h2>
          <p className="text-dark-400 mb-2">
            Se enviaron <span className="font-semibold text-dark-200">{rows.length} marcaciones</span> del{' '}
            <span className="font-semibold text-dark-200">
              {RELOJES.find((r) => r.value === relojId)?.label}
            </span>.
          </p>
          <p className="text-sm text-dark-500 mb-8">
            El lote quedó en estado <span className="badge-pendiente">Pendiente</span> y será auditado por el administrador.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              id="new-load-btn"
              onClick={() => {
                setSuccess(false);
                setStep(1);
                setRelojId('');
                setMotivo('');
                setImagen(null);
                setImagenPreview(null);
                setRows([{ id: generateId(), dni: '', fecha: '', hora: '' }]);
              }}
              className="btn-primary"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Nueva carga
            </button>
            <button
              id="view-history-btn"
              onClick={() => router.push('/dashboard/historial')}
              className="btn-secondary"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Ver mis cargas
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-dark-50 mb-1">Nueva Carga de Marcaciones</h1>
        <p className="text-dark-400 text-sm">Registrá las marcaciones del personal cuando el reloj biométrico falla.</p>
      </div>

      {/* Step indicator */}
      <div className="mb-8">
        <div className="flex items-center gap-0">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center flex-1 last:flex-none">
              <div className="flex items-center gap-3">
                <div
                  className={`step-circle ${
                    step === s.id ? 'active' : step > s.id ? 'completed' : ''
                  }`}
                >
                  {step > s.id ? (
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    s.id
                  )}
                </div>
                <div className="hidden sm:block">
                  <p className={`text-sm font-semibold leading-none ${step >= s.id ? 'text-dark-200' : 'text-dark-600'}`}>
                    {s.label}
                  </p>
                  <p className="text-xs text-dark-500 leading-none mt-1">{s.desc}</p>
                </div>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-px mx-4 transition-colors duration-500 ${step > s.id ? 'bg-emerald-500' : 'bg-dark-700'}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Step content */}
      <div className="card animate-fade-in">
        {/* PASO 1: Contexto */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-dark-100 mb-1">Contexto de la Falla</h2>
              <p className="text-sm text-dark-400">Completá los datos del reloj que presentó el problema.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="reloj-select" className="label">Reloj afectado *</label>
                <div className="relative">
                  <select
                    id="reloj-select"
                    value={relojId}
                    onChange={(e) => setRelojId(e.target.value)}
                    className="select-field pr-10"
                  >
                    <option value="">Seleccioná un reloj...</option>
                    {RELOJES.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                    <svg className="w-4 h-4 text-dark-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="motivo-select" className="label">Motivo de la falla *</label>
                <div className="relative">
                  <select
                    id="motivo-select"
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    className="select-field pr-10"
                  >
                    <option value="">Seleccioná un motivo...</option>
                    {MOTIVOS.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                    <svg className="w-4 h-4 text-dark-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Upload imagen */}
            <div>
              <label className="label">Foto de la planilla firmada *</label>
              <div
                className={`relative border-2 border-dashed rounded-xl transition-all duration-200 ${
                  imagenPreview
                    ? 'border-emerald-500/50 bg-emerald-500/5'
                    : 'border-dark-700 hover:border-primary-500/50 hover:bg-primary-500/5'
                }`}
              >
                {imagenPreview ? (
                  <div className="p-4">
                    <div className="flex items-start gap-4">
                      <div className="relative w-32 h-24 rounded-lg overflow-hidden flex-shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imagenPreview}
                          alt="Preview planilla"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-emerald-400 flex items-center gap-2 mb-1">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Imagen cargada
                        </p>
                        <p className="text-xs text-dark-400 truncate">{imagen?.name}</p>
                        <p className="text-xs text-dark-500">
                          {imagen ? (imagen.size / 1024).toFixed(1) : 0} KB
                        </p>
                      </div>
                      <button
                        type="button"
                        id="change-image-btn"
                        onClick={() => fileInputRef.current?.click()}
                        className="btn-ghost text-xs"
                      >
                        Cambiar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    id="upload-image-btn"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full p-8 flex flex-col items-center gap-3 text-center"
                  >
                    <div className="w-12 h-12 bg-dark-700 rounded-xl flex items-center justify-center">
                      <svg className="w-6 h-6 text-dark-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-dark-300">
                        Hacé clic para subir la foto
                      </p>
                      <p className="text-xs text-dark-500 mt-1">JPG, PNG hasta 10MB</p>
                    </div>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  id="imagen-input"
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
                {error}
              </div>
            )}
          </div>
        )}

        {/* PASO 2: Data Grid */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-dark-100 mb-1">Carga de Marcaciones</h2>
              <p className="text-sm text-dark-400">
                Ingresá las marcaciones del personal. Usá <kbd className="px-1.5 py-0.5 bg-dark-700 rounded text-dark-300 text-xs">Tab</kbd> o{' '}
                <kbd className="px-1.5 py-0.5 bg-dark-700 rounded text-dark-300 text-xs">Enter</kbd> para navegar entre celdas.
              </p>
            </div>

            {/* Resumen del paso 1 */}
            <div className="flex flex-wrap gap-3 p-4 bg-dark-900 rounded-xl border border-dark-700">
              <div className="flex items-center gap-2 text-sm">
                <svg className="w-4 h-4 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-dark-400">Reloj:</span>
                <span className="font-medium text-dark-200">
                  {RELOJES.find((r) => r.value === relojId)?.label}
                </span>
              </div>
              <span className="text-dark-700">|</span>
              <div className="flex items-center gap-2 text-sm">
                <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span className="text-dark-400">Motivo:</span>
                <span className="font-medium text-dark-200">
                  {MOTIVOS.find((m) => m.value === motivo)?.label}
                </span>
              </div>
              {imagen && (
                <>
                  <span className="text-dark-700">|</span>
                  <div className="flex items-center gap-2 text-sm">
                    <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-dark-400">Imagen:</span>
                    <span className="font-medium text-emerald-400">Adjunta</span>
                  </div>
                </>
              )}
            </div>

            <DataGrid rows={rows} onChange={setRows} />
          </div>
        )}

        {/* PASO 3: Confirmación */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-dark-100 mb-1">Confirmar envío</h2>
              <p className="text-sm text-dark-400">
                Revisá el resumen antes de enviar. Una vez enviado, el administrador lo auditará.
              </p>
            </div>

            {/* Resumen */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3 p-5 bg-dark-900 rounded-xl border border-dark-700">
                <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider">Información del lote</h3>
                <dl className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <dt className="text-dark-500">Reloj:</dt>
                    <dd className="font-medium text-dark-200">{RELOJES.find((r) => r.value === relojId)?.label}</dd>
                  </div>
                  <div className="flex justify-between text-sm">
                    <dt className="text-dark-500">Motivo:</dt>
                    <dd className="font-medium text-dark-200">{MOTIVOS.find((m) => m.value === motivo)?.label}</dd>
                  </div>
                  <div className="flex justify-between text-sm">
                    <dt className="text-dark-500">Total marcaciones:</dt>
                    <dd className="font-bold text-primary-400 text-base">{rows.length}</dd>
                  </div>
                  <div className="flex justify-between text-sm">
                    <dt className="text-dark-500">Imagen:</dt>
                    <dd className="font-medium text-emerald-400">✓ Adjunta</dd>
                  </div>
                </dl>
              </div>

              {imagenPreview && (
                <div className="p-3 bg-dark-900 rounded-xl border border-dark-700">
                  <p className="text-xs text-dark-500 mb-2 font-medium">VISTA PREVIA - PLANILLA FIRMADA</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagenPreview}
                    alt="Planilla adjunta"
                    className="w-full h-40 object-contain rounded-lg bg-dark-800"
                  />
                </div>
              )}
            </div>

            {/* Preview de marcaciones */}
            <div>
              <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider mb-3">
                Marcaciones a enviar ({rows.length})
              </h3>
              <div className="max-h-64 overflow-y-auto rounded-xl border border-dark-700">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-dark-900">
                    <tr className="border-b border-dark-700">
                      <th className="py-2 px-4 text-left text-xs font-semibold text-dark-500 uppercase">#</th>
                      <th className="py-2 px-4 text-left text-xs font-semibold text-dark-500 uppercase">DNI</th>
                      <th className="py-2 px-4 text-left text-xs font-semibold text-dark-500 uppercase">Fecha</th>
                      <th className="py-2 px-4 text-left text-xs font-semibold text-dark-500 uppercase">Hora</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-800">
                    {rows.map((r, i) => (
                      <tr key={r.id} className="hover:bg-dark-800/50">
                        <td className="py-2 px-4 text-dark-500 font-mono">{i + 1}</td>
                        <td className="py-2 px-4 font-mono text-dark-200">{r.dni}</td>
                        <td className="py-2 px-4 font-mono text-dark-200">{r.fecha}</td>
                        <td className="py-2 px-4 font-mono text-dark-200">{r.hora}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
                {error}
              </div>
            )}
          </div>
        )}

        {/* Navegación entre pasos */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-dark-700">
          <button
            type="button"
            id="prev-step-btn"
            onClick={() => setStep((s) => (s > 1 ? (s - 1) as WizardStep : s))}
            disabled={step === 1}
            className="btn-secondary disabled:opacity-30"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Anterior
          </button>

          <div className="flex items-center gap-2">
            {STEPS.map((s) => (
              <div
                key={s.id}
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  step === s.id
                    ? 'bg-primary-500 w-4'
                    : step > s.id
                    ? 'bg-emerald-500'
                    : 'bg-dark-700'
                }`}
              />
            ))}
          </div>

          {step < 3 ? (
            <button
              type="button"
              id="next-step-btn"
              onClick={() => {
                if (step === 1 && !step1Valid) {
                  setError('Completá todos los campos requeridos');
                  return;
                }
                if (step === 2 && !rowsValid) {
                  setError('Corregí los errores en las marcaciones antes de continuar');
                  return;
                }
                if (step === 2 && rows.length === 0) {
                  setError('Debés agregar al menos una marcación');
                  return;
                }
                setError('');
                setStep((s) => (s + 1) as WizardStep);
              }}
              disabled={
                (step === 1 && !step1Valid) ||
                (step === 2 && !rowsValid)
              }
              className="btn-primary disabled:opacity-50"
            >
              Siguiente
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              id="submit-btn"
              onClick={handleSubmit}
              disabled={loading}
              className="btn-success"
            >
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Enviando...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Confirmar y Enviar
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
