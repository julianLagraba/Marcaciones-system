@echo off
TITLE Iniciar Sistema de Marcaciones
color 0A

echo ===================================================
echo        INICIANDO SISTEMA DE MARCACIONES
echo ===================================================

:: 1. Asegurar que estamos en la carpeta raiz del proyecto (.bat)
cd /d "%~dp0"

:: 3. Esperar unos 5 segundos de fondo y luego abrir Chrome/Edge automaticamente apuntando al local
echo [Info] El navegador se abrira automaticamente en 5 segundos...
start /B cmd /c "ping 127.0.0.1 -n 6 > nul && start http://localhost:3000"

:: 2. Levantar el servidor Next.js
echo [Info] Levantando servidor local. Por favor no cierres esta ventana negra.
npm run dev

:: 4. Si el servidor se apaga o falla, se pausa para leer el error
echo.
echo ===================================================
echo [!] El servidor se ha detenido o ha ocurrido un error.
echo ===================================================
pause
