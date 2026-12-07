# PUCE Interactiva

Aplicación web de información y orientación de la PUCE Sede Santo Domingo: mapa interactivo 3D del campus, fichas de edificios y áreas, búsqueda de servicios y procesos, punto de referencia elegido manualmente y recorrido predefinido.

Versión 1 según el documento «PUCE Interactiva: problema, requisitos y plan de trabajo» (v1.1). Fuera del alcance actual: códigos QR, GPS, geolocalización, gemelo digital y realidad virtual.

## Stack

- **Frontend:** Vite · React · TypeScript · Three.js (React Three Fiber + drei) · Zustand · React Router.
- **Backend:** Django · Django REST Framework · PostgreSQL.

## Estructura

```
frontend/                     Aplicación web de consulta pública
  public/
    modelos/                  Modelo del campus optimizado para web (.glb comprimido)      RNF-10
    iconos/                   Íconos de la aplicación
  src/
    app/                      Arranque, rutas, proveedores y diseño general de pantalla   RNF-01..03
    features/                 Una carpeta por funcionalidad (ver tabla)
      mapa/
      busqueda/
      fichas/
      punto-referencia/
      recorrido/
    compartido/
      componentes/            Botones, paneles flotantes, tarjetas, diálogos               RNF-07, RNF-09
      hooks/                  Hooks reutilizables
      utilidades/             Funciones generales (texto, formato, etc.)
    servicios/                Acceso a datos: llamadas al backend o lectura de datos locales
    estado/                   Estado global compartido entre funcionalidades
    tipos/                    Tipos compartidos: Lugar, Servicio, Proceso, PuntoRecorrido
    estilos/                  Paleta PUCE y estilos globales
    datos/                    Datos de ejemplo para desarrollar antes de tener el backend
  pruebas/                    Pruebas de extremo a extremo (flujos completos)
backend/                      API de contenido y panel de administración (Django)          RF-21..23, RNF-11
despliegue/                   Configuración y scripts para el servidor Linux institucional  RNF-12
docs/
  tecnica/                    Arquitectura, ejecución, dependencias y despliegue          RNF-13
  manuales/                   Manuales: actualizar contenido, gestionar el recorrido,      RNF-14
                              publicar una versión, resolver problemas frecuentes
modelo3d/                     Archivo fuente de Blender y exportación sin comprimir
```

## Funcionalidades por incremento

| Carpeta en `features/` | Incremento | Requisitos | Qué contiene |
|---|---|---|---|
| `mapa/` | I1 — Exploración 3D | RF-01..04, RNF-02, RNF-03, RNF-10 | Escena 3D, cámara (acercar, alejar, desplazar, restablecer), selección y resaltado |
| `busqueda/` | I2 — Información y búsqueda | RF-05, RF-06, RF-20 | Buscador, resultados, mensaje sin coincidencias |
| `fichas/` | I2 — Información y búsqueda | RF-07..11, RNF-08 | Fichas de edificios y áreas, servicios, procesos y navegación entre ellos; vista en texto disponible sin el 3D |
| `punto-referencia/` | I3 — Punto de referencia | RF-12, RF-13, RNF-04 | Selección manual del punto y su marca en el mapa (sin GPS) |
| `recorrido/` | I4 — Recorrido predefinido | RF-14..19 | Puntos en secuencia, instrucciones, avanzar, retroceder, pausar, reiniciar |

La administración de contenido (I5: RF-21..23, RNF-11) se hará con el panel de administración de Django, en `backend/`.

Cada carpeta de `features/` agrupa todo lo suyo (componentes, hooks, lógica y tipos propios) y expone hacia afuera solo lo necesario mediante un `index.ts`. Lo que usen dos o más funcionalidades va en `compartido/`, `estado/` o `tipos/`.

## Cómo ampliar

Una función nueva (por ejemplo, códigos QR) entra primero como requisito nuevo en el documento de requisitos, con su identificador e incremento, y luego como una carpeta nueva en `frontend/src/features/`. Las funcionalidades existentes no se reorganizan.

## Forma de trabajo

- `main` solo recibe cambios por Pull Request.
- Una rama por tarea del ciclo, con el incremento en el nombre: `i1/mapa-camara`, `i2/busqueda`, `i3/punto-referencia`.
- Traer `main` a la rama propia con frecuencia: `git fetch origin` y `git merge origin/main`.
- Gestor de paquetes: npm. El `package-lock.json` siempre se sube.
- Cada Pull Request que toque `frontend/` pasa por la revisión automática de GitHub Actions (linter, formato, pruebas y compilación).
- Una funcionalidad está terminada cuando cumple la definición de terminado del plan: criterio de aceptación cumplido, integrada, probada en computadora y teléfono, errores corregidos o registrados e instrucciones cuando hagan falta.