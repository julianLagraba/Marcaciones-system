import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed de la base de datos...');

  // Limpiar datos existentes
  await prisma.marcacion.deleteMany();
  await prisma.loteMarcacion.deleteMany();
  await prisma.user.deleteMany();

  // Crear contraseñas hasheadas
  const adminPassword = await bcrypt.hash('admin123', 12);
  const userPassword = await bcrypt.hash('usuario123', 12);
  const user2Password = await bcrypt.hash('resp456', 12);

  // Crear usuarios
  const admin = await prisma.user.create({
    data: {
      email: 'admin@empresa.com',
      name: 'Administrador Sistema',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  const user1 = await prisma.user.create({
    data: {
      email: 'usuario@empresa.com',
      name: 'Juan Pérez',
      password: userPassword,
      role: 'USER',
    },
  });

  const user2 = await prisma.user.create({
    data: {
      email: 'responsable@empresa.com',
      name: 'María García',
      password: user2Password,
      role: 'USER',
    },
  });

  console.log('✅ Usuarios creados:', admin.email, user1.email, user2.email);

  // Crear algunos lotes de ejemplo
  const lote1 = await prisma.loteMarcacion.create({
    data: {
      relojId: 'REL-01',
      motivo: 'CORTE_LUZ',
      imagenUrl: '/uploads/planilla-demo.jpg',
      estado: 'PENDIENTE',
      userId: user1.id,
      marcaciones: {
        createMany: {
          data: [
            { dni: '12345678', fecha: '25/03/26', hora: '08:00' },
            { dni: '87654321', fecha: '25/03/26', hora: '08:05' },
            { dni: '11223344', fecha: '25/03/26', hora: '08:12' },
            { dni: '44332211', fecha: '25/03/26', hora: '17:00' },
            { dni: '12345678', fecha: '25/03/26', hora: '17:05' },
          ],
        },
      },
    },
  });

  const lote2 = await prisma.loteMarcacion.create({
    data: {
      relojId: 'REL-03',
      motivo: 'FALLA_RELOJ',
      imagenUrl: '/uploads/planilla-demo.jpg',
      estado: 'APROBADO',
      userId: user2.id,
      marcaciones: {
        createMany: {
          data: [
            { dni: '9876543', fecha: '24/03/26', hora: '07:55' },
            { dni: '1234567', fecha: '24/03/26', hora: '08:01' },
            { dni: '5566778', fecha: '24/03/26', hora: '08:30' },
          ],
        },
      },
    },
  });

  const lote3 = await prisma.loteMarcacion.create({
    data: {
      relojId: 'REL-04',
      motivo: 'MANTENIMIENTO',
      imagenUrl: '/uploads/planilla-demo.jpg',
      estado: 'RECHAZADO',
      motivoRechazo: 'Las horas registradas no coinciden con el turno del día. Los horarios consignados corresponden al turno noche pero el motivo indica turno mañana.',
      userId: user1.id,
      marcaciones: {
        createMany: {
          data: [
            { dni: '22334455', fecha: '23/03/26', hora: '22:00' },
            { dni: '55443322', fecha: '23/03/26', hora: '22:15' },
          ],
        },
      },
    },
  });

  console.log('✅ Lotes de ejemplo creados:', lote1.id, lote2.id, lote3.id);

  console.log('\n🎉 Seed completado exitosamente!\n');
  console.log('📋 Credenciales de acceso:');
  console.log('   ADMIN:    admin@empresa.com / admin123');
  console.log('   USUARIO:  usuario@empresa.com / usuario123');
  console.log('   USUARIO2: responsable@empresa.com / resp456');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
