# Product Requirements Document (PRD): Sistema de Recuperación de Marcaciones

## 1. Descripción del Proyecto
Necesito desarrollar una aplicación web para gestionar las marcaciones de empleados cuando los relojes biométricos fallan (por corte de luz o desperfectos). Actualmente el proceso es manual vía Excel. El objetivo es que los responsables de área carguen las marcaciones de forma estandarizada, suban evidencia fotográfica, y un administrador pueda auditar y exportar un Excel unificado diario.

## 2. Stack Tecnológico Sugerido
- **Framework:** Next.js (React) con App Router.
- **Base de Datos:** PostgreSQL (usando Prisma ORM o Drizzle).
- **Almacenamiento de Archivos:** Supabase Storage o AWS S3 (para las fotos de las planillas).
- **Estilos:** Tailwind CSS.
- **Procesamiento Excel:** Librería `xlsx` o `exceljs` para Node.

## 3. Flujo del Usuario (Responsable de Carga)
El usuario ingresa al sistema y debe completar un formulario por pasos (Wizard):
1. **Contexto de la Falla:**
   - Seleccionar a qué Reloj pertenece (Dropdown/Select).
   - Seleccionar el motivo de la carga (Dropdown: "Corte de Luz", "Falla de Reloj", "Otro").
   - Subir imagen obligatoria (Input file - solo `.jpg`, `.png`). Es la foto de la planilla firmada por el encargado.
2. **Carga de Marcaciones (Data Grid):**
   - Una interfaz estilo hoja de cálculo interactiva donde el usuario agrega filas.
   - **Columnas estrictas:**
     - `DNI`: Solo números, sin puntos. Restricción estricta (Regex: `/^\d{7,8}$/`).
     - `FECHA`: Formato estricto `DD/MM/AA`. No permite otros caracteres.
     - `HORA`: Formato estricto `HH:MM`.
   - *Nota:* No se discrimina entrada o salida, solo el registro de la marca.
3. **Envío:** Al confirmar, el lote completo se guarda en la base de datos con estado "Pendiente de Auditoría".

## 4. Flujo del Administrador (Panel de Control)
1. **Dashboard de Auditoría:**
   - Vista de todas las cargas pendientes.
   - Al hacer clic en una carga, el administrador puede visualizar la imagen adjunta en un modal o panel lateral.
   - A un lado, puede ver la lista de marcaciones cargadas (DNI, Fecha, Hora) correspondientes a esa planilla.
2. **Acciones:**
   - Botón "Aprobar": Cambia el estado del lote a "Aprobado".
   - Botón "Rechazar": Cambia el estado a "Rechazado" (opcionalmente pide un motivo).
3. **Exportación:**
   - Un módulo que permite filtrar por fecha y descargar un Excel unificado.
   - Este Excel SOLO debe contener las marcaciones de los lotes que estén en estado "Aprobado".

## 5. Requerimientos de Seguridad y Normalización
- El frontend debe impedir físicamente que el usuario envíe el formulario si una sola celda del Data Grid no cumple con el formato requerido.
- El backend debe volver a validar los formatos (DNI, Fecha, Hora) antes de insertar en la base de datos para evitar vulnerabilidades si se hace un bypass del frontend.

## 6. Instrucciones para la IA
Actúa como un desarrollador Full-Stack experto. Por favor, comienza generando:
1. El esquema de la base de datos (Modelo relacional para PostgreSQL).
2. La estructura de carpetas inicial del proyecto en Next.js.
3. El código del componente de la "hoja de cálculos" interactiva con las validaciones estrictas mencionadas.