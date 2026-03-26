import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/lotes/[id] - Obtener detalle de un lote
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const lote = await prisma.loteMarcacion.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { name: true, email: true } },
      marcaciones: true,
    },
  });

  if (!lote) {
    return NextResponse.json({ error: 'Lote no encontrado' }, { status: 404 });
  }

  // Los usuarios normales solo pueden ver sus propios lotes
  if (session.user.role !== 'ADMIN' && lote.userId !== session.user.id) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
  }

  return NextResponse.json(lote);
}

// PATCH /api/lotes/[id] - Cambiar estado (solo ADMIN)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { estado, motivoRechazo } = body;

    if (!['APROBADO', 'RECHAZADO', 'PENDIENTE'].includes(estado)) {
      return NextResponse.json({ error: 'Estado inválido' }, { status: 400 });
    }

    const lote = await prisma.loteMarcacion.update({
      where: { id: params.id },
      data: {
        estado,
        motivoRechazo: estado === 'RECHAZADO' ? motivoRechazo : null,
      },
      include: {
        user: { select: { name: true, email: true } },
        marcaciones: true,
        _count: { select: { marcaciones: true } },
      },
    });

    return NextResponse.json(lote);
  } catch (error) {
    console.error('Error updating lote:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
