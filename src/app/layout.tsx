import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: {
    default: 'Sistema de Marcaciones | Registro de Asistencia',
    template: '%s | Sistema de Marcaciones',
  },
  description:
    'Sistema para la recuperación y gestión de marcaciones de empleados cuando los relojes biométricos fallan.',
  keywords: ['marcaciones', 'asistencia', 'biométrico', 'empleados', 'gestión'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-dark-950">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
