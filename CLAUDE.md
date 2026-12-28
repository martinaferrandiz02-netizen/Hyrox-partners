# Pairx — contexto del proyecto

Pairx es una app para encontrar pareja para carreras híbridas en categoría Doubles, con tiempos verificados mediante certificado oficial.
Fundadora: Martina Ferrandiz. Responsable legal en Alicante (España). Contacto: hello.pairx@gmail.com (nunca el email personal).

**Cómo trabajar con Martina:** español, tono cercano, paso a paso y orientado a la acción. Cuando hay que tocar algo en Supabase, Codemagic, Apple, etc., explicar exactamente dónde pulsar. Nunca pedir ni repetir contraseñas en el chat ni guardarlas en el repo.

## Stack

- React 19 + Vite 8, ESLint (las exportaciones que no son componentes van en archivos `.js`).
- Supabase: auth, Postgres con RLS, storage (`videos`, `certificados`, `avatares`), realtime y Edge Functions (`borrar-cuenta`, `verificar-certificado`).
- Web: Vercel → https://pairx-app.vercel.app (rama `main`).
- App móvil: Capacitor 7 (`com.pairx.app`, `webDir: dist`). Solo iOS por ahora (Android aparcado). Solo iPhone (TARGETED_DEVICE_FAMILY = 1), sin iPad.
- Compilación iOS en Codemagic (el Mac de Martina es Intel con macOS 13, no puede usar Xcode actual). Workflow `ios` en `codemagic.yaml`, se lanza al hacer push a la rama `ios` → sube a TestFlight (grupo interno "Equipo"). iOS mínimo 15.0. Codemagic usa **`xcode: 26.6` a propósito**: con Xcode 27 iOS exige "escenas" y Capacitor 7 no las trae → la 1.0.1 se cerraba al abrir (rechazo de Apple, 21-dic). Volver a `latest` solo tras actualizar a Capacitor 8.5+. El Podfile fuerza iOS 15 en todos los pods. Si falla "Compilar", el error real está en el artefacto `App.log` (…_artifacts.zip).
- Ramas: `main` (web), `backend`, `ios` (dispara build). Normalmente se empuja el mismo commit a las tres.
- macOS no distingue mayúsculas: nunca dos archivos que solo difieran en mayúsculas (pasó con `entrenos.js` / `Entrenos.jsx` y `moderacion.js` / `Moderacion.jsx`). `npm run build` lo comprueba antes (scripts/comprobar-nombres.mjs). Los módulos de datos se llaman `datosX.js`.
- Los SQL de `supabase/*.sql` los ejecuta Martina a mano en el SQL Editor. Hay conector de Supabase: consultas de lectura sí; cualquier cambio, solo con su sí explícito.
- Calidad: `npm run lint`, `npm test` (vitest, `pruebas/`) y `npm run build` antes de cada push. Componentes de pantalla en su archivo (`Inicio`, `Rankings`, `Parejas`…); nada de estilos dentro del código (utilidades al final de `App.css`).
- Nunca `window.alert/confirm`: usar `confirmar()` / `avisar()` de `src/avisos.js` (en iPhone el cuadro del sistema sale con "localhost"). Cargas con `<Esqueleto />`. Vibración con `vibrar()` (`@capacitor/haptics`).

## Idiomas

- Español (base), inglés, francés e italiano. Textos en español dentro del código con `t('…')` (`src/i18n.js`); traducciones en `src/idiomas/{en,fr,it}.json` (clave = texto en español). Variables `{nombre}`; plurales `tn(n, '{n} miembro', '{n} miembros')`. Al añadir un texto nuevo, añadir su traducción a los tres JSON.
- Idioma: el del iPhone (si no es uno de los cuatro, inglés) y selector en Ajustes → Idioma y en la pantalla de acceso (ES · EN · FR · IT). Se guarda en `localStorage` y en la cuenta (`user_metadata.idioma`) para los correos.
- Los datos se guardan en español (división, sexo, motivos, carreras del calendario) y se traducen al mostrarlos. Carreras del calendario: `nombreCarrera` / `nombreEvento` / `nombrePaisCal` (`datosCarreras.js`); ciudades: `nombreCiudad` (`ciudades.js`).
- El panel de Moderación (solo admins) se queda en español. Los mensajes de error del servidor (`verificar-certificado`) también.
- Correos de Supabase con condiciones por `.Data.idioma`; páginas legales `*.en.html`, `*.fr.html`, `*.it.html` (prevalece la española); `urlLegal()` elige la del idioma.
- iOS: `CFBundleLocalizations` (es, en, fr, it) en Info.plist (sin esto el WebView dice siempre "en") y permisos traducidos en `ios/App/App/<idioma>.lproj/InfoPlist.strings`.

