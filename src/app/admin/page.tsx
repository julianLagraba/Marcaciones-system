'use client';

import { useEffect, useState, useCallback } from 'react';

interface Marcacion {
  id: string;
  dni: string;
  fecha: string;
  hora: string;
}

interface Lote {
  id: string;
  relojId: string;
  motivo: string;
  imagenUrl: string;
  estado: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
  motivoRechazo?: string;
  createdAt: string;
  user: { name: string; email: string };
  marcaciones: Marcacion[];
  _count: { marcaciones: number };
}

const RELOJES_MAP: Record<string, string> = {
  'REL-01': 'Reloj 01 - Entrada Principal',
  'REL-02': 'Reloj 02 - Planta Baja',
  'REL-03': 'Reloj 03 - Primer Piso',
  'REL-04': 'Reloj 04 - Sector Producción',
  'REL-05': 'Reloj 05 - Depósito',
  'REL-06': 'Reloj 06 - Administración',
};

const MOTIVOS_MAP: Record<string, string> = {
  'CORTE_LUZ': 'Corte de Luz',
  'FALLA_RELOJ': 'Falla de Reloj',
  'MANTENIMIENTO': 'Mantenimiento',
  'OTRO': 'Otro',
};

export default function AdminPage() {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLote, setSelectedLote] = useState<Lote | null>(null);
  const [filter, setFilter] = useState<string>('PENDIENTE');
  const [modalLoading, setModalLoading] = useState(false);
  const [rechazarModal, setRechazarModal] = useState(false);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [imageZoom, setImageZoom] = useState(false);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchLotes = useCallback(async () => {
    try {
      const url = filter === 'all' ? '/api/lotes' : `/api/lotes?estado=${filter}`;
      const res = await fetch(url);
      const data = await res.json();
      setLotes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    fetchLotes();
  }, [fetchLotes]);

  const handleAprobar = async (loteId: string) => {
    setModalLoading(true);
    try {
      const res = await fetch(`/api/lotes/${loteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: 'APROBADO' }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setLotes((prev) => prev.filter((l) => l.id !== loteId));
      setSelectedLote(null);
      showToast('Lote aprobado exitosamente', 'success');
    } catch {
      showToast('Error al aprobar el lote', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  const handleRechazar = async (loteId: string) => {
    if (!motivoRechazo.trim()) return;
    setModalLoading(true);
    try {
      const res = await fetch(`/api/lotes/${loteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: 'RECHAZADO', motivoRechazo }),
      });
      if (!res.ok) throw new Error();
      setLotes((prev) => prev.filter((l) => l.id !== loteId));
      setSelectedLote(null);
      setRechazarModal(false);
      setMotivoRechazo('');
      showToast('Lote rechazado', 'error');
    } catch {
      showToast('Error al rechazar el lote', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  const counts = {
    all: lotes.length,
    PENDIENTE: lotes.filter((l) => l.estado === 'PENDIENTE').length,
    APROBADO: lotes.filter((l) => l.estado === 'APROBADO').length,
    RECHAZADO: lotes.filter((l) => l.estado === 'RECHAZADO').length,
  };

  return (
    <div className="max-w-screen-xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-dark-50 mb-1">Dashboard de Auditoría</h1>
          <p className="text-dark-400 text-sm">Revisá y aprobá los lotes de marcaciones pendientes.</p>
        </div>
        <a href="/admin/export" id="go-export-link" className="btn-primary text-sm">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Exportar Excel
        </a>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { value: 'PENDIENTE', label: 'Pendientes', color: 'amber' },
          { value: 'APROBADO', label: 'Aprobados', color: 'emerald' },
          { value: 'RECHAZADO', label: 'Rechazados', color: 'red' },
          { value: 'all', label: 'Todos', color: 'blue' },
        ].map((f) => (
          <button
            key={f.value}
            id={`admin-filter-${f.value.toLowerCase()}`}
            onClick={() => {
              setFilter(f.value);
              setSelectedLote(null);
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              filter === f.value
                ? 'bg-primary-600 text-white'
                : 'bg-dark-800 text-dark-400 hover:text-dark-100 border border-dark-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Lista de lotes */}
        <div className="lg:col-span-2 space-y-3">
          {loading ? (
            <>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="card h-28 animate-pulse bg-dark-800 border-dark-700" />
              ))}
            </>
          ) : lotes.length === 0 ? (
            <div className="card text-center py-12">
              <div className="w-12 h-12 bg-dark-700 rounded-xl flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-dark-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <p className="text-dark-400 text-sm">No hay lotes {filter !== 'all' ? filter.toLowerCase() + 's' : ''}</p>
            </div>
          ) : (
            lotes.map((lote) => (
              <button
                key={lote.id}
                id={`lote-card-${lote.id}`}
                onClick={() => setSelectedLote(lote)}
                className={`w-full text-left card transition-all duration-200 ${
                  selectedLote?.id === lote.id
                    ? 'border-primary-500/50 bg-primary-500/5'
                    : 'hover:border-dark-600 hover:bg-dark-750 cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-dark-900 border border-dark-700 flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={lote.imagenUrl}
                      alt=""
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-dark-100 truncate">
                          {RELOJES_MAP[lote.relojId] || lote.relojId}
                        </p>
                        <p className="text-xs text-dark-500 truncate">
                          {lote.user.name} • {MOTIVOS_MAP[lote.motivo] || lote.motivo}
                        </p>
                      </div>
                      <span
                        className={`flex-shrink-0 ${
                          lote.estado === 'APROBADO'
                            ? 'badge-aprobado'
                            : lote.estado === 'RECHAZADO'
                            ? 'badge-rechazado'
                            : 'badge-pendiente'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {lote.estado}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-dark-500">
                        {new Date(lote.createdAt).toLocaleDateString('es-AR')}
                      </span>
                      <span className="text-xs font-semibold text-primary-400">
                        {lote._count.marcaciones} marcaciones
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Panel de detalle */}
        <div className="lg:col-span-3">
          {!selectedLote ? (
            <div className="card h-full min-h-[400px] flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 bg-dark-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-dark-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
                <p className="text-dark-400 font-medium">Seleccioná un lote</p>
                <p className="text-dark-600 text-sm mt-1">para ver el detalle y tomar acciones</p>
              </div>
            </div>
          ) : (
            <div className="card space-y-5 animate-slide-in-right">
              {/* Header del detalle */}
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-dark-100">
                    {RELOJES_MAP[selectedLote.relojId] || selectedLote.relojId}
                  </h2>
                  <p className="text-sm text-dark-400">
                    Enviado por <span className="text-dark-300 font-medium">{selectedLote.user.name}</span>{' '}
                    el {new Date(selectedLote.createdAt).toLocaleDateString('es-AR', {
                      day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}
                  </p>
                </div>
                <span
                  className={
                    selectedLote.estado === 'APROBADO'
                      ? 'badge-aprobado'
                      : selectedLote.estado === 'RECHAZADO'
                      ? 'badge-rechazado'
                      : 'badge-pendiente'
                  }
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {selectedLote.estado}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-sm">
                <div className="p-3 bg-dark-900 rounded-xl border border-dark-700">
                  <p className="text-dark-500 text-xs mb-1">Motivo</p>
                  <p className="font-medium text-dark-200">{MOTIVOS_MAP[selectedLote.motivo] || selectedLote.motivo}</p>
                </div>
                <div className="p-3 bg-dark-900 rounded-xl border border-dark-700">
                  <p className="text-dark-500 text-xs mb-1">Responsable</p>
                  <p className="font-medium text-dark-200 truncate">{selectedLote.user.name}</p>
                </div>
                <div className="p-3 bg-dark-900 rounded-xl border border-dark-700">
                  <p className="text-dark-500 text-xs mb-1">Marcaciones</p>
                  <p className="font-bold text-primary-400 text-lg leading-none">{selectedLote.marcaciones.length}</p>
                </div>
              </div>

              {/* Imagen de la planilla */}
              <div>
                <p className="text-xs text-dark-500 font-semibold uppercase tracking-wider mb-2">
                  Planilla firmada
                </p>
                <div
                  className="relative rounded-xl overflow-hidden border border-dark-700 cursor-zoom-in bg-dark-900"
                  style={{ maxHeight: '200px' }}
                  onClick={() => setImageZoom(true)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedLote.imagenUrl}
                    alt="Planilla firmada"
                    className="w-full object-contain"
                    style={{ maxHeight: '200px' }}
                  />
                  <div className="absolute inset-0 bg-black/20 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white text-xs bg-black/50 px-3 py-1.5 rounded-full">
                      🔍 Ver en grande
                    </span>
                  </div>
                </div>
              </div>

              {/* Tabla de marcaciones */}
              <div>
                <p className="text-xs text-dark-500 font-semibold uppercase tracking-wider mb-2">
                  Detalle de marcaciones
                </p>
                <div className="max-h-52 overflow-y-auto rounded-xl border border-dark-700">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-dark-900 border-b border-dark-700">
                      <tr>
                        <th className="py-2 px-4 text-left text-xs font-semibold text-dark-500 uppercase">#</th>
                        <th className="py-2 px-4 text-left text-xs font-semibold text-dark-500 uppercase">DNI</th>
                        <th className="py-2 px-4 text-left text-xs font-semibold text-dark-500 uppercase">Fecha</th>
                        <th className="py-2 px-4 text-left text-xs font-semibold text-dark-500 uppercase">Hora</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-800">
                      {selectedLote.marcaciones.map((m, i) => (
                        <tr key={m.id} className="hover:bg-dark-800/50">
                          <td className="py-2 px-4 text-dark-500 text-xs">{i + 1}</td>
                          <td className="py-2 px-4 font-mono text-dark-200">{m.dni}</td>
                          <td className="py-2 px-4 font-mono text-dark-300">{m.fecha}</td>
                          <td className="py-2 px-4 font-mono text-dark-300">{m.hora}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Motivo de rechazo (si aplica) */}
              {selectedLote.estado === 'RECHAZADO' && selectedLote.motivoRechazo && (
                <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                  <p className="text-sm text-red-300">
                    <span className="font-semibold">Motivo de rechazo:</span> {selectedLote.motivoRechazo}
                  </p>
                </div>
              )}

              {/* Acciones (solo para pendientes) */}
              {selectedLote.estado === 'PENDIENTE' && (
                <div className="flex gap-3 pt-2 border-t border-dark-700">
                  <button
                    id="aprobar-btn"
                    onClick={() => handleAprobar(selectedLote.id)}
                    disabled={modalLoading}
                    className="btn-success flex-1 justify-center"
                  >
                    {modalLoading ? (
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                    Aprobar lote
                  </button>
                  <button
                    id="rechazar-btn"
                    onClick={() => setRechazarModal(true)}
                    disabled={modalLoading}
                    className="btn-danger flex-1 justify-center"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Rechazar lote
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal de rechazo */}
      {rechazarModal && selectedLote && (
        <div className="modal-overlay" onClick={() => setRechazarModal(false)}>
          <div
            className="modal-content max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-red-500/20 border border-red-500/30 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold text-dark-100">Rechazar lote</h3>
                <p className="text-xs text-dark-400">Ingresá el motivo del rechazo (obligatorio)</p>
              </div>
            </div>
            <textarea
              id="motivo-rechazo-input"
              value={motivoRechazo}
              onChange={(e) => setMotivoRechazo(e.target.value)}
              placeholder="Ej: Las marcaciones no coinciden con los registros del día..."
              rows={4}
              className="input-field resize-none mb-5"
              autoFocus
            />
            <div className="flex gap-3">
              <button
                id="confirmar-rechazo-btn"
                onClick={() => handleRechazar(selectedLote.id)}
                disabled={!motivoRechazo.trim() || modalLoading}
                className="btn-danger flex-1 justify-center disabled:opacity-50"
              >
                {modalLoading ? 'Rechazando...' : 'Confirmar rechazo'}
              </button>
              <button
                id="cancelar-rechazo-btn"
                onClick={() => { setRechazarModal(false); setMotivoRechazo(''); }}
                className="btn-secondary"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal zoom imagen */}
      {imageZoom && selectedLote && (
        <div className="modal-overlay" onClick={() => setImageZoom(false)}>
          <div className="max-w-3xl w-full p-4" onClick={(e) => e.stopPropagation()}>
            <div className="relative">
              <button
                onClick={() => setImageZoom(false)}
                className="absolute top-3 right-3 z-10 w-8 h-8 bg-black/70 rounded-full flex items-center justify-center text-white hover:bg-black transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedLote.imagenUrl}
                alt="Planilla firmada"
                className="w-full rounded-xl"
                style={{ maxHeight: '85vh', objectFit: 'contain' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`toast ${
            toast.type === 'success'
              ? 'border-emerald-500/30 text-emerald-300'
              : 'border-red-500/30 text-red-300'
          }`}
        >
          {toast.type === 'success' ? (
            <svg className="w-5 h-5 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          )}
          {toast.msg}
        </div>
      )}
    </div>
  );
}
