'use client';

import { useState, useRef, useCallback } from 'react';
import { validateDNI, validateFecha, validateHora, type MarcacionRow } from '@/lib/validations';

interface DataGridProps {
  rows: MarcacionRow[];
  onChange: (rows: MarcacionRow[]) => void;
}

type FieldKey = 'dni' | 'fecha' | 'hora';

// ─────────────────────────────────────────────
// AUTO-CORRECCIÓN INTELIGENTE
// Retorna { value, fixed, error }
// · fixed=true  → se corrigió silenciosamente, no hay error
// · error≠''    → no se pudo corregir, mostrar mensaje grave
// ─────────────────────────────────────────────

interface CleanResult {
  value: string;
  fixed: boolean;   // se autocorrigió (mostrar icono ámbar)
  error: string;    // error grave que el usuario debe resolver
}

/** DNI: quita puntos, espacios y guiones; valida 7-8 dígitos */
function cleanDNI(raw: string): CleanResult {
  if (!raw.trim()) return { value: '', fixed: false, error: '' };

  // Quitar separadores comunes (puntos, espacios, guiones, comas)
  const cleaned = raw.replace(/[.\s\-,]/g, '');
  const onlyDigits = /^\d+$/.test(cleaned);

  if (!onlyDigits) {
    return { value: raw, fixed: false, error: 'Solo se permiten números (sin letras)' };
  }

  if (cleaned.length < 6) {
    return { value: cleaned, fixed: false, error: 'DNI muy corto — debe tener 7 u 8 dígitos' };
  }
  if (cleaned.length > 8) {
    return { value: cleaned, fixed: false, error: 'DNI muy largo — debe tener 7 u 8 dígitos' };
  }

  const wasFixed = cleaned !== raw.trim();
  return { value: cleaned, fixed: wasFixed, error: '' };
}

/** FECHA: intenta parsear múltiples formatos y normalizar a DD/MM/AA */
function cleanFecha(raw: string): CleanResult {
  if (!raw.trim()) return { value: '', fixed: false, error: '' };

  const s = raw.trim();

  // Ya tiene el formato correcto DD/MM/AA
  if (/^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{2}$/.test(s)) {
    return { value: s, fixed: false, error: '' };
  }

  // Separadores posibles: / . - espacio
  const parts = s.split(/[\/\.\-\s]+/);

  if (parts.length >= 3) {
    let [d, m, y] = parts;

    // Año de 4 dígitos → tomar los últimos 2
    if (y && y.length === 4) {
      y = y.slice(2);
    }

    // Padding
    d = d.padStart(2, '0');
    m = m.padStart(2, '0');

    const formatted = `${d}/${m}/${y}`;
    if (/^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{2}$/.test(formatted)) {
      return { value: formatted, fixed: true, error: '' };
    }
  }

  // Solo dígitos (ej: 250326 → 25/03/26, o 25032026)
  const digits = s.replace(/\D/g, '');
  if (digits.length === 6) {
    const f = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 6)}`;
    if (/^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{2}$/.test(f)) {
      return { value: f, fixed: true, error: '' };
    }
  }
  if (digits.length === 8) {
    // Puede ser DDMMYYYY
    const f = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(6, 8)}`;
    if (/^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{2}$/.test(f)) {
      return { value: f, fixed: true, error: '' };
    }
  }

  return {
    value: s,
    fixed: false,
    error: 'Formato inválido — se esperaba DD/MM/AA (ej: 25/03/26)',
  };
}

