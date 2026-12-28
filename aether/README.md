# Aether

Compañero privado de plata. App Expo (React Native), sin cuentas ni servidor propio.
Es independiente de la app web DWF que está en la raíz del repo: no comparten código ni datos.

## Correrla

Hace falta Node 22 o más.

```bash
cd aether
npm install
npx expo start
```

Escaneá el QR con Expo Go (tiene que soportar el SDK 58).

Para instalarla como app propia en Android (APK, necesita una cuenta gratuita de Expo):

```bash
npx eas-cli@latest build -p android --profile preview
```

Los datos de Expo Go y los de la app instalada son independientes. Para uso real, usá la instalada.

## Encender a Aether

En **Núcleo → Cerebro de Aether** pegá una API key de Anthropic (platform.claude.com). El uso de la API se
paga aparte. Se guarda cifrada en el teléfono (`expo-secure-store`) y no va en el código.

Todo funciona sin internet menos el chat. Al chatear se envían a la API: el mensaje, la conversación
reciente (40 mensajes), los totales, los últimos 120 movimientos con sus notas y, si Aether los consulta,
movimientos más viejos.

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/app` | Las cinco pestañas (Expo Router). |
| `src/ui` | Tema y componentes. |
| `src/domain` | Cálculos, patrones, frases del inicio y exportación. Sin React. |
| `src/data` | SQLite (`schema.ts`) y estado de la app (`store.tsx`). |
| `src/ai` | Personalidad (`persona.ts`), datos que ve (`context.ts`) y llamada a la API (`aether.ts`). |
| `src/platform` | Llavero y compartir archivos (nativo y web). |

Los importes se guardan en centavos. **Disponible** = ingresos − gastos − ahorro.

```bash
npm test
npm run typecheck
```

La versión web (`npx expo start --web`) es solo para vista previa: ahí la API key queda sin cifrar.

## Pendiente

- Importar un respaldo JSON (hoy solo se exporta).
