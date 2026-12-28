# Decisiones

Fecha: 2026-11-14 · Estado: aprobadas por Gonza, salvo donde dice "pendiente".
Complementa a `CLAUDE.md`, que dice qué se hace. Acá va el porqué.

Formato: **decisión** · por qué · alternativa descartada · costo de revertir.

## Marco
- Un usuario, un iPhone 17, costo cero de infraestructura.
- Sin cuenta de desarrollador de Apple: es web instalada, no nativa.
- Mejores prácticas aunque el proyecto sea chico, siempre pesando esfuerzo contra
  recompensa.
- La UX es la razón de ser del proyecto: tiene que sentirse app, no web.

## Stack

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 1 | **Vite + React 19 + TS strict + Tailwind v4 + React Router** | Lo estándar para una SPA móvil; ecosistema PWA maduro. | Angular (lo de Solutech): más pesado para una app chica de un usuario. | caro |
| 2 | **Sin Zustand: Dexie + `useLiveQuery`** | El estado que importa ya vive en IndexedDB y se actualiza solo en la UI; un store sería una segunda fuente de verdad. | Zustand: se suma si aparece estado efímero compartido. | barato |
| 3 | **Sync propio: cambios pendientes + gana la última escritura por fila** | Un usuario y datos que casi solo se agregan: unas 300 líneas con tests. | PowerSync, RxDB, Electric, Dexie Cloud: suman un servicio o una dependencia pesada; Dexie Cloud además reemplaza a Supabase y se pierde el MCP. | medio |
| 4 | **Supabase gratis, São Paulo** | Postgres + Auth + RLS, y el MCP oficial deja que Claude consulte con SQL. | Cloudflare D1: sin MCP equivalente para analizar datos. | caro |
| 5 | **Auth con email y contraseña de Supabase** | Los refresh tokens no vencen en el plan gratuito: se entra una vez. RLS nativo con `auth.uid()`. | Magic link: abre Safari, no la PWA. Token de dispositivo propio: reimplementa Supabase con más superficie de error. | barato |
| 6 | **Cloudflare Workers con static assets, en `*.workers.dev`** | Gratis, sin límite de requests estáticos; el MCP remoto (fase 7) vive en el mismo lugar. Dominio común: sin costo. | Vercel: también sirve. Dominio propio: Gonza no quiere pagar. | barato antes de instalar; después, cambiar de dominio es reinstalar |
| 7 | **CI en GitHub Actions; deploy con Cloudflare Workers Builds, que corre el mismo `npm run verify` antes de publicar** | Una rutina inválida nunca llega al teléfono, y no hace falta guardar un token de Cloudflare en GitHub. | Deploy desde Actions con `wrangler-action`: suma un secreto para el mismo resultado. | barato |
| 8 | **Biome** | Una herramienta y una config para lint y formato. | ESLint + Prettier: más piezas para el mismo resultado. | barato |
| 9 | **Vitest + Playwright WebKit para 2 o 3 flujos críticos** | El dominio se prueba en unidades; offline y recarga se prueban con un browser parecido a Safari. | Solo pruebas manuales en el iPhone. | barato |

## Datos y dominio

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 10 | **La versión de la rutina es el hash del contenido** | Cualquier cambio genera versión nueva sin depender de acordarse de subir un número. | Campo `version` manual. | barato |
| 11 | **Planes con los días completos, sin herencia** | Es más fácil de editar (también para Claude) y de validar que una lógica de overrides. | "El 4d es el 5d con estos cambios". | barato |
| 12 | **Unilateral = ejercicio propio del catálogo** (corregida en la fase 2; antes era un dato de la firma) | La extensión bilateral y la unilateral no se pueden comparar, y como el historial sigue al ejercicio, tampoco tienen que mezclarse en sus gráficos. | Un flag "unilateral" en el slot y en la firma: mezclaba los dos en el historial del ejercicio. | barato |
| 13 | **La descarga no es referencia ni cuenta para progresión** | Son las mismas cargas con la mitad de series: no mide progreso. | Tratarla como una semana más. | barato |
| 14 | **Solo el Día 5 se puede saltear, con un botón** | "No se saltea, se rota"; el Día 5 es el complementario (PDF). | Saltearlo automáticamente al cambiar la semana calendario: es más sorpresivo. | barato |
| 15 | **Descarga: mitad de series redondeando para arriba** | Decisión de Gonza. | Redondear para abajo. | barato |
| 16 | **Cintura: se guardan las 3 mediciones** | El promedio se deriva; las mediciones crudas no cuestan nada. | Guardar solo el promedio. | barato |

