<div align="center">
  <img src="frontend/public/logo-icon.png" alt="Limn" width="120" />
  <h1>Limn</h1>
  <p><strong>Lector inmersivo de inglés</strong> — lee textos mientras una voz los narra y cada palabra se resalta sincronizada con el audio.</p>

  <p>
    <img alt="Bun" src="https://img.shields.io/badge/Bun-%E2%89%A51.3-f9f1e1?logo=bun&logoColor=black" />
    <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" />
    <img alt="Licencia MIT" src="https://img.shields.io/badge/Licencia-MIT-4C8DFF" />
  </p>
</div>

---

Limn es una aplicación **personal y local** al estilo de LingQ. Generas textos en inglés
(por tema y nivel CEFR), los escuchas con voz neuronal y **seguimiento palabra por palabra**,
marcas tu vocabulario y consultas significados y traducciones con pasar el mouse. Corre por
completo en tu máquina, sin login ni nube, y puede funcionar **100 % offline-friendly con
Ollama** (IA local) — gratis de extremo a extremo.

![Lector con resaltado sincronizado](docs/screenshots/reader.png)

## 📑 Índice

- [Características](#-características)
- [Tecnologías](#-tecnologías)
- [Requisitos previos](#-requisitos-previos)
- [Instalación](#-instalación)
- [Configurar la IA](#-configurar-la-ia-tutorial)
- [Modelos recomendados](#-modelos-recomendados)
- [Cómo se usa](#-cómo-se-usa)
- [Biblioteca semilla](#-biblioteca-semilla-opcional)
- [Scripts](#%EF%B8%8F-scripts-disponibles)
- [Estructura del proyecto](#-estructura-del-proyecto)
- [Cómo funciona el resaltado](#%EF%B8%8F-cómo-funciona-el-resaltado)
- [Solución de problemas](#-solución-de-problemas)
- [Contribuir](#-contribuir)
- [Licencia](#-licencia)

## ✨ Características

- **Voz + resaltado sincronizado** palabra por palabra, fluido a 0.75x / 1x / 1.25x.
- **Clic en una palabra** → el audio salta a ese momento. **Hover** → tarjeta con
  **traducción al español**, definición en inglés, fonética y pronunciación.
- **Generación de textos con IA** por tema y nivel (A1–C1), con el proveedor que tú elijas:
  **Ollama (local)**, OpenAI, Anthropic, Google Gemini, DeepSeek, Groq o cualquier endpoint
  compatible con OpenAI. Todo se configura desde la propia app.
- **Palabras clave**: la IA marca el vocabulario importante de cada texto. Solo esas palabras
  se pueden clasificar como *nueva / aprendiendo / conocida*; el resto muestra únicamente su
  significado al pasar el mouse.
- **Lectura paginada** tipo libro; la página pasa sola siguiendo el audio.
- **Interfaz bilingüe** (ES/EN), responsive (funciona también en pantallas pequeñas).
- **Racha de días** y conteo de palabras aprendidas.
- **Diálogos propios de la app** (sin `alert()`/`confirm()` del navegador): acciones
  destructivas como eliminar un texto piden confirmación en un modal acorde al diseño.

| Palabra clave (marcable) | Confirmación al eliminar |
|---|---|
| ![Popover de palabra clave](docs/screenshots/popover-key.png) | ![Modal de confirmación](docs/screenshots/confirm-delete.png) |

| Generación de textos | Vista de vocabulario |
|---|---|
| ![Panel de generación](docs/screenshots/generate.png) | ![Vocabulario](docs/screenshots/vocabulary.png) |

<details>
<summary>📱 Vista móvil</summary>

![Vista móvil](docs/screenshots/mobile.png)

</details>

## 🧱 Tecnologías

| Capa | Stack | Para qué |
|------|-------|----------|
| Runtime | [Bun](https://bun.sh) | Ejecuta frontend, backend, scripts y tests con un solo binario |
| Frontend | [React](https://react.dev) + [Vite](https://vite.dev) + TypeScript + [Tailwind CSS](https://tailwindcss.com) | SPA del lector |
| Estado | [Zustand](https://zustand-demo.pmnd.rs) | Stores ligeros (audio, textos, juego/racha, idioma) |
| Persistencia | [Dexie](https://dexie.org) (IndexedDB) | Vocabulario y textos del usuario, 100 % en el navegador |
| Backend | Bun + [Hono](https://hono.dev) | API local en `localhost:3000`; guarda las API keys |
| Texto (IA) | Ollama local o cualquier API compatible con OpenAI · Google Gemini nativo | Generación de pasajes graduados por nivel CEFR |
| Voz + tiempos | [`@andresaya/edge-tts`](https://www.npmjs.com/package/@andresaya/edge-tts) | Voces neuronales gratis con `WordBoundary` por palabra |
| Diccionario | [Free Dictionary API](https://dictionaryapi.dev) | Definiciones y fonética, sin clave |
| Traducción | [MyMemory](https://mymemory.translated.net) | Traducción ES de palabras, sin clave |

## 📋 Requisitos previos

- **Bun ≥ 1.3** — instálalo desde <https://bun.sh> (`curl -fsSL https://bun.sh/install | bash`).
- **Un proveedor de IA** para generar textos. Dos caminos:
  - **[Ollama](https://ollama.com)** (recomendado si quieres todo local y gratis), o
  - una **API key** de OpenAI / Anthropic / Gemini / DeepSeek / Groq.
- El audio (edge-tts), el diccionario y la traducción son gratuitos y no requieren clave.

## 🚀 Instalación

```bash
# 1. Clona el repositorio
git clone <url-del-repo> limn
cd limn

# 2. Instala las dependencias (usa workspaces: frontend + backend)
bun install

# 3. Arranca la app
bun dev
```

Esto levanta en paralelo:

- **Frontend** → <http://localhost:5173>
- **Backend** → <http://localhost:3000>

## 🤖 Configurar la IA (tutorial)

Toda la configuración se hace **dentro de la app**: abre <http://localhost:5173> y pulsa el
**icono de engranaje** ⚙️ en la barra superior.

![Panel de ajustes de IA](docs/screenshots/settings.png)

### Opción A — Ollama (IA local, sin API key) ⭐

1. Instala Ollama desde <https://ollama.com> y arráncalo (`ollama serve`, normalmente ya
   corre como servicio).
2. Descarga un modelo (ver [modelos recomendados](#-modelos-recomendados)):
   ```bash
   ollama pull phi4:14b
   ```
3. En **Ajustes de IA** elige **Ollama (local)**. La app detecta tus modelos instalados
   automáticamente: elige uno del desplegable del campo *Modelo*.
4. Pulsa **«Guardar y probar»**. Si ves *«Conexión correcta»*, listo.

> Sin API key, sin coste, sin internet para generar. La primera generación puede tardar un
> poco mientras el modelo se carga en memoria.

### Opción B — Proveedor en la nube (con API key)

1. En **Ajustes de IA** elige el proveedor (OpenAI, Anthropic, Google Gemini, DeepSeek o Groq).
2. Escribe el **nombre del modelo** (p. ej. `deepseek-chat`, `gemini-2.0-flash`, `gpt-5-mini`).
3. Pega tu **API key**. Dónde conseguirla:
   - DeepSeek → <https://platform.deepseek.com>
   - Google Gemini (free tier) → <https://aistudio.google.com/app/apikey>
   - OpenAI → <https://platform.openai.com/api-keys>
   - Anthropic → <https://console.anthropic.com>
   - Groq (free tier) → <https://console.groq.com/keys>
4. **«Guardar y probar»** y a generar.

Para cualquier otro servicio compatible con OpenAI, elige **Personalizado** y escribe la
*URL base* (terminada en `/v1`), el modelo y la key.

> 🔒 **Seguridad:** la key se guarda en `data/ai-config.json` en **tu máquina** (fuera de git)
> y solo la usa el backend local. Nunca llega al navegador; la app solo muestra una versión
> enmascarada (`sk-x…mTdZ`).

### Alternativa: variables de entorno

Si prefieres `.env` (p. ej. para el script de seed en un servidor), copia `.env.example` a
`.env` y rellena `OPENCODE_API_KEY` + `OPENCODE_BASE_URL` + `OPENCODE_MODEL` (cualquier
endpoint OpenAI-compatible) o `GEMINI_API_KEY`. Lo guardado desde la app **tiene prioridad**
sobre el `.env`.

## 🏆 Modelos recomendados

La tarea de Limn es **sencilla para un LLM**: escribir pasajes cortos en inglés graduado
(A1–C1) y elegir palabras clave, devolviendo JSON. No necesitas un modelo frontera; lo que
importa es que siga instrucciones de longitud/nivel y escriba inglés natural. **Prioriza
calidad/precio**: los modelos pequeños y baratos rinden prácticamente igual que los grandes
en este caso de uso.

### De pago (API en la nube)

| Modelo | Proveedor | Precio aprox. (entrada/salida por 1M tokens)* | Por qué |
|--------|-----------|------------------------------------------------|---------|
| ⭐ `deepseek-chat` (DeepSeek V3) | DeepSeek | ~$0.27 / $1.10 | **La mejor relación calidad/precio.** Inglés excelente, sigue muy bien el formato JSON y es de los más baratos del mercado. Cada texto cuesta fracciones de centavo. |
| `gemini-2.0-flash` | Google | ~$0.10 / $0.40 (con **free tier** generoso en AI Studio) | Rapidísimo y prácticamente gratis para uso personal; ideal si no quieres ni dar la tarjeta. |
| `gpt-5-mini` / `gpt-4o-mini` | OpenAI | ~$0.15–0.25 / $0.60–2.00 | Alternativa estable y muy probada; calidad de instrucciones sobresaliente para su precio. |

\* Precios orientativos; consulta la página de cada proveedor, cambian con frecuencia.
Para dimensionar: un texto de ~400 palabras ronda 1 000 tokens → **miles de textos por ~1 USD**
con cualquiera de estos modelos.

### Open source / locales (Ollama, gratis)

| Modelo | Tamaño | VRAM/RAM recomendada | Por qué |
|--------|--------|----------------------|---------|
| ⭐ `phi4:14b` | 14B | ~12–16 GB | El que mejor resultado da en este proyecto: longitud fiel, inglés natural, diálogos creíbles y rápido en GPUs de 12–16 GB. |
| `qwen2.5:14b` | 14B | ~12–16 GB | Probado también con Limn; muy buen seguimiento de instrucciones y JSON limpio. |
| `llama3.1:8b` | 8B | ~8–12 GB | La opción ligera: corre en equipos modestos; textos algo más cortos pero perfectamente usables. |

> Regla práctica: elige un modelo que **quepa entero en tu VRAM**. Si se desborda a CPU, la
> generación pasa de segundos a minutos.

## 📖 Cómo se usa

1. **Genera un texto**: botón **«＋ Nuevo texto»** → escribe un tema, elige nivel CEFR,
   longitud y voz → **Generar**. La IA escribe el texto y elige 8–15 palabras clave; luego
   se sintetiza la voz con sus tiempos por palabra.
2. **Lee y escucha**: dale a ▶ y sigue el resaltado. Haz **clic en cualquier palabra** para
   saltar el audio a ese punto (ideal para practicar la pronunciación primero). Cambia la
   velocidad (0.75x/1x/1.25x) o el modo de resaltado (palabra/oración) en la barra inferior.
3. **Aprende vocabulario**: pasa el mouse sobre una palabra para ver su **traducción y
   definición**. Las **palabras clave** (subrayadas en azul) se pueden marcar como
   *Nueva / Aprendiendo / Conocida*; revísalas luego en la sección **Vocabulario**.

![Dashboard](docs/screenshots/dashboard.png)

## 📚 Biblioteca semilla (opcional)

Para empezar con varios textos ya cargados:

```bash
bun run seed
```

Genera ~12 textos variados (texto + audio + tiempos) en `data/library/` y construye su
`index.json`. Usa el proveedor de IA configurado. Con modelos locales o el free tier puede
tardar varios minutos.

## 🛠️ Scripts disponibles

| Comando | Descripción |
|---------|-------------|
| `bun dev` | Arranca frontend (5173) y backend (3000) en paralelo |
| `bun run build` | Build de producción del frontend |
| `bun run seed` | Genera la biblioteca semilla en `data/library/` |
| `bun test` | Ejecuta la suite de tests |

## 📂 Estructura del proyecto

```
limn/
├── frontend/          # React + Vite + TS + Tailwind
│   ├── public/        # logo, favicon
│   └── src/
│       ├── components/ # ReadingPane, PlaybackBar, SettingsPanel, ConfirmModal, …
│       ├── hooks/      # useSyncedHighlight (rAF), useAudio, useDictionary, useTranslation
│       ├── store/      # stores de Zustand
│       ├── db/         # Dexie (palabras, textos)
│       ├── i18n/       # cadenas ES/EN
│       └── lib/        # tokenización, paginación, cliente del backend
├── backend/           # Bun + Hono
│   └── src/
│       ├── routes/     # generación de texto/audio, biblioteca, ajustes de IA
│       └── services/   # textGen (multi-proveedor), aiConfig, edge-tts, caché
├── scripts/           # seed-library.ts
├── data/              # biblioteca semilla, caché de audio y ai-config.json (no se versiona)
├── docs/screenshots/  # capturas para este README
└── .env               # API keys opcionales (no se versiona)
```

## ⚙️ Cómo funciona el resaltado

`edge-tts` devuelve, para cada palabra hablada, un `WordBoundary` con `offset` y `duration`
en unidades de 100 ns. Se convierten a segundos (`start = offset / 1e7`) y se emparejan 1:1
con los tokens del texto. En reproducción, un bucle con `requestAnimationFrame` lee
`audio.currentTime` y, mediante un puntero/búsqueda binaria sobre los `start`, resalta la
palabra activa sin tirones ni desfase.

## 🔧 Solución de problemas

| Problema | Solución |
|----------|----------|
| *«No AI provider configured»* al generar | Abre ⚙️ Ajustes de IA y configura un proveedor (o Ollama). |
| *«Ollama not detected at localhost:11434»* | Arranca Ollama: `ollama serve`. Verifica con `ollama list`. |
| La generación con Ollama es muy lenta | Usa un modelo que quepa entero en tu VRAM (p. ej. `phi4:14b` en 16 GB, `llama3.1:8b` en 8–12 GB); los que se desbordan a CPU tardan varios minutos. |
| Error 429 (rate limit) con la nube | El backend reintenta solo con espera exponencial; espera unos segundos o usa Ollama. |
| El puerto 3000 o 5173 está ocupado | Cierra la otra instancia de `bun dev` (o cambia `PORT` para el backend). |
| Una palabra no tiene traducción | MyMemory a veces no conoce el término; la definición en inglés sigue disponible. |

## 📝 Notas

- App de un solo usuario, local, sin login ni sincronización en la nube.
- El audio se cachea por hash de `texto + voz`; no se regenera si ya existe.
- La configuración de IA vive en `data/ai-config.json` y nunca se expone al frontend.

## 🤝 Contribuir

¿Ideas, bugs o mejoras? Lee la guía de contribución en
[CONTRIBUTING.md](CONTRIBUTING.md): cómo montar el entorno, convenciones de código y flujo
de pull requests.

## 📄 Licencia

Este proyecto está bajo la licencia [MIT](LICENSE). Úsalo, modifícalo y compártelo libremente.
