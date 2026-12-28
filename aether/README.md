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

### Instalar el APK sin compu (Android)

Cada cambio en `aether/` hace que GitHub compile el APK y lo pruebe en un emulador. Desde el teléfono, con tu
sesión de GitHub iniciada: **Actions → Aether APK →** la última corrida en verde **→ Artifacts → aether-apk**.
Bajás el zip, lo abrís e instalás (Android pide permitir apps de orígenes desconocidos). Las versiones nuevas se
instalan encima y conservan los datos. El APK va firmado con la clave de prueba estándar de React Native:
alcanza para uso personal, no para publicarlo en una tienda.

### Con Expo (APK en la nube de Expo, cuenta gratuita)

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

## Respaldos

**Núcleo → Exportar JSON** guarda todo menos la API key. **Importar respaldo** lo suma a lo que haya: lo que
coincide se actualiza y no se borra nada.