## UX

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 17 | **Modo claro, único** | Preferencia de Gonza. | Oscuro por defecto (pedido original). | barato con tokens |
| 18 | **Panel inferior como superficie de control de la serie actual** | Uso con una mano: todo lo que se toca en cada serie queda al alcance del pulgar. | Steppers y toggles en cada fila: se aprieta todo y queda lejos del pulgar. | medio |
| 19 | **Teclado nativo (`inputmode`) al tocar el número** | Es lo pedido. Si en el gimnasio se siente torpe, se evalúa un teclado propio después de la fase 3. | Teclado numérico propio desde el principio. | medio |
| 20 | **Tab bar flotante con 4 secciones: Hoy, Historial, Cuerpo, Ajustes** | Acompaña el lenguaje de iOS 26. En la sesión activa no hay tab bar: es pantalla completa. | Tab bar pegada al borde. | barato |
| 21 | **"Cadencia ok" viene marcada; un toque la desmarca** | Cansado, es fácil olvidarse de marcarla, y eso bloquearía las sugerencias de progresión. Aprobado con los lienzos. | Desmarcada por defecto. | barato |
| 22 | **Fin del descanso solo visual en la app** (desde la fase 8 se suma un push opcional, decisión 78) | Decisión de Gonza. Safari no vibra y el sonido depende del modo silencio. El push lo suena iOS, con sus reglas de silencio y Concentración. | Pitido corto + visual. | barato |

## Después de los lienzos (14/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 23 | **Unidad de carga por ejercicio: kg (default), lb o ladrillos. Cada serie guarda su unidad** | Hay máquinas en libras y máquinas viejas donde se cuentan ladrillos. Guardar la unidad en la serie hace que un cambio no reescriba el pasado. | Unidad global: los ladrillos no tienen sentido global. Por serie: un toque más en cada serie. | medio |
| 24 | **lb se convierte a kg; los ladrillos no** | Un ladrillo pesa distinto en cada máquina: solo se compara con ladrillos y queda fuera del volumen en kg. | Configurar kg por ladrillo: nadie lo pidió. | barato |
| 25 | **Un solo gimnasio** | Gonza entrena siempre en el mismo: la máquina queda implícita en el ejercicio. | Registrar el gimnasio en cada sesión. | medio (habría que agregarlo a la firma) |
| 26 | **El historial sigue al ejercicio, no al lugar en la rutina. Ids de catálogo estables** | Al cambiar de rutina o reemplazar un ejercicio, el historial tiene que seguir sirviendo para comparar. | Comparar con lo que había en ese lugar de la rutina. | caro (ids estables desde el día 1) |
| 27 | **Terminar con pendientes cuenta como hecha** | "Cumplir sesiones" es la prioridad 1; repetir el mismo día desarma la semana. | Que no cuente y se repita el día. | barato |
| 28 | **Sin series de aproximación** | Menos toques; no entran en ningún cálculo. | Anotarlas aparte. | barato |
| 29 | **Carga tardía con fecha pasada** | Decisión de Gonza: si un día no anotó, lo carga después. Obliga a que la rotación y la semana se calculen con la fecha de cada sesión. | Solo editar sesiones existentes. | barato |
| 30 | **Test de banca: aviso en Upper A de la semana 5; el orden de la sesión es libre** | El PDF lo pide en la última semana cargada; el orden libre ya permite hacer la banca primero. | Reordenar la sesión sola. | barato |

## Fase 1 (14/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 31 | **El repo va en la cuenta personal de GitHub, por SSH con una clave y un alias propios** | En esta Mac ya está logueada otra cuenta (`gruiz-flyingheads`); el alias `github-gym` aísla la personal sin tocar la otra. | Token HTTPS en el llavero. | barato |
| 32 | **Actualización con aviso (`registerType: 'prompt'`), sin recarga automática** | Una recarga a mitad de una serie sería un mal momento; se aplica cuando Gonza toca Actualizar. | `autoUpdate`. | barato |
| 33 | **Paleta de Tailwind borrada: solo existen los tokens del diseño** | "Cero hex sueltos" lo verifica el compilador de clases, no la revisión. | Convivir con la paleta default. | barato |
| 34 | **Versiones al día: Vite 8, TypeScript 7, React Router 8, Vitest 5** | Proyecto nuevo: arrancar en lo vigente evita una migración apenas empieza. | Versiones anteriores "probadas". | medio |

## Fase 3 (14/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 35 | **Sin historial: peso vacío y reps en el piso del rango; no se puede completar sin peso** | Inventar un peso sería peor que pedirlo. | Prellenar desde la referencia secundaria (otro día): otro contexto. | barato |
| 36 | **Cambiar el peso de una serie lo lleva a las pendientes que siguen (mismo lado)** | Es lo que pasa en el gimnasio: si subís, subís todas. | Cada serie independiente. | barato |
| 37 | **El descanso también corre después de la última serie del ejercicio** | Es el descanso antes del ejercicio siguiente. | Cortarlo al terminar el ejercicio. | barato |
| 38 | **Las reps de la técnica no suman al volumen** | En el drop set el peso ya no es el mismo; mejor subestimar que inventar. | Sumarlas con el peso de la serie. | barato |
| 39 | **La técnica va en la última serie, contando las agregadas** | "Siempre en la última serie". | Fijarla en la última prescripta. | barato |
| 40 | **Series guardadas con id determinístico (`session:slot:exercise:number:side`)** | Cada toque es un `put` idempotente: sin búsquedas ni duplicados, y listo para sincronizar. | Ids aleatorios. | medio |

