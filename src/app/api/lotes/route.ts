import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { validateDNI, validateFecha, validateHora } from '@/lib/validations';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

// GET /api/lotes - Listar lotes (filtrado por rol)
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const estado = searchParams.get('estado');
  const fechaDesde = searchParams.get('fechaDesde');
  const fechaHasta = searchParams.get('fechaHasta');

  const where: any = {};

  // Usuarios normales solo ven sus propios lotes
  if (session.user.role !== 'ADMIN') {
    where.userId = session.user.id;
  }

  if (estado) {
    where.estado = estado;
  }

  // Filtrado por rango de fechas (exactamente igual que en export)
  if (fechaDesde || fechaHasta) {
    where.createdAt = {};
    if (fechaDesde) {
      const [y, m, d] = fechaDesde.split('-').map(Number);
      where.createdAt.gte = new Date(y, m - 1, d, 0, 0, 0, 0);
    }
    if (fechaHasta) {
      const [y, m, d] = fechaHasta.split('-').map(Number);
      where.createdAt.lte = new Date(y, m - 1, d, 23, 59, 59, 999);
    }
  }

  const lotes = await prisma.loteMarcacion.findMany({
    where,
    include: {
      user: { select: { name: true, email: true } },
      marcaciones: true,
      _count: { select: { marcaciones: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(lotes);
}

// POST /api/lotes - Crear nuevo lote con marcaciones
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const relojId = formData.get('relojId') as string;
    const motivo = formData.get('motivo') as string;
    const marcacionesJson = formData.get('marcaciones') as string;
    const imagen = formData.get('imagen') as File;

    // Validaciones básicas
    if (!relojId || !motivo || !marcacionesJson || !imagen) {
      return NextResponse.json(
        { error: 'Todos los campos son obligatorios' },
        { status: 400 }
      );
    }

    // Validar tipo de imagen
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(imagen.type)) {
      return NextResponse.json(
        { error: 'Solo se permiten imágenes JPG o PNG' },
        { status: 400 }
      );
    }

    // Guardar imagen
    const bytes = await imagen.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });
    const filename = `${Date.now()}-${imagen.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filepath = path.join(uploadDir, filename);
    await writeFile(filepath, buffer);
    const imagenUrl = `/uploads/${filename}`;

    // Parsear y validar marcaciones
    const marcaciones = JSON.parse(marcacionesJson);

    if (!Array.isArray(marcaciones) || marcaciones.length === 0) {
      return NextResponse.json(
        { error: 'Debe haber al menos una marcación' },
        { status: 400 }
      );
    }

    // Validar cada marcación (backend validation)
    for (const m of marcaciones) {
      if (!validateDNI(m.dni)) {
        return NextResponse.json(
          { error: `DNI inválido: ${m.dni}` },
          { status: 400 }
        );
      }
      if (!validateFecha(m.fecha)) {
        return NextResponse.json(
          { error: `Fecha inválida: ${m.fecha}` },
          { status: 400 }
        );
      }
      if (!validateHora(m.hora)) {
        return NextResponse.json(
          { error: `Hora inválida: ${m.hora}` },
          { status: 400 }
        );
      }
    }

    // Crear lote con marcaciones en transacción
    const lote = await prisma.loteMarcacion.create({
      data: {
        relojId,
        motivo,
        imagenUrl,
        userId: session.user.id,
        marcaciones: {
          createMany: {
            data: marcaciones.map((m: any) => ({
              dni: m.dni.trim(),
              fecha: m.fecha.trim(),
              hora: m.hora.trim(),
            })),
          },
        },
      },
      include: {
        marcaciones: true,
        _count: { select: { marcaciones: true } },
      },
    });

    return NextResponse.json(lote, { status: 201 });
  } catch (error) {
    console.error('Error creating lote:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
