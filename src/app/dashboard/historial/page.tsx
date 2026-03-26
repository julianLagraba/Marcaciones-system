'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Lote {
  id: string;
  relojId: string;
  motivo: string;
  imagenUrl: string;
  estado: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
  motivoRechazo?: string;
  createdAt: string;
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

export default function HistorialPage() {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    fetchLotes();
  }, []);

  const fetchLotes = async () => {
    try {
      const res = await fetch('/api/lotes');
      const data = await res.json();
      setLotes(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = filter === 'all' ? lotes : lotes.filter((l) => l.estado === filter);

  const counts = {
    all: lotes.length,
    PENDIENTE: lotes.filter((l) => l.estado === 'PENDIENTE').length,
    APROBADO: lotes.filter((l) => l.estado === 'APROBADO').length,
    RECHAZADO: lotes.filter((l) => l.estado === 'RECHAZADO').length,
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-dark-50 mb-1">Mis Cargas</h1>
          <p className="text-dark-400 text-sm">Historial de todos tus lotes de marcaciones enviados.</p>
        </div>
        <Link href="/dashboard" id="new-load-link" className="btn-primary text-sm">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nueva carga
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total', count: counts.all, color: 'text-dark-200', bg: 'bg-dark-800 border-dark-700' },
          { label: 'Pendientes', count: counts.PENDIENTE, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
          { label: 'Aprobados', count: counts.APROBADO, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
          { label: 'Rechazados', count: counts.RECHAZADO, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
        ].map((stat) => (
          <div key={stat.label} className={`p-4 rounded-xl border ${stat.bg}`}>
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.count}</p>
            <p className="text-xs text-dark-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex gap-2 mb-6">
        {[
          { value: 'all', label: 'Todos' },
          { value: 'PENDIENTE', label: 'Pendientes' },
          { value: 'APROBADO', label: 'Aprobados' },
          { value: 'RECHAZADO', label: 'Rechazados' },
        ].map((f) => (
          <button
            key={f.value}
            id={`filter-${f.value}`}
            onClick={() => setFilter(f.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              filter === f.value
                ? 'bg-primary-600 text-white'
                : 'bg-dark-800 text-dark-400 hover:text-dark-100 border border-dark-700'
            }`}
          >
            {f.label}
            <span className={`ml-2 text-xs ${filter === f.value ? 'opacity-80' : 'text-dark-600'}`}>
              {f.value === 'all' ? counts.all : counts[f.value as keyof typeof counts]}
            </span>
          </button>
        ))}
      </div>

      {/* Lista de lotes */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card shimmer h-24 animate-pulse bg-dark-800" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-16">
          <div className="w-16 h-16 bg-dark-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-dark-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-dark-400 font-medium mb-2">
            {filter === 'all' ? 'No enviaste ninguna carga todavía' : `No tenés cargas ${filter.toLowerCase()}s`}
          </p>
          <p className="text-dark-600 text-sm mb-6">
            {filter === 'all' && 'Comenzá registrando las marcaciones del reloj que falló.'}
          </p>
          {filter === 'all' && (
            <Link href="/dashboard" className="btn-primary text-sm inline-flex">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Nueva carga
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((lote) => (
            <div
              key={lote.id}
              className="card hover:border-dark-600 transition-all duration-200 animate-fade-in"
            >
              <div className="flex items-start gap-4">
                {/* Imagen miniatura */}
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-dark-900 border border-dark-700 flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={lote.imagenUrl}
                    alt="Planilla"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-dark-100 text-sm">
                        {RELOJES_MAP[lote.relojId] || lote.relojId}
                      </p>
                      <p className="text-xs text-dark-500 mt-0.5">
                        {MOTIVOS_MAP[lote.motivo] || lote.motivo} •{' '}
                        {new Date(lote.createdAt).toLocaleDateString('es-AR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-xl font-bold text-dark-100">{lote._count.marcaciones}</p>
                        <p className="text-xs text-dark-500">marcaciones</p>
                      </div>
                      <span
                        className={
                          lote.estado === 'APROBADO'
                            ? 'badge-aprobado'
                            : lote.estado === 'RECHAZADO'
                            ? 'badge-rechazado'
                            : 'badge-pendiente'
                        }
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {lote.estado}
                      </span>
                    </div>
                  </div>

                  {lote.estado === 'RECHAZADO' && lote.motivoRechazo && (
                    <div className="mt-2 p-2.5 bg-red-500/10 border border-red-500/20 rounded-lg">
                      <p className="text-xs text-red-400">
                        <span className="font-semibold">Motivo de rechazo:</span> {lote.motivoRechazo}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