## Fase 4 (14/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 41 | **Cursor de pull = secuencia de Postgres asignada por trigger** | No depende del reloj del teléfono; nunca se saltea un cambio. | `updated_at > último visto`: dos escrituras en el mismo instante o un reloj corrido pierden filas. | caro |
| 42 | **Gana la última escritura por fila, con la hora del teléfono; el trigger ignora versiones más viejas** | Un usuario y casi siempre un teléfono: los conflictos reales son raros y así se resuelven solos. | Merge por campo o CRDT: complejidad sin un caso que lo pida. | medio |
| 43 | **Marca de pendiente explícita en `acciones.ts`, sin hooks de Dexie** | Es explícito y se testea; los hooks no distinguen fácil una escritura propia de una que baja del servidor. | Hooks `creating`/`updating`. | barato |
| 44 | **Supabase local en Docker para probar** | La única forma de probar RLS, triggers y login de verdad antes de tocar el proyecto real. | Probar solo con dobles. | barato |
| 45 | **URL y clave publicable en `.env` commiteado** | Son públicas por diseño; evita configurar variables en Cloudflare. | Variables de entorno en Cloudflare. | barato |
| 46 | **Login ofrecido una vez al abrir y después desde Ajustes; sin signup en la app** | Hay un solo usuario y se crea a mano; la app sigue andando sin cuenta. | Login obligatorio. | barato |
| 47 | **Cron semanal en Actions contra `public.heartbeat()`** (antes `latido()`) | El plan gratuito pausa el proyecto tras 7 días sin actividad. | Reactivarlo a mano desde el dashboard. | barato |

## Código en inglés (14/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 48 | **Todo el código en inglés: identificadores, archivos, rutas, comentarios, tests, ids del catálogo, valores de enums, claves de `routine.json`, tablas y columnas** | Pedido de Gonza: no tolera código en español. Se hizo antes de tener datos reales, así que los ids y las tablas se pudieron renombrar sin migrar nada. | Solo identificadores; o dejar la base en español con un mapeo. | caro: desde acá los ids quedan congelados |
| 49 | **La pantalla, `CLAUDE.md` y `decisiones.md` siguen en español; los commits van en inglés** | La app es para Gonza; los docs también. | Todo en inglés. | barato |
| 50 | **Un valor de enum nunca se muestra crudo: pasa por un mapa a su etiqueta** (`TECHNIQUE_LABEL`, unidad, cadencia `slow` → "lenta") | Los valores en inglés no pueden llegar a la pantalla. | Dejar los valores en español. | barato |
| 51 | **Dexie pasa por la versión 4 (borra las tablas) y la 5 (las crea en inglés); Supabase recibe una migración que borra las tablas vacías y las crea con los nombres nuevos** | No había datos: copiar no aportaba nada. Dexie no puede cambiar una clave primaria en el lugar (la de `meta` cambiaba), por eso hace falta la 4; la 5 además siembra el mesociclo 1, que `populate` solo crea en una base nueva. La primera migración queda como historia (ya está aplicada). | Migrar filas; reescribir la primera migración (obliga a reparar el historial remoto). | barato |

## Fase 5 (14/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 52 | **Retroceso = peso tope y, a igual peso, reps a ese peso** | Subir de peso y volver al piso nunca cuenta como bajar, que es justo lo que pide la doble progresión. | 1RM estimado y volumen: los dos dan falsa alarma después de subir de peso. | barato |
| 53 | **La cadena de retroceso cruza mesociclos** | Decisión de Gonza. La descarga nunca cuenta. | Solo dentro del mismo mesociclo (evitaba el aviso en la semana 1). | barato |
| 54 | **Sin sugerencia de subir en la semana 1 ni en la descarga** | En calibración se buscan las cargas para RIR 2–3; la referencia suele ser la semana 5, a RIR 1. | Sugerir en todas las semanas de trabajo. | barato |
| 55 | **Las series agregadas a mano no cuentan ni para subir ni para el retroceso; una sesión con series de menos no entra en la cadena** | La serie extra de las semanas 4–5 suele salir con menos reps y bloquearía la progresión o daría falsa alarma. | Contar todas las series hechas. | barato |
| 56 | **"Para la próxima" del resumen: los que suben y los que quedaron a exactamente 1 rep** | Como en el lienzo: la lista queda corta y muestra lo que está por pasar. Una serie sin cadencia no es "a 1 rep". | Todos los ejercicios; solo los que suben. | barato |
| 57 | **El aviso de subir se aplica con un toque y el estado "aplicado" se deriva de los pesos** | Es una sugerencia: no cambia nada solo. Derivarlo evita guardar una marca más. | Guardar si se aplicó. | barato |

