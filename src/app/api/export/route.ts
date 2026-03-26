import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import ExcelJS from 'exceljs';

// GET /api/export - Exportar Excel con marcaciones aprobadas
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const fechaDesde = searchParams.get('fechaDesde');
  const fechaHasta = searchParams.get('fechaHasta');

  // Construir filtro de fecha
  const dateFilter: any = {};
  if (fechaDesde) {
    const [y, m, d] = fechaDesde.split('-').map(Number);
    dateFilter.gte = new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  if (fechaHasta) {
    const [y, m, d] = fechaHasta.split('-').map(Number);
    dateFilter.lte = new Date(y, m - 1, d, 23, 59, 59, 999);
  }

  const lotes = await prisma.loteMarcacion.findMany({
    where: {
      estado: 'APROBADO',
      ...(Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {}),
    },
    include: {
      marcaciones: true,
      user: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  // Crear workbook Excel
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema de Marcaciones';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Marcaciones', {
    pageSetup: { paperSize: 9, orientation: 'landscape' },
  });

  // Estilos del encabezado
  sheet.columns = [
    { header: 'DNI', key: 'dni', width: 12 },
    { header: 'FECHA', key: 'fecha', width: 12 },
    { header: 'HORA', key: 'hora', width: 10 },
    { header: 'RELOJ', key: 'reloj', width: 20 },
    { header: 'MOTIVO', key: 'motivo', width: 20 },
    { header: 'RESPONSABLE', key: 'responsable', width: 25 },
    { header: 'LOTE ID', key: 'loteId', width: 20 },
    { header: 'FECHA CARGA', key: 'fechaCarga', width: 20 },
  ];

  // Estilo de encabezado
  const headerRow = sheet.getRow(1);
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E3A8A' },
    };
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 11 };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' },
    };
  });
  headerRow.height = 25;

  // Llenar datos
  let rowIndex = 2;
  for (const lote of lotes) {
    for (const marcacion of lote.marcaciones) {
      const row = sheet.addRow({
        dni: marcacion.dni,
        fecha: marcacion.fecha,
        hora: marcacion.hora,
        reloj: lote.relojId,
        motivo: lote.motivo,
        responsable: lote.user.name,
        loteId: lote.id,
        fechaCarga: lote.createdAt.toLocaleDateString('es-AR'),
      });

      // Alternar colores de fila
      const bgColor = rowIndex % 2 === 0 ? 'FFDBEAFE' : 'FFFFFFFF';
      row.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: bgColor },
        };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
      });
      rowIndex++;
    }
  }

  // Total
  const totalMarcaciones = lotes.reduce((acc: number, l: any) => acc + l.marcaciones.length, 0);
  sheet.addRow([]);
  const totalRow = sheet.addRow({ dni: `Total: ${totalMarcaciones} marcaciones de ${lotes.length} lotes aprobados` });
  totalRow.getCell(1).font = { bold: true, italic: true };

  // Generar buffer
  const excelBuffer = await workbook.xlsx.writeBuffer();
  // Forzar conversión a Uint8Array explícito para que Edge Runtime no lo corrompa
  const bufferView = new Uint8Array(excelBuffer);

  const dateStr = new Date().toISOString().split('T')[0];
  const filename = `marcaciones_aprobadas_${dateStr}.xlsx`;

  return new Response(bufferView, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': bufferView.byteLength.toString(),
    },
  });
}
