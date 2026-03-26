# Configuración de Base de Datos para Sistema de Marcaciones

Actúa como un desarrollador Backend Senior experto en Next.js y PostgreSQL. Necesito dejar configurada toda la capa de datos de mi aplicación antes de crear la base de datos real. 

Vamos a utilizar **Prisma ORM**. Por favor, generá el código y las instrucciones para los siguientes pasos:

## 1. Archivos de Entorno (.env)
Genera el contenido de un archivo `.env.example` que muestre la variable `DATABASE_URL`. Deja un comentario claro indicando que ahí es donde deberé pegar mi cadena de conexión de PostgreSQL cuando la tenga creada.

## 2. Instanciación del Cliente
Crea el código para el archivo (por ejemplo, `lib/prisma.ts` o `lib/db.ts`) que instancie y exporte el cliente de Prisma. Asegúrate de incluir las buenas prácticas para Next.js en desarrollo (evitar múltiples instancias por el hot-reloading).

## 3. Esquema de Base de Datos (schema.prisma)
Diseña el archivo `schema.prisma` con los siguientes modelos relacionales:

**Modelo `LoteMarcacion` (La cabecera de la carga):**
- `id`: UUID o Int autoincremental.
- `relojId`: String o Int (identificador del reloj que falló).
- `motivo`: Enum o String (ej: "Corte de Luz", "Falla de Reloj").
- `imagenUrl`: String (URL donde se guardará la foto de la planilla física).
- `estado`: Enum con los valores `PENDIENTE`, `APROBADO`, `RECHAZADO` (por defecto PENDIENTE).
- `createdAt` y `updatedAt`.

**Modelo `Marcacion` (El detalle de la carga):**
- `id`: UUID o Int.
- `loteId`: Relación con el `LoteMarcacion` al que pertenece.
- `dni`: String (solo números).
- `fecha`: String (formato DD/MM/AA).
- `hora`: String (formato HH:MM).

## 4. Instrucciones de Ejecución
Proporciona los comandos de terminal exactos que debo ejecutar para:
1. Instalar Prisma y su cliente.
2. Inicializar Prisma en el proyecto.
3. El comando que deberé correr en el futuro para empujar este esquema a mi base de datos real una vez que ponga mi URL en el archivo `.env`.