## Fase 6 (15/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 58 | **Una semana necesita 3 pesajes para compararse y contar para el aviso de +0,4** | Con 1 o 2, un día con agua o sal mueve demasiado el promedio. | Contar cualquier semana; pedir 4. | barato |
| 59 | **El aviso de +0,4 mira solo semanas terminadas** | La semana en curso cambia día a día: el aviso aparecería y desaparecería. | Incluir la semana en curso. | barato |
| 60 | **El peso se carga o edita hoy y ayer; más atrás no** | Cubre el olvido habitual sin agregar un selector de fecha. | Solo hoy; cualquier fecha. | barato |
| 61 | **Circunferencias: las 5, un valor cada una, "Toca medir" a los 30 días** | Medir siempre del mismo lado alcanza para ver la tendencia. | Ambos lados en las de a pares. | barato |
| 62 | **Carga tardía desde el inicio del mesociclo 1 hasta ayer; no con una sesión en curso** | Antes del arranque no hay mesociclo ni semana que asignar. Una sola sesión en curso a la vez. | Cualquier fecha; un límite de 14 días. | barato |
| 63 | **Una sesión cargada después se ordena al final de su día y su vez anterior solo mira lo anterior a esa fecha** | Así la rotación, el resumen y el prellenado la tratan como si se hubiera hecho ese día. | Ordenarla por el momento en que se cargó. | medio |
| 64 | **Historial: "n de m" cuenta el Día 5 salteado; el historial de un ejercicio se agrupa por día de rutina** | El Día 5 salteado cuenta para la rotación. Por día de rutina se ve el progreso comparable; otra prescripción del mismo día aparece como "No equivalente". | Agrupar por firma exacta. | barato |

## Fase 7 (15/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 65 | **Export: el JSON es el respaldo completo; el CSV, una fila por serie hecha** | Como en el lienzo (Ajustes › Datos). El CSV es para una planilla; el cuerpo queda en el JSON. | Un segundo CSV con el cuerpo. | barato |
| 66 | **El export se arma con datos ya en memoria y se comparte con la hoja de iOS; si no se puede, se descarga** | iOS solo abre la hoja si `navigator.share` se llama dentro del toque, sin esperar a IndexedDB. | Leer IndexedDB al tocar: la hoja fallaría. Una hoja intermedia con "Compartir": un toque más. | barato |
| 67 | **El MCP remoto vive en el mismo Worker que la app** | Un deploy y un dominio. `run_worker_first` deja los archivos de la app fuera del Worker. | Un Worker aparte: otro deploy y otra URL. | barato |
| 68 | **OAuth con el login de Supabase; escribir la contraseña es el consentimiento** | Decisión de Gonza: tiene que andar en la app de Claude, que necesita OAuth. Sin una sesión propia del Worker no hay nada que falsificar desde otro sitio. La página muestra el cliente y a qué host va el acceso. | Token en el header: solo sirve en Claude Code. URL secreta: si se filtra, se leen los datos. | medio |
| 69 | **El MCP lee y escribe como Gonza: su sesión de Supabase va cifrada en el grant y aplica RLS** | No hay ningún secreto de Supabase en Cloudflare. El token de acceso vive menos que el de Supabase, y al refrescarlo se refresca la sesión. Si Supabase la rechaza, el grant se revoca y Claude pide entrar de nuevo. | `service_role` como secreto del Worker, filtrando por `user_id` en el código. | medio |
| 70 | **Escrituras: peso, cintura, circunferencias y notas, con las reglas de la app** | Decisión de Gonza. Sesiones, series y mesociclos tienen reglas (rotación, firma, inicio del mesociclo) que viven en la app. | Solo lectura. | barato |
| 71 | **Un proveedor OAuth por origen** | La URL del MCP va dentro de cada token: así anda en workers.dev, en las previews y en localhost sin configurar la URL. | Fijar la URL en `wrangler.jsonc`. | barato |
| 72 | **SDK de MCP v2 (`@modelcontextprotocol/server`) sin estado, y `@cloudflare/workers-oauth-provider`** | El SDK v2 trae soporte para Workers y pocas dependencias. Sin estado no hacen falta Durable Objects. | El paquete `agents` de Cloudflare: más pesado para lo mismo. | barato |
| 73 | **`verify` también empaqueta el Worker (`wrangler deploy --dry-run`)** | Un error de bundle del MCP aparece en el PR y no recién en el deploy. | Dejarlo para Workers Builds. | barato |
| 74 | **El MCP de Supabase queda con escritura (antes `read_only=true`)** | Decisión de Gonza, después de cargar el historial de peso: cargas y correcciones de datos sin pasar por la CLI. El esquema sigue yendo solo por migraciones. | Solo lectura, habilitando la escritura un rato cuando hace falta (lo recomendado). | barato |

## Mac (15/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 75 | **En pantallas anchas la app es una columna de 402 px centrada** (`--container-app`) | Decisión de Gonza: la app tal cual el iPhone, como una app de iPhone en la Mac. 402 px es el ancho del iPhone 17 y de los lienzos: los gráficos, dibujados a 338 px, quedan 1:1. Lo fijo (tab bar, panel inferior, botón de Hoy, aviso de versión) se acota a la columna. | Barra lateral y columna de 720 px: diseño que no está en los lienzos. Columna ancha con la tab bar abajo: gráficos a redibujar. Columna de ~480 px (lo que se propuso primero): los gráficos se agrandan con el texto. | barato: es el token |
| 76 | **Desde `sm` las hojas son un modal centrado; se cierran con Esc o con un clic afuera** | Decisión de Gonza: es lo esperable con mouse. Solo cierra un clic que empieza y termina afuera, no una selección de texto que se suelta ahí. En el iPhone siguen siendo hojas inferiores y un toque afuera no las cierra. | Hoja inferior del ancho de la columna. | barato |
| 77 | **Hover y manito solo con mouse (`hover: hover`), con una regla global en `index.css`; sin atajos de teclado** | Decisión de Gonza. Una regla cubre botones, links y filas con control nativo, sin acordarse en cada componente. En el iPhone no aplica. | Enter para completar la serie y Esc para volver: más código y riesgo de dispararse con el teclado del iPhone. `hover:` en cada componente. | barato |

