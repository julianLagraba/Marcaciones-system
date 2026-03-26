// Validaciones estrictas para el sistema de marcaciones

/**
 * DNI: Solo números, 7 u 8 dígitos, sin puntos ni espacios
 */
export const DNI_REGEX = /^\d{7,8}$/;

/**
 * FECHA: Formato DD/MM/AA (día, mes, año con 2 dígitos)
 * Ejemplos válidos: 01/03/25, 31/12/99
 */
export const FECHA_REGEX = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{2}$/;

/**
 * HORA: Formato HH:MM (24 horas)
 * Ejemplos válidos: 08:30, 23:59, 00:00
 */
export const HORA_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateDNI(value: string): boolean {
  return DNI_REGEX.test(value.trim());
}

export function validateFecha(value: string): boolean {
  return FECHA_REGEX.test(value.trim());
}

export function validateHora(value: string): boolean {
  return HORA_REGEX.test(value.trim());
}

export interface MarcacionRow {
  id: string;
  dni: string;
  fecha: string;
  hora: string;
}

export interface MarcacionErrors {
  dni?: string;
  fecha?: string;
  hora?: string;
}

export function validateMarcacion(row: MarcacionRow): MarcacionErrors {
  const errors: MarcacionErrors = {};

  if (!row.dni) {
    errors.dni = 'El DNI es obligatorio';
  } else if (!validateDNI(row.dni)) {
    errors.dni = 'DNI inválido: solo números, 7 u 8 dígitos';
  }

  if (!row.fecha) {
    errors.fecha = 'La fecha es obligatoria';
  } else if (!validateFecha(row.fecha)) {
    errors.fecha = 'Formato inválido: use DD/MM/AA';
  }

  if (!row.hora) {
    errors.hora = 'La hora es obligatoria';
  } else if (!validateHora(row.hora)) {
    errors.hora = 'Formato inválido: use HH:MM';
  }

  return errors;
}

export function hasErrors(errors: MarcacionErrors): boolean {
  return Object.keys(errors).length > 0;
}

export const RELOJES = [
  { value: 'REL-01', label: 'Reloj 01 - Entrada Principal' },
  { value: 'REL-02', label: 'Reloj 02 - Planta Baja' },
  { value: 'REL-03', label: 'Reloj 03 - Primer Piso' },
  { value: 'REL-04', label: 'Reloj 04 - Sector Producción' },
  { value: 'REL-05', label: 'Reloj 05 - Depósito' },
  { value: 'REL-06', label: 'Reloj 06 - Administración' },
];

export const MOTIVOS = [
  { value: 'CORTE_LUZ', label: 'Corte de Luz' },
  { value: 'FALLA_RELOJ', label: 'Falla de Reloj' },
  { value: 'MANTENIMIENTO', label: 'Mantenimiento' },
  { value: 'OTRO', label: 'Otro' },
];
