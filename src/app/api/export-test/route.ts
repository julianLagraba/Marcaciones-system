import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';

export async function GET() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Test');
  sheet.addRow([1, 2, 3]);
  const buffer = await workbook.xlsx.writeBuffer();
  
  return new Response(buffer as any, {
    status: 200,
    headers: {
      'Content-Disposition': 'attachment; filename="test.xlsx"',
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }
  });
}