## Fase 8 (15/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 78 | **Aviso de fin de descanso por push, opcional y por dispositivo; se activa solo en Ajustes** | Decisión de Gonza: con el teléfono bloqueado lo visual no se ve. iOS pide el permiso solo tras un toque, y Ajustes es un lugar fijo para prenderlo y apagarlo. | Ofrecerlo además en el panel del primer descanso: un elemento más en el panel. | barato |
| 79 | **Alarma de Durable Object, uno por dispositivo (usuario + suscripción)** | Entra en el plan gratis (SQLite). Una sola alarma por objeto: `setAlarm` la reemplaza (+15 s) y `deleteAlarm` la cancela (Saltar, terminar). Cada `setAlarm` es una escritura: una sesión usa unas 50 de las 100.000 diarias. | Colas con demora: no se pueden cancelar. Cron: de a un minuto. `pg_cron` en Supabase: sondear cada pocos segundos todo el día. | medio |
| 80 | **La app le dice al Worker qué aviso tiene que tener el dispositivo, mirando la sesión en Dexie; sin tablas ni sync** | Las pantallas no cambian: escriben el descanso como antes y `src/push/` reacciona. Mandar el estado deseado (no "sumá 15 s") hace que reintentar sea seguro. Un pedido a la vez, en orden. | Tabla de suscripciones en Supabase (Dexie v7, migración, mapeo): más piezas para un dato de un solo dispositivo. Webhook de Supabase al cambiar la sesión: depende del sync (3 s de demora) y de un secreto en la base. | barato |
| 81 | **El Worker verifica el token de Supabase de la app (`getClaims`)** | Decisión de Gonza. Es el mismo login del sync: nadie más puede usar el Worker para mandar pushes con nuestra clave. Con claves asimétricas verifica sin preguntarle a Supabase. | Sin login: la URL de la suscripción como único secreto. | barato |
| 82 | **Web Push propio con Web Crypto: cifrado RFC 8291 (`aes128gcm`) y VAPID RFC 8292** | Son unas 150 líneas, probadas byte por byte contra el ejemplo del RFC. La librería para Workers que se iba a usar (PushForge) dice RFC 8291 pero cifra con el borrador viejo `aesgcm`, que los navegadores no están obligados a aceptar. | PushForge; `web-push` (usa el crypto de Node, no anda en Workers). | barato |
| 83 | **Mensaje declarativo (`web_push: 8030`) con `mutable`** | iOS 18.4+ lo muestra aunque el service worker no corra, sin penalidad de push silencioso. `mutable` se lo pasa al service worker, que lo muestra con un toque que vuelve a la app donde estaba; en Chrome y la Mac es el camino de siempre. | Push clásico: si el service worker falla, iOS revoca la suscripción. Declarativo sin `mutable`: el toque recarga la app en el ejercicio del descanso. | barato |
| 84 | **El aviso llega aunque la app esté a la vista; al volver se borran los del descanso** | Decisión de Gonza. iOS obliga a mostrar cada push. | Cancelarlo con la app a la vista y reprogramarlo al ocultarse: si iOS congela la app antes del pedido, al bloquear el teléfono no llega. | barato |
| 85 | **Un solo aviso por descanso; vence a los 60 s** (TTL y alarma tarde) | Decisión de Gonza. Tarde, un "Terminó el descanso" llega fuera de lugar. | Un recordatorio al minuto de más. | barato |
| 86 | **"Terminó el descanso · Sigue Prensa · serie 3 de 3"**; al tocarlo, la app donde estaba | Decisión de Gonza. Sale de los mismos slots que la pantalla de la sesión. | Solo el título. Peso y reps de la serie: el prellenado vive en la pantalla del ejercicio. Abrir siempre el ejercicio que sigue. | barato |
| 87 | **Cada dispositivo con el aviso prendido avisa los descansos que ve** | Decisión de Gonza. En la práctica avisa el que se usa para entrenar: el otro ve el descanso recién cuando sincroniza. | Solo el dispositivo donde empezó el descanso: un dato más en la sesión. | barato |

## Rutina completa (16/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 88 | **Se entra desde Hoy: los días de la rotación abren su rutina, más un link "Ver la rutina completa"** | Decisión de Gonza. No suma una pestaña a la barra (decisión 20). | Una sección en Ajustes; una quinta pestaña. | barato |
| 89 | **Muestra la semana y el plan actuales, con selectores para cualquier semana del mesociclo y para el otro plan** | Decisión de Gonza. Ver la semana que viene (o la descarga) sirve para planificar. El mesociclo queda fijo: decide el principal de Lower A. | Solo la semana actual; la rutina base sin ajustar por semana. | barato |
| 90 | **Cada ejercicio con la misma ficha de prescripción que la pantalla del ejercicio** (`PrescriptionCard`, ahora compartida), más el lado que va primero, la alternancia por mesociclo y las alternativas | Decisión de Gonza. Una sola ficha: lo que se ve en la rutina es lo que se ve al entrenar. | Una lista compacta como la de Hoy. | barato |

