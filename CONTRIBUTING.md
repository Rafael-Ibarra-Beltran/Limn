# Guía de contribución — Limn

¡Gracias por tu interés en contribuir! Limn es un proyecto personal y local, pero las
mejoras, correcciones e ideas son bienvenidas.

## 🧰 Montar el entorno

1. Instala [Bun](https://bun.sh) ≥ 1.3:
   ```bash
   curl -fsSL https://bun.sh/install | bash
   ```
2. Clona el repo e instala dependencias (workspaces frontend + backend):
   ```bash
   git clone <url-del-repo> limn
   cd limn
   bun install
   ```
3. Arranca todo en modo desarrollo:
   ```bash
   bun dev
   ```
   - Frontend → http://localhost:5173
   - Backend → http://localhost:3000
4. (Opcional) Configura un proveedor de IA desde la app (⚙️ Ajustes de IA) para poder
   generar textos. Con [Ollama](https://ollama.com) no necesitas API key.

## ✅ Tests

```bash
bun test
```

Ejecuta toda la suite (tokenización, sincronización, backend). Cualquier PR debe pasar los
tests existentes; si tu cambio toca lógica de tokenización/sincronización o rutas del
backend, añade tests que lo cubran.

## 🧭 Convenciones de código

- **TypeScript estricto** (`strict: true`). Nada de `any` sin una justificación clara.
- **Comentarios en español; identificadores en inglés.**
- Componentes pequeños y con una sola responsabilidad; la lógica de audio/sincronización
  vive en hooks (`useSyncedHighlight`, `useAudio`, …).
- Respeta el sistema visual existente: usa los tokens de color (variables CSS en
  `frontend/src/index.css`: `--surface-*`, `--accent`, `--danger`, …), las tres tipografías
  (`--font-ui`, `--font-read`, `--font-mono`), bordes hairline de 1px y radios pequeños
  (4–12px). Nada de colores o sombras fuera de esos tokens.
- Sin diálogos nativos del navegador (`alert`/`confirm`): usa `ConfirmModal` u otro
  componente acorde al diseño.
- Las API keys **nunca** van al frontend; toda llamada a proveedores de IA pasa por el
  backend.
- Cadenas de interfaz nuevas → añádelas en **ambos idiomas** en `frontend/src/i18n/strings.ts`.

## 🔀 Flujo de pull requests

1. Crea una rama desde `main`: `git checkout -b feat/mi-mejora`.
2. Haz commits pequeños y descriptivos (en español o inglés, pero consistentes).
3. Asegúrate de que `bun test` pasa y de que `bun dev` arranca sin errores.
4. Abre el PR describiendo **qué** cambia y **por qué**; si es visual, incluye capturas.
5. Para cambios grandes (nuevas features, cambios de arquitectura), abre antes un issue
   para discutir el enfoque.

## 🚫 Fuera de alcance

Por diseño, el proyecto **no** incluye (no abras PRs de esto sin discutirlo antes):
login/multiusuario, despliegue en la nube, sincronización entre dispositivos, ni SRS tipo
Anki.

## 🐛 Reportar bugs

Abre un issue con: pasos para reproducir, comportamiento esperado vs. real, sistema
operativo, versión de Bun y (si aplica) el proveedor/modelo de IA usado.
