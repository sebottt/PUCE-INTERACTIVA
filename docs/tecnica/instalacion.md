# Instalación y puesta en marcha

Guía para dejar el proyecto funcionando en una computadora con Windows, desde cero. Los comandos se
escriben en **PowerShell** (o en la terminal de VS Code).

## 1. Programas que hay que instalar

| Programa           | Para qué                           | Dónde se descarga                                                 |
| ------------------ | ---------------------------------- | ----------------------------------------------------------------- |
| **Git**            | Bajar el proyecto y subir cambios  | https://git-scm.com/download/win (dejar las opciones por defecto) |
| **Node.js 26**     | Correr la página web (trae `npm`)  | https://nodejs.org (versión 26 o la LTS más nueva)                |
| VS Code (opcional) | Editar el código                   | https://code.visualstudio.com                                     |
| Blender (opcional) | Solo para quien edita el modelo 3D | https://www.blender.org                                           |

El backend (`backend/`, Django y PostgreSQL) todavía no tiene código: por ahora no hace falta
instalar Python ni PostgreSQL.

Después de instalar, **cerrar y volver a abrir PowerShell** y comprobar las versiones:

```powershell
git --version
```

```powershell
node --version
```

```powershell
npm --version
```

`node --version` tiene que mostrar `v26` o más. Con una versión más vieja las pruebas no arrancan.

## 2. Configurar Git (una sola vez por computadora)

Con el nombre y el correo de la cuenta de GitHub de cada uno:

```powershell
git config --global user.name "Tu Nombre"
```

```powershell
git config --global user.email "tu-correo@ejemplo.com"
```

## 3. Bajar el proyecto (una sola vez)

```powershell
cd $HOME\Documents
```

```powershell
git clone https://github.com/sebottt/PUCE-INTERACTIVA.git
```

```powershell
cd PUCE-INTERACTIVA\frontend
```

```powershell
npm install
```

`npm install` descarga las dependencias (React, Three.js, Vite, etc.) en `frontend/node_modules`.
Tarda unos minutos la primera vez.

## 4. Abrir la página

Desde la carpeta `frontend`:

```powershell
npm run dev
```

Abrir en el navegador la dirección que aparece: **http://localhost:5173**. Para detenerlo, `Ctrl + C`
en la terminal.

Para verla en el **celular** (conectado al mismo wifi que la computadora):

```powershell
npm run dev -- --host
```

y abrir en el celular la dirección `Network:` que muestra la terminal (por ejemplo
`http://192.168.1.20:5173`).

## 5. Traer los últimos cambios (cada vez que se empieza a trabajar)

Desde la carpeta principal `PUCE-INTERACTIVA`:

```powershell
git switch main
```

```powershell
git pull
```

```powershell
cd frontend
```

```powershell
npm install
```

```powershell
npm run dev
```

En el navegador, recargar con **Ctrl + Shift + R** para no ver el modelo 3D guardado de antes.

## 6. Subir un cambio propio

Cada tarea va en su propia rama, con el incremento en el nombre (`i2/...`, `i3/...`). `main` solo
recibe cambios por Pull Request.

```powershell
git switch main
```

```powershell
git pull
```

```powershell
git switch -c i3/nombre-de-la-tarea
```

Antes de subir, desde `frontend`, todo tiene que salir sin errores:

```powershell
npm run test:run
```

```powershell
npm run lint
```

```powershell
npm run format:check
```

```powershell
npm run build
```

Luego, desde la carpeta principal:

```powershell
git status
```

```powershell
git add frontend/src
```

```powershell
git commit -m "Describe el cambio"
```

```powershell
git push -u origin i3/nombre-de-la-tarea
```

Y en GitHub, abrir el Pull Request de esa rama hacia `main`.

**Nunca subir** `.agents/`, `.claude/`, `skills-lock.json`, `node_modules/` ni capturas de prueba. Revisar
siempre `git status` antes del commit.

## 7. Problemas frecuentes

**`git pull` dice "Already up to date" pero se ve una versión vieja.** Seguramente se está en otra
rama. `git branch --show-current` dice cuál; volver con `git switch main` y repetir `git pull`.

**`npm run rev` (o algo parecido) da error.** El comando es `npm run dev`.

**"Port 5173 is in use".** Ya hay otro `npm run dev` abierto en otra terminal: cerrarlo con
`Ctrl + C` o usar la dirección que propone la terminal.

**"npm.ps1 cannot be loaded because running scripts is disabled".** PowerShell bloquea los scripts.
Se permite una sola vez con:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

**Las pruebas o la compilación fallan justo después de un `git pull`.** Faltan dependencias nuevas:
correr `npm install` dentro de `frontend` y volver a intentar.

**El mapa no aparece o dice que el navegador no puede mostrarlo.** Usar una versión reciente de
Chrome, Edge o Firefox con la aceleración por hardware activada.