/** HORA: quita segundos, normaliza separadores, valida 00-23 : 00-59 */
function cleanHora(raw: string): CleanResult {
  if (!raw.trim()) return { value: '', fixed: false, error: '' };

  const s = raw.trim();

  // Ya tiene el formato correcto HH:MM
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) {
    return { value: s, fixed: false, error: '' };
  }

  // Quitar segundos: HH:MM:SS → HH:MM
  const withSeconds = s.match(/^(\d{1,2})[:\.](\d{2})[:\.](\d{2})$/);
  if (withSeconds) {
    const hh = withSeconds[1].padStart(2, '0');
    const mm = withSeconds[2];
    const formatted = `${hh}:${mm}`;
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(formatted)) {
      return { value: formatted, fixed: true, error: '' };
    }
  }

  // Separador diferente (punto, coma, espacio)
  const altSep = s.match(/^(\d{1,2})[\.h\s,](\d{2})$/);
  if (altSep) {
    const hh = altSep[1].padStart(2, '0');
    const mm = altSep[2];
    const formatted = `${hh}:${mm}`;
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(formatted)) {
      return { value: formatted, fixed: true, error: '' };
    }
  }

  // Solo dígitos (ej: 0830 → 08:30)
  const digits = s.replace(/\D/g, '');
  if (digits.length === 4) {
    const formatted = `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(formatted)) {
      return { value: formatted, fixed: true, error: '' };
    }
  }

  // Hora sin minutos (ej: "8" → "08:00")
  if (/^\d{1,2}$/.test(s)) {
    const hh = parseInt(s, 10);
    if (hh >= 0 && hh <= 23) {
      return { value: `${String(hh).padStart(2, '0')}:00`, fixed: true, error: '' };
    }
  }

  return {
    value: s,
    fixed: false,
    error: 'Formato inválido — se esperaba HH:MM (ej: 08:30)',
  };
}

function autoClean(field: FieldKey, raw: string): CleanResult {
  if (field === 'dni') return cleanDNI(raw);
  if (field === 'fecha') return cleanFecha(raw);
  if (field === 'hora') return cleanHora(raw);
  return { value: raw, fixed: false, error: '' };
}

// ─────────────────────────────────────────────
// PARSEO DE PEGADO DESDE EXCEL
// Excel copia como TSV (tab-separated), cada fila separada por \n
// ─────────────────────────────────────────────

interface ParsedPasteResult {
  rows: Array<{ dni: string; fecha: string; hora: string }>;
  stats: { total: number; autocorrected: number; errors: number };
}

function parseExcelPaste(text: string): ParsedPasteResult {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim() !== '');

  const rows: Array<{ dni: string; fecha: string; hora: string }> = [];
  let autocorrected = 0;
  let errors = 0;

  for (const line of lines) {
    // Separadores: tab (Excel nativo), punto y coma (CSV europeo), coma
    const cols = line.split(/\t|;/).map((c) => c.trim().replace(/^"|"$/g, ''));

    if (cols.length < 3) {
      // Intentar separar por espacios múltiples si viene en menos columnas
      const spaceSplit = line.trim().split(/\s{2,}/);
      if (spaceSplit.length >= 3) {
        cols.splice(0, cols.length, ...spaceSplit.map((c) => c.trim()));
      } else if (spaceSplit.length === 1) {
        // todo en una celda, ignorar
        continue;
      }
    }

    if (cols.length < 3) continue;

    // Detectar si la primera columna es número de fila/índice (descartar)
    let startCol = 0;
    if (cols.length > 3 && /^\d{1,4}$/.test(cols[0]) && cols[0].length <= 4) {
      // Índice de fila numérico, saltar
      startCol = 1;
    }

    const rawDni = cols[startCol] || '';
    const rawFecha = cols[startCol + 1] || '';
    const rawHora = cols[startCol + 2] || '';

    // Saltar filas que parecen encabezados
    if (
      /^(dni|documento|doc|legajo)/i.test(rawDni) ||
      /^(fecha|date|día)/i.test(rawFecha) ||
      /^(hora|time|horario)/i.test(rawHora)
    ) {
      continue;
    }

    const cDni = cleanDNI(rawDni);
    const cFecha = cleanFecha(rawFecha);
    const cHora = cleanHora(rawHora);

    if (cDni.fixed || cFecha.fixed || cHora.fixed) autocorrected++;
    if (cDni.error || cFecha.error || cHora.error) errors++;

    rows.push({
      dni: cDni.value,
      fecha: cFecha.value,
      hora: cHora.value,
    });
  }

  return { rows, stats: { total: rows.length, autocorrected, errors } };
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

function createEmptyRow(): MarcacionRow {
  return { id: generateId(), dni: '', fecha: '', hora: '' };
}

// ─────────────────────────────────────────────
// COMPONENTE
// ─────────────────────────────────────────────

interface CellMeta {
  error: string;
  fixed: boolean;
}

export default function DataGrid({ rows, onChange }: DataGridProps) {
  // meta[rowId][field] = { error, fixed }
  const [meta, setMeta] = useState<Record<string, Record<FieldKey, CellMeta>>>({});
  const [pasteToast, setPasteToast] = useState<{
    total: number; autocorrected: number; errors: number;
  } | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const tableRef = useRef<HTMLDivElement>(null);

  const applyMeta = useCallback(
    (id: string, field: FieldKey, result: CleanResult) => {
      setMeta((prev) => ({
        ...prev,
        [id]: {
          ...(prev[id] || { dni: { error: '', fixed: false }, fecha: { error: '', fixed: false }, hora: { error: '', fixed: false } }),
          [field]: { error: result.error, fixed: result.fixed },
        },
      }));
    },
    []
  );

  const addRow = useCallback(() => {
    onChange([...rows, createEmptyRow()]);
  }, [rows, onChange]);

  const removeRow = useCallback(
    (id: string) => {
      onChange(rows.filter((r) => r.id !== id));
      setMeta((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    },
    [rows, onChange]
  );

  const updateCell = useCallback(
    (id: string, field: FieldKey, rawValue: string) => {
      // Mientras escribe, solo aplicar formato suave (no auto-corregir aún)
      let displayed = rawValue;
      if (field === 'dni') displayed = rawValue.replace(/[.\s\-,]/g, '').replace(/\D/g, '').slice(0, 8);
      if (field === 'fecha') {
        const digits = rawValue.replace(/\D/g, '');
        if (digits.length <= 2) displayed = digits;
        else if (digits.length <= 4) displayed = `${digits.slice(0, 2)}/${digits.slice(2)}`;
        else displayed = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 6)}`;
      }
      if (field === 'hora') {
        const digits = rawValue.replace(/\D/g, '');
        if (digits.length <= 2) displayed = digits;
        else displayed = `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
      }

      onChange(rows.map((r) => (r.id === id ? { ...r, [field]: displayed } : r)));

      // Validar en tiempo real (sin auto-corregir mientras teclea)
      const result = autoClean(field, displayed);
      applyMeta(id, field, result);
    },
    [rows, onChange, applyMeta]
  );

  /** Al salir de un campo (blur), aplicar auto-corrección completa */
  const handleBlur = useCallback(
    (id: string, field: FieldKey, currentValue: string) => {
      const result = autoClean(field, currentValue);
      if (result.value !== currentValue) {
        onChange(rows.map((r) => (r.id === id ? { ...r, [field]: result.value } : r)));
      }
      applyMeta(id, field, result);
    },
    [rows, onChange, applyMeta]
  );

  /** Manejar pegado desde Excel en cualquier celda */
  const handlePaste = useCallback(
    (e: React.ClipboardEvent, rowIndex: number, field: FieldKey) => {
      const text = e.clipboardData.getData('text/plain');
      const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter((l) => l.trim());

      // Si hay más de una línea O la línea tiene tabs → es pegado masivo de Excel
      const looksLikeTable = lines.length > 1 || lines[0]?.includes('\t');
      if (!looksLikeTable) return; // dejar que el input maneje el pegado normal

      e.preventDefault();

      const { rows: parsed, stats } = parseExcelPaste(text);
      if (parsed.length === 0) return;

      // Insertar a partir de la fila actual, reemplazando vacías y agregando las nuevas
      const newRows = [...rows];
      const newMeta: Record<string, Record<FieldKey, CellMeta>> = { ...meta };

      parsed.forEach((p, i) => {
        const targetIndex = rowIndex + i;
        const id = generateId();

        const dniRes = autoClean('dni', p.dni);
        const fechaRes = autoClean('fecha', p.fecha);
        const horaRes = autoClean('hora', p.hora);

        const newRow: MarcacionRow = {
          id,
          dni: dniRes.value,
          fecha: fechaRes.value,
          hora: horaRes.value,
        };

        newMeta[id] = {
          dni: { error: dniRes.error, fixed: dniRes.fixed },
          fecha: { error: fechaRes.error, fixed: fechaRes.fixed },
          hora: { error: horaRes.error, fixed: horaRes.fixed },
        };

        if (targetIndex < newRows.length) {
          // Reemplazar fila existente vacía o insertar
          newRows[targetIndex] = newRow;
        } else {
          newRows.push(newRow);
        }
      });

      onChange(newRows);
      setMeta(newMeta);

      // Mostrar estadísticas del pegado
      setPasteToast(stats);
      setTimeout(() => setPasteToast(null), 5000);
    },
    [rows, meta, onChange]
  );

  /** Manejar pegado en el área general de la tabla (cuando no hay celda activa) */
  const handleTablePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const text = e.clipboardData.getData('text/plain');
      const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter((l) => l.trim());
      if (lines.length === 0) return;

      e.preventDefault();
      const { rows: parsed, stats } = parseExcelPaste(text);
      if (parsed.length === 0) return;

      const newMeta: Record<string, Record<FieldKey, CellMeta>> = {};
      const newRows: MarcacionRow[] = parsed.map((p) => {
        const id = generateId();
        const dniRes = autoClean('dni', p.dni);
        const fechaRes = autoClean('fecha', p.fecha);
        const horaRes = autoClean('hora', p.hora);

        newMeta[id] = {
          dni: { error: dniRes.error, fixed: dniRes.fixed },
          fecha: { error: fechaRes.error, fixed: fechaRes.fixed },
          hora: { error: horaRes.error, fixed: horaRes.fixed },
        };

        return { id, dni: dniRes.value, fecha: fechaRes.value, hora: horaRes.value };
      });

      // Si había únicamente filas vacías, reemplazarlas; si no, agregar al final
      const hasContent = rows.some((r) => r.dni || r.fecha || r.hora);
      onChange(hasContent ? [...rows, ...newRows] : newRows);
      setMeta(newMeta);

      setPasteToast(stats);
      setTimeout(() => setPasteToast(null), 5000);
    },
    [rows, onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, rowIndex: number, field: FieldKey) => {
      const fields: FieldKey[] = ['dni', 'fecha', 'hora'];
      const fieldIndex = fields.indexOf(field);

      if (e.key === 'Tab' || e.key === 'ArrowRight') {
        if (e.key === 'ArrowRight' && !(e.target as HTMLInputElement).selectionStart === (e.target as HTMLInputElement).value.length) return;
        e.preventDefault();
        if (fieldIndex < fields.length - 1) {
          inputRefs.current[`${rows[rowIndex].id}-${fields[fieldIndex + 1]}`]?.focus();
        } else if (rowIndex < rows.length - 1) {
          inputRefs.current[`${rows[rowIndex + 1].id}-dni`]?.focus();
        } else {
          addRow();
          setTimeout(() => {
            const lastInput = Object.values(inputRefs.current).filter(Boolean).pop();
            lastInput?.focus();
          }, 50);
        }
      } else if (e.key === 'ArrowLeft') {
        if (fieldIndex > 0 && (e.target as HTMLInputElement).selectionStart === 0) {
          e.preventDefault();
          inputRefs.current[`${rows[rowIndex].id}-${fields[fieldIndex - 1]}`]?.focus();
        }
      } else if (e.key === 'ArrowUp' && rowIndex > 0) {
        e.preventDefault();
        inputRefs.current[`${rows[rowIndex - 1].id}-${field}`]?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (rowIndex < rows.length - 1) {
          inputRefs.current[`${rows[rowIndex + 1].id}-${field}`]?.focus();
        } else {
          addRow();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (rowIndex < rows.length - 1) {
          inputRefs.current[`${rows[rowIndex + 1].id}-dni`]?.focus();
        } else {
          addRow();
        }
      } else if (e.key === 'Delete' && e.altKey) {
        e.preventDefault();
        removeRow(rows[rowIndex].id);
      }
    },
    [rows, addRow, removeRow]
  );

  // Contadores globales
  const totalErrors = rows.filter((r) => {
    const m = meta[r.id];
    return (
      (r.dni && !validateDNI(r.dni)) ||
      (r.fecha && !validateFecha(r.fecha)) ||
      (r.hora && !validateHora(r.hora)) ||
      m?.dni?.error || m?.fecha?.error || m?.hora?.error
    );
  }).length;

  const totalFixed = rows.filter((r) => {
    const m = meta[r.id];
    return m && (m.dni?.fixed || m.fecha?.fixed || m.hora?.fixed);
  }).length;

  const allValid = rows.length > 0 && totalErrors === 0 && rows.every((r) => r.dni && r.fecha && r.hora);

  const getCellStyle = (row: MarcacionRow, field: FieldKey) => {
    const value = row[field];
    const m = meta[row.id]?.[field];
    const hasError = m?.error || (value && field === 'dni' && !validateDNI(value)) || (value && field === 'fecha' && !validateFecha(value)) || (value && field === 'hora' && !validateHora(value));
    const isFixed = m?.fixed;
    const isValid = value && !hasError;

    if (hasError) return 'border-red-500/60 text-red-300 focus:border-red-500 bg-red-500/5';
    if (isFixed) return 'border-amber-500/50 text-amber-200 focus:border-amber-500 bg-amber-500/5';
    if (isValid) return 'border-emerald-500/30 text-emerald-300 focus:border-emerald-500 bg-emerald-500/5';
    return 'border-dark-700 text-dark-200 focus:border-primary-500';
  };

  const getCellError = (row: MarcacionRow, field: FieldKey): string => {
    const m = meta[row.id]?.[field];
    if (m?.error) return m.error;
    const value = row[field];
    if (!value) return '';
    if (field === 'dni' && !validateDNI(value)) return 'DNI inválido — debe tener 7 u 8 dígitos';
    if (field === 'fecha' && !validateFecha(value)) return 'Formato inválido — se esperaba DD/MM/AA';
    if (field === 'hora' && !validateHora(value)) return 'Formato inválido — se esperaba HH:MM';
    return '';
  };

  const isFixed = (row: MarcacionRow, field: FieldKey) => meta[row.id]?.[field]?.fixed || false;

  return (
    <div className="space-y-4">
      {/* Info bar */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm text-dark-400">
            <span className="font-semibold text-dark-200">{rows.length}</span> marcaciones
          </span>
          {totalErrors > 0 && (
            <span className="badge-rechazado text-xs">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {totalErrors} con errores
            </span>
          )}
          {totalFixed > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/20 text-amber-400 text-xs font-semibold rounded-full border border-amber-500/30">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
              </svg>
              {totalFixed} autocorregidos
            </span>
          )}
          {allValid && (
            <span className="badge-aprobado text-xs">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Todo válido
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-dark-500">
          <span className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 bg-dark-700 rounded text-dark-400">Tab</kbd>
            /
            <kbd className="px-1.5 py-0.5 bg-dark-700 rounded text-dark-400">↵</kbd>
            navegar
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 bg-dark-700 rounded text-dark-400">Ctrl+V</kbd>
            pegar desde Excel
          </span>
        </div>
      </div>

      {/* Banner de pegado masivo (cuando no hay filas) */}
      {rows.length === 0 && (
        <div
          className="border-2 border-dashed border-primary-500/30 rounded-xl p-8 text-center cursor-pointer hover:border-primary-500/60 hover:bg-primary-500/5 transition-all"
          onPaste={handleTablePaste}
          tabIndex={0}
          id="paste-zone"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 bg-primary-500/10 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-dark-300">
                Pegá acá tu tabla de Excel{' '}
                <kbd className="px-1.5 py-0.5 bg-dark-700 rounded text-dark-300 text-xs">Ctrl+V</kbd>
              </p>
              <p className="text-xs text-dark-500 mt-1">
                Columnas esperadas: <span className="font-mono text-dark-400">DNI · FECHA · HORA</span>
                <br />
                o agregá filas manualmente con el botón de abajo
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tabla */}
      {rows.length > 0 && (
        <div
          ref={tableRef}
          className="overflow-x-auto rounded-xl border border-dark-700"
          onPaste={handleTablePaste}
        >
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-dark-900 border-b border-dark-700">
                <th className="w-10 py-3 px-3 text-center text-xs font-semibold text-dark-500 uppercase tracking-wider">#</th>
                <th className="py-3 px-3 text-left text-xs font-semibold text-dark-500 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-400" />
                    DNI
                    <span className="text-dark-600 normal-case font-normal">(7-8 dígitos)</span>
                  </div>
                </th>
                <th className="py-3 px-3 text-left text-xs font-semibold text-dark-500 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-purple-400" />
                    FECHA
                    <span className="text-dark-600 normal-case font-normal">(DD/MM/AA)</span>
                  </div>
                </th>
                <th className="py-3 px-3 text-left text-xs font-semibold text-dark-500 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    HORA
                    <span className="text-dark-600 normal-case font-normal">(HH:MM)</span>
                  </div>
                </th>
                <th className="w-10 py-3 px-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-800">
              {rows.map((row, rowIndex) => {
                const rowHasContent = row.dni || row.fecha || row.hora;
                const rowHasError = ['dni', 'fecha', 'hora'].some((f) => getCellError(row, f as FieldKey));
                const rowIsFixed = ['dni', 'fecha', 'hora'].some((f) => isFixed(row, f as FieldKey));
                const rowIsValid = rowHasContent && !rowHasError && validateDNI(row.dni) && validateFecha(row.fecha) && validateHora(row.hora);

                return (
                  <tr
                    key={row.id}
                    className={`group transition-colors hover:bg-dark-800/30 ${
                      rowHasError ? 'bg-red-500/5' :
                      rowIsFixed ? 'bg-amber-500/5' :
                      rowIsValid ? 'bg-emerald-500/5' : ''
                    }`}
                  >
                    {/* Índice */}
                    <td className="py-1.5 px-3 text-center text-xs text-dark-600 font-mono">
                      {rowIndex + 1}
                    </td>

                    {/* DNI */}
                    <td className="py-1 px-1.5">
                      <CellInput
                        id={`cell-${rowIndex}-dni`}
                        refKey={`${row.id}-dni`}
                        inputRefs={inputRefs}
                        value={row.dni}
                        placeholder="12345678"
                        maxLength={8}
                        inputMode="numeric"
                        styleClass={getCellStyle(row, 'dni')}
                        error={getCellError(row, 'dni')}
                        fixed={isFixed(row, 'dni')}
                        onChange={(v) => updateCell(row.id, 'dni', v)}
                        onBlur={(v) => handleBlur(row.id, 'dni', v)}
                        onKeyDown={(e) => handleKeyDown(e, rowIndex, 'dni')}
                        onPaste={(e) => handlePaste(e, rowIndex, 'dni')}
                      />
                    </td>

                    {/* FECHA */}
                    <td className="py-1 px-1.5">
                      <CellInput
                        id={`cell-${rowIndex}-fecha`}
                        refKey={`${row.id}-fecha`}
                        inputRefs={inputRefs}
                        value={row.fecha}
                        placeholder="DD/MM/AA"
                        maxLength={8}
                        styleClass={getCellStyle(row, 'fecha')}
                        error={getCellError(row, 'fecha')}
                        fixed={isFixed(row, 'fecha')}
                        onChange={(v) => updateCell(row.id, 'fecha', v)}
                        onBlur={(v) => handleBlur(row.id, 'fecha', v)}
                        onKeyDown={(e) => handleKeyDown(e, rowIndex, 'fecha')}
                        onPaste={(e) => handlePaste(e, rowIndex, 'fecha')}
                      />
                    </td>

                    {/* HORA */}
                    <td className="py-1 px-1.5">
                      <CellInput
                        id={`cell-${rowIndex}-hora`}
                        refKey={`${row.id}-hora`}
                        inputRefs={inputRefs}
                        value={row.hora}
                        placeholder="HH:MM"
                        maxLength={8}
                        styleClass={getCellStyle(row, 'hora')}
                        error={getCellError(row, 'hora')}
                        fixed={isFixed(row, 'hora')}
                        onChange={(v) => updateCell(row.id, 'hora', v)}
                        onBlur={(v) => handleBlur(row.id, 'hora', v)}
                        onKeyDown={(e) => handleKeyDown(e, rowIndex, 'hora')}
                        onPaste={(e) => handlePaste(e, rowIndex, 'hora')}
                      />
                    </td>

                    {/* Eliminar */}
                    <td className="py-1.5 px-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        id={`delete-row-${rowIndex}`}
                        className="opacity-0 group-hover:opacity-100 w-7 h-7 flex items-center justify-center rounded-lg text-dark-600 hover:text-red-400 hover:bg-red-500/10 transition-all"
                        title="Eliminar (Alt+Delete)"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          id="add-row-btn"
          onClick={addRow}
          className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-primary-400 border border-primary-500/30 rounded-xl hover:bg-primary-500/10 transition-all duration-200 group"
        >
          <svg className="w-4 h-4 group-hover:rotate-90 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Agregar fila
        </button>

        {rows.length > 0 && (
          <button
            type="button"
            id="clear-all-btn"
            onClick={() => { onChange([]); setMeta({}); }}
            className="btn-ghost text-xs text-dark-500 hover:text-red-400"
          >
            Limpiar todo
          </button>
        )}
      </div>

      {/* Leyenda de colores */}
      {rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-dark-500 px-1">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded border border-emerald-500/30 bg-emerald-500/20" />
            Válido
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded border border-amber-500/50 bg-amber-500/20" />
            Autocorregido (verificar)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded border border-red-500/60 bg-red-500/10" />
            Error — requiere corrección manual
          </span>
        </div>
      )}

      {/* Alert de errores */}
      {rows.length > 0 && totalErrors > 0 && (
        <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-xl animate-fade-in">
          <svg className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div>
            <p className="text-sm text-red-300 font-medium">
              {totalErrors} marcación{totalErrors > 1 ? 'es tienen' : ' tiene'} errores que requieren corrección manual
            </p>
            <p className="text-xs text-red-400/70 mt-0.5">
              Las celdas rojas muestran el mensaje de error debajo. Corregí los datos antes de continuar.
            </p>
          </div>
        </div>
      )}

      {/* Toast de pegado masivo */}
      {pasteToast && (
        <div className="fixed bottom-6 right-6 z-50 animate-slide-up">
          <div className="bg-dark-800 border border-dark-700 rounded-2xl shadow-2xl p-4 min-w-72">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-primary-500/20 border border-primary-500/30 rounded-xl flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-dark-100">
                  {pasteToast.total} filas importadas desde Excel
                </p>
                <div className="mt-2 space-y-1">
                  {pasteToast.autocorrected > 0 && (
                    <p className="text-xs text-amber-400 flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                      </svg>
                      {pasteToast.autocorrected} autocorregidos (verificar celdas en amarillo)
                    </p>
                  )}
                  {pasteToast.errors > 0 && (
                    <p className="text-xs text-red-400 flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {pasteToast.errors} requieren corrección manual (celdas en rojo)
                    </p>
                  )}
                  {pasteToast.autocorrected === 0 && pasteToast.errors === 0 && (
                    <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Todos los datos son válidos
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// Sub-componente: celda de input con tooltip de error
// ─────────────────────────────────────────────

interface CellInputProps {
  id: string;
  refKey: string;
  inputRefs: React.MutableRefObject<Record<string, HTMLInputElement | null>>;
  value: string;
  placeholder: string;
  maxLength: number;
  inputMode?: 'numeric' | 'text';
  styleClass: string;
  error: string;
  fixed: boolean;
  onChange: (v: string) => void;
  onBlur: (v: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onPaste: (e: React.ClipboardEvent<HTMLInputElement>) => void;
}

function CellInput({
  id, refKey, inputRefs, value, placeholder, maxLength, inputMode,
  styleClass, error, fixed, onChange, onBlur, onKeyDown, onPaste,
}: CellInputProps) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="relative">
      <div className="relative flex items-center">
        <input
          ref={(el) => { inputRefs.current[refKey] = el; }}
          id={id}
          type="text"
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          inputMode={inputMode}
          onChange={(e) => onChange(e.target.value)}
          onBlur={(e) => { onBlur(e.target.value); setShowTooltip(false); }}
          onFocus={() => setShowTooltip(true)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          className={`w-full pl-3 pr-7 py-2 rounded-lg text-sm font-mono transition-all
            bg-dark-900/50 border outline-none focus:ring-2 focus:ring-primary-500/20
            ${styleClass}`}
        />
        {/* Icono de estado */}
        {value && (
          <div className="absolute right-2 pointer-events-none">
            {error ? (
              <svg className="w-3.5 h-3.5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            ) : fixed ? (
              <svg className="w-3.5 h-3.5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </div>
        )}
      </div>

      {/* Tooltip de error */}
      {error && showTooltip && (
        <div className="absolute z-20 left-0 top-full mt-1 animate-fade-in">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-red-900/90 border border-red-500/40 rounded-lg shadow-xl whitespace-nowrap">
            <svg className="w-3 h-3 text-red-300 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="text-[11px] text-red-200 font-medium">{error}</span>
          </div>
        </div>
      )}

      {/* Mensaje de error persistente (cuando no está enfocado) */}
      {error && !showTooltip && (
        <p className="text-[10px] text-red-400 mt-0.5 leading-tight pl-1">{error}</p>
      )}

      {/* Mensaje de autocorrección */}
      {fixed && !error && !showTooltip && value && (
        <p className="text-[10px] text-amber-500/70 mt-0.5 leading-tight pl-1">✦ autocorregido</p>
      )}
    </div>
  );
}