## Diseño

Estilo "app de running deportiva": limpio, ordenado, profesional. Fondo negro y acento lima.
Tokens: `--bg #0a0a0a`, `--accent #e8ff3c`, `--surface #141414`, `--line #242424`. Tipografías Barlow Condensed (títulos y números) e Inter. Iconos lucide-react. Listas con líneas finas (`.fila`), franja de estadísticas (`.stats`), pestañas subrayadas. La pantalla no se mueve ni en horizontal ni en vertical (layout bloqueado): sin zoom (viewport `maximum-scale=1, user-scalable=no`), campos de texto a 16 px como mínimo (iOS hace zoom con menos), `ios.scrollEnabled: false` en capacitor.config.json.

## Decisiones de producto (no cambiar sin preguntar)

**Ranking**
- Tiempos, no puntos. Solo se compara dentro de división + categoría + sexo (en Doubles mixto se ignora el sexo).
- "Top X %" solo si hay 10 o más atletas en el grupo.
- Clubs: cualquiera puede escribir su club (aparece en el buscador si ya existe). En el ranking solo salen los clubs con al menos 10 atletas verificados, ordenados por la media de sus 10 mejores tiempos. Los que no llegan simplemente no aparecen. Abajo del todo hay un aviso profesional que no dice el número mínimo.

**Carreras**
- Se añade una carrera solo subiendo el certificado: la app lee el tiempo, los parciales y cuántos atletas hay. El usuario elige la carrera de una lista del calendario (`src/data/calendario.json`) y confirma división y categoría.
- Próximas carreras: se muestran TODAS las de los 12 meses siguientes (desde hoy), agrupadas por mes, sin cortar la lista. Si el calendario oficial publicado acaba antes, aviso abajo. Fuente: hyrox.com/find-my-race (sin Youngstars ni carreras sin fecha); se respetan los `id` existentes. La app descarga `https://pairx-app.vercel.app/calendario.json` al abrirse (se genera al compilar), así que una carrera nueva solo necesita subir la web, no pasar por Apple.
- El nombre de la cuenta tiene que aparecer en el certificado (en Doubles, uno de los dos). Si no coincide, aviso claro en rojo explicando por qué.
- Perfil → pestaña Carreras: "Próximas carreras" (con opción "Busco pareja") e "Historial". Al subir el certificado de una próxima, pasa al historial automáticamente.
- El PDF del certificado es privado (bucket `certificados` privado, `supabase/certificados_privados.sql`): solo lo abren su dueño y las admins con enlace temporal; los demás ven solo los tiempos. En Doubles se avisa de que el certificado lleva el nombre de la pareja (privacidad actualizada).
- Certificados oficiales (vistos en uno real de Martina): PDF de mika:timing (Author `mikatiming.de`, Producer `TCPDF`, Title `Urkunde`, fuentes BrutalType/MartianMono, una sola revisión, CreationDate = ModDate). Solo traen nombres, TOTAL TIME, TOTAL RUN-TIME y AG RANKING: NO hay parciales por estación.
- `verificar-certificado` comprueba el origen: editado/guardado con otro programa → rechazado; formato desconocido → pendiente (revisión manual en Moderación → Certificados); oficial → verifica nombre y tiempo. Imágenes siempre pendientes. Excepción: la cuenta de prueba de Apple (hello.pairx+revision@gmail.com).
- APARCADO (Martina, 22-nov): la comprobación de origen está en el código de `verificar-certificado`/`moderar` y `supabase/revision_certificados.sql`, pero SIN desplegar ni ejecutar. La web de resultados ofrece 6 formatos; hay 3 vistos (certificado TCPDF sin estaciones, y dos impresiones de página Chrome/Skia con estaciones y enlace a results.hyrox.com, fáciles de falsificar). Falta ver un certificado con estaciones antes de decidir. No cambiar aún la captura 3 ni la descripción de la App Store.
- Huella anti-duplicados = tiempos + nombres del certificado. Faltan más certificados reales (otras carreras/temporadas) para confirmar que el formato no cambia.
- Cada carrera del historial es pública o privada. El mejor tiempo verificado siempre se ve en el perfil y en el ranking.
- Al registrarse: si ya ha competido → "Añade tu carrera más reciente"; si no → "¿Cuál es tu próxima carrera?".
- Pendiente a propósito: verificación de identidad (DNI), bloquear el nombre tras verificar y "esta carrera es mía". No hacer hasta que Martina lo pida.