## Mesociclo al reinstalar (15/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 91 | **La siembra del mesociclo 1 va con `updatedAt: 0`** | Una base nueva (reinstalar) lo sembraba con la hora actual y en el primer sync pisaba el inicio guardado en el servidor: volvía al 7/12. Como versión más vieja posible, el trigger ignora su push y el pull trae la del servidor. | Bajar antes de subir en el primer sync: toca el motor para un solo caso. | barato |

## Peso con dos decimales (18/11/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 92 | **Peso corporal con hasta dos decimales: pesajes, promedios y cambio semanal** | Decisión de Gonza. La balanza mide de a 0,05 y el objetivo es +0,25: con un decimal el cambio no se puede comparar con el objetivo. Cintura y circunferencias siguen con uno. | Solo los pesajes. | barato |
| 93 | **El stepper del peso suma de a 0,05; escribiendo se aceptan dos decimales y se redondea** | Los 273 pesajes históricos van todos de a 0,05. | De a 0,1; de a 0,01. | barato |
| 94 | **Rango en los dos gráficos de peso: 5 sem, 3 meses o Todo, compartido entre Diario y Semanal; arranca en 5 sem** | Decisión de Gonza. Con el historial desde octubre de 2025 hace falta ver todo sin perder el detalle de las últimas semanas. Una fecha del eje que no entra se omite. | Solo un gráfico más largo. | barato |
| 95 | **El objetivo del semanal arranca en el primer promedio visible y no define la escala: si se va de rango, se corta arriba** | Decisión de Gonza (arranque). La escala por los promedios evita que el objetivo aplaste el gráfico: desde el primer pesaje, a hoy marcaba unos +14 kg. | Arrancar en el inicio del bulk. | barato |
| 96 | **Lista de todos los pesajes por semana (lun–dom), la más nueva arriba, solo para ver** | Decisión de Gonza: los valores exactos, además del gráfico. Cargar y editar sigue siendo hoy o ayer (decisión 60). | Editar desde la lista. | barato |

## Latido diario (07/12/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 97 | **El latido corre todos los días y escribe una fila (`public.keepalive`), en vez de un `select now()` semanal** (reemplaza la 47) | El proyecto se pausó igual el 7/12/2026. Supabase mira la "actividad de la base de los usuarios" de la última semana y dice que unas pocas consultas por día suelen alcanzar; una lectura que no toca ninguna tabla no contaba. Además GitHub atrasa los cron: entre dos corridas semanales pasaron 7 días y 2 horas. | Dos veces por semana (poco margen con los atrasos); el plan pago. | barato |
| 98 | **`heartbeat()` es `security definer` y lo puede llamar la clave publicable** | Así el cron no necesita ningún secreto. Lo único que puede hacer es mover la hora de esa fila. | Un secreto en GitHub con la clave `secret`: más superficie para el mismo efecto. | barato |

## Unidad en plena sesión (07/12/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 99 | **La unidad se cambia también tocándola debajo del peso, en el panel de la serie** (abre las opciones del ejercicio) | Decisión de Gonza. En la primera sesión no encontró el cambio de unidad, que estaba solo en "···", y anotó en kg un tríceps en lb. El panel es donde está anotando. | El encabezado de la columna; dejarlo en "···" más visible. | barato |
| 100 | **Cambiar la unidad pasa a la unidad nueva todas las series de hoy de ese ejercicio, hechas o no, con el mismo número** (acota la 23 a sesiones anteriores) | Decisión de Gonza. Es la misma máquina en la misma sesión: si la unidad cambia, la que estaba era la equivocada, y el número ya se había leído de la máquina. Antes, una serie ya tocada quedaba en kg aunque la pantalla dijera lb. | Solo las pendientes; convertir el peso. | barato |

