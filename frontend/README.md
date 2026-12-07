# Frontend · PUCE Interactiva

Aplicación web de consulta pública: mapa 3D del campus, fichas, búsqueda, punto de referencia y recorrido.

## Comandos

Ejecutar dentro de la carpeta `frontend`:

```
npm install          instalar dependencias
npm run dev          servidor de desarrollo (http://localhost:5173)
npm run build        compilar para producción (carpeta dist/)
npm run preview      ver la versión compilada
npm run lint         revisar el código con ESLint
npm run format       formatear todo con Prettier
npm test             pruebas en modo vigilancia
npm run test:run     pruebas una sola vez
```

## Convenciones

- Importaciones desde `src` con el alias `@/`, por ejemplo `import { Mapa } from '@/features/mapa'`.
- Formato automático con Prettier: sin punto y coma, comillas simples, 100 caracteres por línea.
- Las pruebas van junto al archivo que prueban: `Componente.tsx` y `Componente.test.tsx`.
- Versión de Node indicada en `.nvmrc`.