**Entrenos**
- Registro manual. Dos tipos: Running (8 filas: metros con "m" + tiempo) y Estaciones (8 estaciones). No hace falta rellenarlo todo; los totales son automáticos.
- En Running una fila solo cuenta si tiene metros Y tiempo (si falta algo, aviso). Decisión firme: no hacer los metros opcionales.
- Tiempos con casillas min / seg (no con dos puntos).
- Visibilidad: público / amigos (se siguen mutuamente) / privado.
- "Próximamente" abajo y pequeño.
- Si alguien no tiene carreras verificadas, sus marcas se rellenan con sus mejores entrenos (etiqueta "Entreno").

**Social**
- Seguir a gente. En perfiles ajenos no se ve el número de seguidores; en el tuyo sí. "Seguidores" y "Siguiendo" se pueden pulsar para ver la lista y abrir perfiles.
- Al recibir una solicitud de pareja se puede abrir el perfil y ver sus tiempos.
- Parejas → Buscar: fila "Buscan pareja para" con las próximas carreras donde alguien busca pareja (primero las carreras a las que también vas tú, marcadas con ✓). Pulsar una filtra a esa gente. En la tarjeta sale "Busca pareja para X" y, si coincide, "Tú también vas". Quien busca pareja para una de tus carreras sale primero. La solicitud menciona la carrera.
- Una sola etiqueta de nivel: "✓ Verificado" (certificado subido), "Ha competido · sin verificar" o "Aún no ha competido".

**Cuenta**
- Correos de Supabase en español con diseño Pairx: `supabase/emails/` (confirmar registro, recuperar contraseña, cambiar email; el asunto va en la primera línea). Se pegan en Supabase → Authentication → Emails.
- Recuperar contraseña desde el login (correo vía SMTP de Gmail de hello.pairx@gmail.com). Contraseña mínima: 8 caracteres, mayúscula, minúscula y número, con icono de ojo.
- Borrar cuenta vía Edge Function `borrar-cuenta` (borra archivos, perfil y usuario).
- Legal: privacidad y términos según la ley española (`public/legal/`). Ayuda y contacto en `public/legal/soporte.html` (URL de soporte de la App Store).

## App Store

- Ficha preparada en el doc "Pairx · Ficha de la App Store": 18+, Salud y forma física / Deportes, gratis. No usar la marca de la competición en textos ni palabras clave.
- Compromiso en las notas de revisión: las denuncias se revisan en menos de 24 h.
- 1.0.1 (build 17) enviada el 20-dic-2026 y RECHAZADA el 21-dic ("crashed on launch", Xcode 27). 1.0.2: Xcode 26, interfaz profesional, calendario completo; probar en TestFlight en el iPhone de Martina ANTES de enviar. Publicación manual. Ficha en es/en/fr/it (subtítulos en Información de la app); capturas solo en español. Notas al revisor con etiquetas en inglés.

## Moderación

- `supabase/moderacion.sql`: tabla `admins`, `es_admin()`, `profiles.suspendido` (cuenta suspendida invisible para los demás; solo el servidor puede cambiarlo), las admins ven y resuelven `denuncias`.
- Edge Function `moderar` (suspender / reactivar / borrar cuenta, solo admins; suspender también banea el login) y `aviso-denuncia` (email a GMAIL_USER al denunciar; secretos GMAIL_USER y GMAIL_APP_PASSWORD).
- Panel en Ajustes → Moderación (solo admins): denuncias abiertas / revisadas / cuentas suspendidas. Una cuenta suspendida que aún tenga sesión ve la pantalla "Cuenta suspendida".

## Ideas ofrecidas y aún no aprobadas