## Bloque de potencia (07/12/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 101 | **Un tipo de slot nuevo, `"type": "power"`, con complejos, descanso en el par y entre complejos (rangos) y el par de ejercicios con sus reps** | SPEC 5.1. El par es una unidad: un orden fijo y un descanso que depende de en qué parte del complejo estás. Los slots de hipertrofia no cambian (`type` tiene default). | Dos slots enlazados como superserie: el orden y los dos descansos quedarían repartidos entre slots. | medio |
| 102 | **Cada complejo anota una serie por ejercicio, a nombre de ese ejercicio** | El historial sigue al ejercicio (regla dura): la cargada tiene su peso y los saltos su altura, y cada uno se prellena desde su vez anterior. | Una fila por complejo con los dos ejercicios adentro: otra tabla para sincronizar y otro historial. | caro |
| 103 | **"Velocidad ok" por ejercicio, en lugar de la cadencia; una serie de potencia tiene `tempoOk` vacío** | Decisión de Gonza (uno por ejercicio). El check vacío distingue la serie sin otra columna; `speed_ok` es nueva. | Uno por complejo; reusar `tempoOk` con otro significado. | medio |
| 104 | **Los saltos anotan la altura del cajón en cm, de a 5, sin peso** (ejercicios con `height: true`) | Es la carga del salto: sirve para ver si sube o si se bajó por la rodilla. | Solo reps. | barato |
| 105 | **El descanso arranca en el mínimo de cada rango: 15 s después de la cargada, 2 min al cerrar el complejo** | Decisión de Gonza. Se alarga con +15 s. | El máximo; el medio. | barato |
| 106 | **Sin RIR, técnicas, progresión ni alerta de retroceso. La firma lleva `power` en lugar de la cadencia. Descarga: mitad de complejos, redondeando para arriba** | SPEC: velocidad máxima, lejos del fallo. La progresión doble pide llegar al techo del rango, que acá no es la meta. La descarga sigue la regla de las series. | Progresión por velocidad. | barato |
| 107 | **Saltear es todo el bloque; no hay una opción para sacar solo los saltos** | Decisión de Gonza. Sin saltos, la cargada sola se anota igual que el complejo, salvo que quedaría a medias. | "Sin saltos hoy" en las opciones. | barato |
| 108 | **Un complejo cuenta como una serie, recién con los dos ejercicios hechos** | Como una serie unilateral: el progreso de la sesión y el resumen hablan de complejos. | Contar cada ejercicio como una serie. | barato |
| 109 | **Aductores en máquina, 3×10-15 en Lower A de los dos planes; desde el mesociclo 2, 2 series más al final de Día 5 (5 días) o de Lower B (4 días)** | SPEC; decisión de Gonza de sumarlo junto con el bloque. `fromMesocycle` en el slot: el día lista el slot y la app lo muestra desde ese mesociclo. Incremento 2,5 kg. | Un día distinto por mesociclo en `routine.json`. | barato |

## Hojas y ejercicios salteados (08/12/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 110 | **Las opciones del ejercicio y del bloque de potencia llevan un botón "Listo"; "Cargar una sesión pasada", uno "Volver"** | En el iPhone no se podían cerrar: no tenían botón y un toque afuera no cierra las hojas (decisión 76). En las opciones, la única salida era saltear el ejercicio. Decisión de Gonza. En la carga tardía es "Volver", como en las otras hojas con una acción principal: "Listo" al lado de "Empezar a cargar" se lee como confirmar. | Cerrar con un toque afuera también en el iPhone: cambia la 76 para todas las hojas. | barato |
| 111 | **Un ejercicio salteado se retoma al completar una de sus series, o con "Retomar este ejercicio" en "···"** | Decisión de Gonza. Antes quedaba "Salteado" aunque se anotaran series, y solo se deshacía con "Retomarlos" en la hoja de Terminar, todos juntos. Tocar una serie sin completarla no lo retoma. | Solo al completar una serie; solo con el botón. | barato |

## Días de descanso en Hoy (08/12/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 112 | **La tira de la rotación muestra la semana nominal: 7 días, con el día de la semana arriba de cada sesión y los descansos en columnas angostas** | Decisión de Gonza: saber si mañana toca descanso. Mañana es lo que sigue a la última sesión hecha en la tira. Como la semana arranca el lunes con Lower A, el orden de los días es el de la rotación. No marca cuál es hoy: si se desfasa de la semana, chocaría con "Te toca". | Solo el día de la semana sobre los 5 círculos; una línea "Mañana descansás", calculada por día de la semana o relativa a la sesión anterior (lógica de fechas en el dominio). | barato |
| 113 | **La semana nominal es un dato de cada plan en `routine.json` (`weekdays`), copiado del PDF** | Como los días y los avisos de cada plan, va en la rutina y no en el código. El schema exige que liste los días del plan en el orden de la rotación: si no, la tira no coincidiría con la rotación. Cambia la versión de la rutina, que no se usa para comparar sesiones. | Una constante en la pantalla; deducir los descansos de la rotación. | barato |

## Sentadilla belt en Lower B (10/12/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 114 | **En Lower B, la sentadilla belt reemplaza a la prensa, en los dos planes, con la misma prescripción (3×10-15, sin técnicas); prensa y hack quedan como alternativas** | Decisión de Gonza: la hizo en lugar de la prensa el 10/12 y la quiere fija. Es un ejercicio nuevo del catálogo (`belt-squat`), con su propio historial: la prensa de Lower A no se mezcla. El slot pasa a llamarse `belt-squat`. Se aparta del PDF. | Anotarla como alternativa de la prensa en cada sesión. Solo en el plan de 5 días. | barato |
| 115 | **Las 3 series del 10/12 anotadas como Prensa pasan a Sentadilla belt por SQL** (ejercicio, slot y firma), recién con la versión nueva en el teléfono | Decisión de Gonza. Si no, la prensa hereda 200 kg de belt y la próxima Lower B arranca sin vez anterior. Antes de la versión nueva, la app no conoce el ejercicio. | Dejarlas como Prensa. | barato |

## Abdominales en los días Upper (14/12/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 116 | **El crunch pasa de Lower A a Upper A y el ab wheel de Lower B a Upper B, al final del día, en los dos planes, con la misma prescripción** | Decisión de Gonza: los Lower lo desgastan demasiado y al final no le dan ganas. Cada uno va al Upper de su misma letra, el día siguiente en la semana nominal. Los slots conservan su id. La firma cambia de día, así que la primera vez en Upper no hay vez anterior principal ni prellenado: aparece Lower como referencia secundaria. La potencia y los aductores quedan donde están. Se aparta del PDF. | Cruzarlos (crunch en Upper B, ab wheel en Upper A). Pasar la potencia o los aductores a Lower B: no acorta la semana, solo mueve esos minutos. | barato |

