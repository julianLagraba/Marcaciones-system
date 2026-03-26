'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function ExportPage() {
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState<any[] | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handlePreview = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (fechaDesde) params.set('fechaDesde', fechaDesde);
      if (fechaHasta) params.set('fechaHasta', fechaHasta);
      
      const res = await fetch(`/api/lotes?estado=APROBADO${fechaDesde ? `&fechaDesde=${fechaDesde}` : ''}${fechaHasta ? `&fechaHasta=${fechaHasta}` : ''}`);
      const data = await res.json();
      setPreviewData(data);
    } catch {
      showToast('Error al cargar la vista previa', 'error');
    } finally {
      setLoading(false);
    }
  };



  const totalMarcaciones = previewData
    ? previewData.reduce((acc, lote) => acc + (lote.marcaciones?.length || lote._count?.marcaciones || 0), 0)
    : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/admin" id="back-to-admin" className="btn-ghost">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Volver
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-dark-50 mb-1">Exportación a Excel</h1>
          <p className="text-dark-400 text-sm">
            Descargá un reporte con todas las marcaciones <span className="badge-aprobado text-xs">APROBADAS</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Panel de filtros */}
        <div className="md:col-span-1 space-y-5">
          <div className="card">
            <h2 className="text-base font-semibold text-dark-200 mb-4 flex items-center gap-2">
              <svg className="w-4 h-4 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              Filtros
            </h2>

            <div className="space-y-4">
              <div>
                <label htmlFor="fecha-desde" className="label">Fecha desde</label>
                <input
                  id="fecha-desde"
                  type="date"
                  value={fechaDesde}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="fecha-hasta" className="label">Fecha hasta</label>
                <input
                  id="fecha-hasta"
                  type="date"
                  value={fechaHasta}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  className="input-field"
                />
              </div>

              <button
                id="preview-btn"
                onClick={handlePreview}
                disabled={loading}
                className="btn-secondary w-full justify-center text-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Vista previa
              </button>

              <a
                id="export-btn"
                href={`/api/export?${fechaDesde ? `fechaDesde=${fechaDesde}` : ''}${fechaDesde && fechaHasta ? '&' : (fechaHasta ? '' : '')}${fechaHasta ? `fechaHasta=${fechaHasta}` : ''}`}
                download={`marcaciones_aprobadas_${new Date().toISOString().split('T')[0]}.xlsx`}
                className={`btn-primary w-full flex items-center justify-center ${
                  previewData === null || previewData.length === 0 ? 'opacity-50 pointer-events-none' : ''
                }`}
                onClick={() => {
                  setTimeout(() => showToast('Descarga iniciada exitosamente', 'success'), 500);
                }}
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Descargar Excel
              </a>
            </div>

            <div className="mt-5 pt-5 border-t border-dark-700">
              <p className="text-xs text-dark-500 font-medium uppercase tracking-wider mb-3">Info del archivo</p>
              <ul className="space-y-2 text-xs text-dark-400">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Solo marcaciones aprobadas
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-400" />
                  Columnas: DNI, Fecha, Hora, Reloj, Motivo, Responsable
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                  Formato .xlsx compatible con Excel
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Vista previa */}
        <div className="md:col-span-2">
          {previewData === null ? (
            <div className="card min-h-[400px] flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 bg-dark-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-10 h-10 text-dark-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <p className="text-dark-400 font-medium mb-2">Vista previa del reporte</p>
                <p className="text-dark-600 text-sm">Aplicá los filtros y hacé clic en <br />"Vista previa" para ver los datos</p>
              </div>
            </div>
          ) : previewData.length === 0 ? (
            <div className="card min-h-[400px] flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <p className="text-amber-400 font-medium mb-1">Sin datos para el período</p>
                <p className="text-dark-500 text-sm">No hay lotes aprobados en el rango de fechas seleccionado</p>
              </div>
            </div>
          ) : (
            <div className="card space-y-4 animate-fade-in">
              {/* Summary stats */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-dark-100">Vista previa del reporte</h3>
                  <p className="text-sm text-dark-400 mt-0.5">
                    {previewData.length} lotes aprobados · {totalMarcaciones} marcaciones totales
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-emerald-400">{totalMarcaciones}</p>
                  <p className="text-xs text-dark-500">marcaciones a exportar</p>
                </div>
              </div>

              {/* Tabla preview */}
              <div className="overflow-x-auto rounded-xl border border-dark-700 max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-dark-900 border-b border-dark-700">
                    <tr>
                      {['DNI', 'Fecha', 'Hora', 'Reloj', 'Motivo', 'Responsable'].map((h) => (
                        <th key={h} className="py-2.5 px-4 text-left text-xs font-semibold text-dark-500 uppercase whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-800">
                    {previewData.flatMap((lote) =>
                      (lote.marcaciones || []).map((m: any) => (
                        <tr key={`${lote.id}-${m.id}`} className="hover:bg-dark-800/50">
                          <td className="py-2 px-4 font-mono text-dark-200 text-xs">{m.dni}</td>
                          <td className="py-2 px-4 font-mono text-dark-300 text-xs">{m.fecha}</td>
                          <td className="py-2 px-4 font-mono text-dark-300 text-xs">{m.hora}</td>
                          <td className="py-2 px-4 text-dark-400 text-xs whitespace-nowrap">{lote.relojId}</td>
                          <td className="py-2 px-4 text-dark-400 text-xs whitespace-nowrap">
                            {lote.motivo === 'CORTE_LUZ' ? 'Corte de Luz' :
                             lote.motivo === 'FALLA_RELOJ' ? 'Falla de Reloj' : lote.motivo}
                          </td>
                          <td className="py-2 px-4 text-dark-400 text-xs whitespace-nowrap">{lote.user?.name || '-'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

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