## Resumen de una sesión con su versión de la rutina (14/12/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 117 | **El resumen de una sesión arma sus slots con el día de la versión de la rutina con que se hizo; el catálogo, las semanas y los nombres son los de la actual.** Sin esa versión en el teléfono, o si su día no valida con el schema de hoy, usa la actual | Decisión de Gonza. Con la rutina actual, cada cambio esconde series de las sesiones viejas y marca como pendientes slots que ese día no existían: el resumen del 07/12 ya mostraba la potencia y los aductores sin hacer, y con los abdominales en Upper perdía el crunch. Solo el día, porque la versión del 07/12 no tiene `weekdays`, que se agregó después, y entera no valida. Los ids del catálogo son estables y las semanas no cambiaron entre versiones. El historial, el CSV y el MCP leen las series directo y no pierden nada; siguen con la rutina actual. | La versión entera validada con el schema actual: no arregla el 07/12. La versión entera con un schema de lectura más permisivo: hay que mantener dos schemas. | barato |
| 118 | **La Lower B del 10/12 pasa por SQL de la versión `2becf36fe3a6` a `d39554a175dd`**, y una carga por SQL que cambia el slot de una serie mueve también la versión de su sesión | Decisión de Gonza. Sus series ya son de la belt (115), que su versión no tiene: con esa versión, el resumen escondería la belt y mostraría la prensa sin hacer. | Que el resumen use la rutina actual si la versión no tiene el slot de alguna serie. Dejarla así. | barato |

## Extensión bilateral y fly en el plan de 4 días (21/12/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 119 | **En Lower A, la extensión de cuádriceps es bilateral en los dos planes, con la misma prescripción (3×12-15, drop set)** | Decisión de Gonza, al pasar al plan de 4 días a mitad del mesociclo 1. Con el mismo slot, la firma es la misma y el historial y el prellenado siguen de un plan al otro. La unilateral queda solo en el Día 5. | La unilateral en Lower A del plan de 4 días, como estaba. | barato |
| 120 | **El fly low-to-high queda en Upper B de los dos planes, con la misma prescripción (2×12-15) y en el mismo lugar, después de los laterales** | Decisión de Gonza. Se suma: el pullover y los gemelos del plan de 4 días quedan, y Upper B pasa de 29 a 31 series. | Upper B de 4 días sin fly, como estaba. | barato |

## Entrenar otro día (28/12/2026)

| # | Decisión | Por qué | Descartado | Revertir |
|---|---|---|---|---|
| 121 | **"Hoy toca" es el primer día del plan que falta en la vuelta en curso, en vez del siguiente al último hecho; "Entrenar otro día" en Hoy empieza cualquier otro** | Pedido de Gonza: un lunes cansado quiere hacer Upper A y dejar Lower A para el martes. Con la regla anterior, después de Upper A tocaba Lower B, y después de Lower A otra vez Upper A. En orden, las dos reglas dan lo mismo. No se guarda nada nuevo: la vuelta sale de las sesiones. | Elegir el día sin cambiar la rotación. Guardar los días pendientes. | barato |
| 122 | **Un día que quedó atrás se sigue proponiendo hasta hacerlo, aunque se empiece otra vez por Lower A; repetir un día no cuenta para la vuelta siguiente** | Aprobado por Gonza con la tabla de casos. Así no se pierde un día sin querer, y siempre se puede elegir otro. | Que volver a Lower A abra una vuelta nueva y descarte lo pendiente. | barato |

## Pendiente
- **Fase 8, probar en el iPhone** (el secreto `VAPID_PRIVATE_KEY` ya está cargado): activar en
  Ajustes, bloquear el teléfono durante un descanso, +15 s, Saltar, la app a la vista, el
  toque, y modo avión al arrancar el descanso.
- **Import de Hevy (fase 7), en pausa:** falta el `workouts.csv` real de Gonza; no hay
  documentación oficial de las columnas. Ya decidido: los ejercicios de Hevy que no están en
  el catálogo se agregan a `routine.json` como ejercicios sin slot, con id estable. Si el
  título del entreno corresponde a un día de la rutina, la sesión es referencia "no
  equivalente" de ese día y prellena la semana 1. Solo entrenamientos (no las mediciones).
  Con el archivo: tablas de casos (series de aproximación, drop sets, unilaterales, fechas,
  duplicados al importar dos veces, rotación) y después el código.
- **Primer deploy con el Worker:** confirmar que Workers Builds crea el KV `OAUTH_KV`. Si
  falla por permisos, se crea en el dashboard y su id va en `wrangler.jsonc`. Después,
  conectar Claude con `https://gym.<subdominio>.workers.dev/mcp`.
- **Probar la fase 1 en el iPhone** después del primer deploy: barra de estado, splash,
  tab bar sobre la barra de inicio y modo avión.
- **Proyecto real de Supabase** (`wuampfwqeqbqbbxdqzzq`, MCP ya configurado): clave publicable
  en `.env`, las dos migraciones aplicadas y usuario creado. Falta confirmar que los signups
  estén apagados.
