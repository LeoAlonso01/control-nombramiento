# Contexto para agentes — Control de Nombramientos

Última revisión del código local: 10 de noviembre de 2026.

Este archivo sirve como punto de entrada para un agente que recibe una tarea en el frontend. Describe lo observado en el repositorio; no acredita el funcionamiento de la instancia remota ni concede permisos para modificarla. Leer primero `AGENTS.md` y las instrucciones del usuario. Actualizar este contexto cuando cambien los contratos o la arquitectura.

## Propósito y alcance

Aplicación institucional para capturar, revisar y consultar nombramientos y declaraciones, con extracción asistida de documentos y reportes por fecha de recepción.

La arquitectura acordada utiliza Next.js en el frontend, PocketBase como backend principal, Tailscale para acceso privado y GitHub como repositorio central. FastAPI y PostgreSQL son una implementación anterior conservada como referencia; no reactivarla ni eliminarla sin autorización. Este directorio corresponde al frontend, incluidos sus Route Handlers de servidor.

## Tecnologías y ejecución local

Versiones declaradas en `package.json` al revisar este documento:

| Tecnología | Versión declarada / uso |
| --- | --- |
| Next.js | `16.4.5`, App Router |
| React / React DOM | `19.3.0` |
| TypeScript | `^5`, modo estricto, alias `@/*` a la raíz |
| Tailwind CSS | `^4`, integración con Turbopack |
| PocketBase SDK | `0.21.5`; no confundir con la versión del servidor |
| Gemini | `@google/genai`, extracción desde rutas de servidor |
| Exportación | `exceljs` para XLSX, `jspdf` para PDF |
| UI | Componentes shadcn/ui y Base UI; Lucide React según las instrucciones del proyecto |

Gestor existente: **npm**, con `package-lock.json`. Revisar ambos archivos antes de instalar o cambiar dependencias. El entorno inspeccionado tiene Node `v22.17.0` y npm `11.7.0`; esto es una observación, no una versión mínima formalmente establecida.

```powershell
npm run dev       # Desarrollo
npm run lint      # ESLint
npx tsc --noEmit  # Comprobación de tipos; no hay script typecheck
npm run build    # Compilación de producción
npm run start    # Servir una compilación existente
```

No hay script `test` en `package.json`. Los comandos de pruebas se detallan más abajo. No ejecutar instalaciones innecesarias si las dependencias ya están disponibles.

`next.config.ts` activa `cacheComponents`, `partialPrefetching` y `experimental.agentFeedback`, y configura el cargador CSS de Tailwind para Turbopack. Revisar la documentación instalada en `node_modules/next/dist/docs/` antes de cambiar comportamientos de Next.js relacionados con caché, renderizado o rutas.

## Mapa del código

| Ubicación | Responsabilidad |
| --- | --- |
| `app/layout.tsx`, `app/globals.css` | Layout global y estilos |
| `app/login/` | Página, formulario y contrato de acceso |
| `app/(sistema)/layout.tsx` | Envuelve las páginas privadas en `ProtectedWorkspace` |
| `app/protected-workspace.tsx` | Verificación de sesión en servidor; redirección a login y estado de indisponibilidad |
| `app/app-shell.tsx` | Navegación y estructura visual del sistema |
| `app/(sistema)/page.tsx`, `app/dashboard-client.tsx` | Inicio; actualmente contenido de bienvenida, sin indicadores reales |
| `app/(sistema)/captura-nombramiento/`, `app/captura-nombramiento.tsx` | Captura y revisión de nombramientos |
| `app/(sistema)/captura-declaracion/`, `app/captura-declaracion.tsx` | Captura y revisión de declaraciones |
| `app/(sistema)/nombramientos/` | Listado, detalle `[id]` y edición `[id]/editar` |
| `app/(sistema)/declaraciones/` | Listado, detalle `[id]` y edición `[id]/editar` |
| `app/(sistema)/reportes/` | Página y cliente de reportes |
| `app/api/` | API del frontend: autenticación, expedientes, extracción, reportes y diagnóstico |
| `lib/auth/` | Sesión, permisos, autorización por operación y respuestas HTTP |
| `lib/pocketbase/server.ts` | Cliente PocketBase aislado por petición y cookie de sesión |
| `lib/records/` | Contratos, consultas, proyecciones de respuesta y transiciones |
| `lib/files/document-validation.ts` | Validación de tamaño, MIME, extensión y firma binaria |
| `lib/reports/` | Consulta, cálculo de métricas y exportación |
| `components/ui/`, `components/data-state.tsx` | Componentes reutilizables y estados de datos |
| `tests/security/`, `tests/reports-api.test.mjs` | Pruebas locales y prueba de API con PocketBase simulado |

El grupo `(sistema)` organiza archivos, pero no aparece en las URL: por ejemplo, `app/(sistema)/reportes/page.tsx` corresponde a `/reportes`.

## Flujo de datos y autenticación

Flujo habitual: componente de interfaz → `/api/...` de Next.js → sesión verificada y permisos → PocketBase con la identidad del usuario → respuesta limitada por contrato.

- El login autentica identidad (CURP según el contrato actual) y contraseña contra `users`.
- La sesión usa la cookie `pb_auth`, HTTP-only, `SameSite=Lax`, con `Secure` en producción.
- `getVerifiedSessionContext` en `lib/auth/server.ts` renueva y verifica la sesión contra PocketBase mediante `authRefresh`; la validez local del token no basta.
- El rol se resuelve desde el campo `rol` del registro verificado. Los roles reconocidos son `admin`, `capturista` y `auditor`. Un rol desconocido no recibe permisos.
- La política central está en `lib/auth/authorization.ts`; `lib/auth/record-authorization.ts` añade controles según operación y estado actual del expediente.
- `lib/records/projections.ts` construye respuestas mediante listas de campos permitidos. No serializar registros completos ni deducir que todos los roles reciben los mismos datos.
- Los controles de Next.js no sustituyen las reglas de acceso de PocketBase. Revisar ambos niveles al evaluar seguridad.

Política declarada: administrador con lectura, creación, corrección, confirmación, rechazo, lectura de documento, borrado lógico y restauración; capturista con lectura, creación, corrección y lectura de documento; auditor con lectura. La existencia de un permiso en la matriz **no demuestra que haya un endpoint o flujo completo que lo implemente**. El borrado físico se deniega y no hay endpoints de administración de usuarios en esta fase.

Existe además `lib/pocketbase.ts` con otras factorías. No asumir que es el patrón vigente: las rutas inspeccionadas utilizan `lib/pocketbase/server.ts`. Revisar referencias antes de reutilizar o retirar código.

### Variables identificadas en el código

Solo nombres, nunca valores:

- `POCKETBASE_URL`: destino del cliente de servidor utilizado por las rutas actuales.
- `APP_ADMIN_USER_ID`: comprobación adicional de identidad administrativa; no reemplaza el rol verificado.
- `GEMINI_API_KEY`, `GEMINI_MODEL`: integración de extracción en servidor.
- `NODE_ENV`: comportamiento de entorno, incluida la cookie segura.

`lib/pocketbase/persistence-target.ts` contiene un selector separado con `POCKETBASE_PERSISTENCE_ENV`, `POCKETBASE_DEVELOPMENT_URL` y `POCKETBASE_PRODUCTION_URL`. Su documento de preparación indica que no está conectado al cliente vigente. No asumir que configura las escrituras actuales sin revisar sus referencias.

No abrir, copiar ni incluir valores de `.env`, cookies, tokens o credenciales en documentación, capturas o logs. No convertir estos secretos en variables `NEXT_PUBLIC_*`.

## API existente

Rutas comprobadas en los archivos locales; no son endpoints nuevos propuestos:

| Ruta | Métodos exportados / propósito |
| --- | --- |
| `/api/auth/login` | `POST`, inicio de sesión |
| `/api/auth/session` | `GET`, consulta de sesión |
| `/api/auth/logout` | `POST`, cierre de sesión |
| `/api/nombramientos` | `GET` listado y `POST` creación |
| `/api/nombramientos/exportar` | `GET`, descarga XLSX de los nombramientos activos autorizados |
| `/api/nombramientos/[id]` | `GET`, `PATCH`, `DELETE` lógico |
| `/api/declaraciones` | `GET` listado y `POST` creación |
| `/api/declaraciones/exportar` | `GET`, descarga XLSX de las declaraciones activas autorizadas |
| `/api/declaraciones/[id]` | `GET`, `PATCH`, `DELETE` lógico |
| `/api/nombramientos/[id]/documento` y `/api/declaraciones/[id]/documento` | `GET`, original del expediente activo para perfiles con `read_document` |
| `/api/nombramientos/extraer` | `POST`, extracción con Gemini |
| `/api/declaraciones/extraer` | `POST`, extracción con Gemini |
| `/api/reportes` | `GET`, consulta por `desde` y `hasta` |
| `/api/diagnostico/pocketbase` | `GET`, diagnóstico sujeto a autorización administrativa |

Revisar el handler y sus validadores antes de construir una llamada: no inferir el body, los filtros o las transiciones solo a partir de esta tabla. La creación recibe formularios multipart, valida documentos y establece `estado_proceso` inicial en `pendiente`.

En nombramientos y declaraciones, `PATCH` permite al administrador enviar `estado_proceso: "confirmado"` desde `pendiente` o `revision_manual`. El servidor comprueba el estado persistido antes de guardar. Para correcciones sin cambio de estado, omitir `estado_proceso`.

Los listados solo indican si hay un original accesible para el perfil con `tiene_documento`. Las rutas de documentos verifican de nuevo la sesión y el acceso al expediente. Transmiten el original con `Cache-Control: private, no-store` y mantienen la URL y el token de archivo en el servidor. La protección directa de los originales en PocketBase depende de las reglas y del campo `protected` de la instancia.

Los Excel de los listados usan el mismo permiso de lectura, orden por recepción y filtro de borrado lógico. Incluyen todas las páginas autorizadas, hasta 10 000 registros por descarga. Nombramientos exporta número, funcionario, cargo y fecha de recepción. Declaraciones exporta declarante, tipo y fecha de recepción.

## Contratos de negocio que requieren cuidado

- Colecciones usadas por la aplicación: `users`, `nombramientos` y `declaraciones`. Los export de esquema son referencias; no demuestran las reglas ni los campos de la instancia activa.
- Listados de expedientes excluyen borrado lógico mediante `delete_at`. No renombrar este campo a una variante más convencional.
- `estado_ocr` y `estado_proceso` representan conceptos distintos. `lib/records/workflow.ts` declara seis estados y transiciones, mientras que el export de esquema documentado contiene un conjunto más reducido para `estado_proceso`. No ampliar selects ni asumir que todo el flujo está persistido.
- El contrato de extracción de nombramientos está en `lib/records/contracts.ts`. La fecha de emisión, la fecha de inicio y la fecha de recepción son diferentes. La captura mapea inicio a `fecha_nombramiento`; recepción se introduce por separado.
- No corregir automáticamente fechas históricas: algunas podrían contener el antiguo mapeo de emisión a recepción, según la documentación de reportes.
- Los tipos de declaración reconocidos están en `DECLARATION_TYPES` y sus etiquetas en `DECLARATION_TYPE_LABELS`.
- Extracción: límite general de 10 MiB; PDF/JPEG/PNG y, para nombramientos, WebP. La creación aplica además un límite de documento de 5 MiB. Revisar ambos pasos al cambiar la carga de archivos.
- La extracción transmite el documento a Gemini después de verificar sesión y permiso. No ejecutar pruebas contra el proveedor con documentos reales.

## Reportes

El módulo está implementado en `app/(sistema)/reportes/`, `app/api/reportes/route.ts` y `lib/reports/`.

- Requiere lectura de ambas colecciones y calcula métricas por `fecha_recepcion` con extremos inclusivos.
- Intervalo máximo: 366 días. Agrupa actividad por día hasta 63 días y por mes para intervalos mayores.
- Compara con el periodo anterior de igual duración; los estados son los actuales, no una reconstrucción histórica.
- Consulta paginada con límite conjunto de 10 000 registros; los fallos o el exceso de límite no deben producir resultados parciales.
- Devuelve datos técnicos limitados; no incluye nombres, CURP, documentos ni OCR. Las respuestas usan `no-store`.
- La página inicializa el mes en curso usando `America/Mexico_City`.
- XLSX y PDF se generan localmente a partir de la respuesta ya autorizada; no necesitan una segunda consulta ni un servicio externo de exportación.

Consultar `docs/reportes-implementacion.md` para metodología, limitaciones y pendientes de validación operativa.

## Documentación y diferencias conocidas

Orden recomendado de lectura: `AGENTS.md` → este archivo → código de la tarea → documentos específicos.

- `README.md` conserva el texto genérico de create-next-app y no refleja toda la estructura actual.
- `docs/reportes-implementacion.md` documenta la entrega del 9 de noviembre de 2026; `docs/reportes-plan.md` contiene el plan previo.
- `docs/pocketbase-development-readiness.md` y `docs/pocketbase-current-instance-inspection.md` documentan etapas anteriores. Las afirmaciones antiguas de persistencia no implementada no describen por sí solas los handlers de creación/edición que hoy existen.
- `docs/pocketbase/verificacion-esquema-activo-2026-10-27.md` registra que no se pudo comparar el esquema activo por falta de acceso autorizado a metadatos. No presentar el export local como validación remota.
- `pb_schema.json` y `docs/pocketbase/pb_schema_current.json` son referencias que deben contrastarse antes de decisiones de esquema.
- `docs/pocketbase/propuesta-permisos-proyeccion-4b.md` es una propuesta; comprobar implementación y autorización antes de aplicarla.
- `components.json` declara Phosphor y hay dependencias de Phosphor, aunque las instrucciones del proyecto exigen Lucide. Para trabajo nuevo seguir `AGENTS.md`; no cambiar configuración o sustituir iconos globalmente sin necesidad.
- En la proyección actual de nombramientos, `admin` recibe la misma selección reducida que `auditor`, pese a existir un tipo administrativo más amplio. No ampliar la exposición de OCR automáticamente para satisfacer una expectativa de prueba.

## Pruebas y estado de verificación

Comandos existentes, para ejecutar según el alcance de cada cambio:

```powershell
node --experimental-strip-types --test tests/security/*.test.mjs
# La siguiente prueba necesita antes una compilación de producción actualizada:
node --test tests/reports-api.test.mjs
```

La prueba de API levanta Next.js y un PocketBase simulado en loopback, con configuración del proceso hijo; no usa la instancia remota. Las pruebas de reportes también generan y reabren un XLSX y comprueban la estructura del PDF. Esto no sustituye una revisión visual de exportaciones o interfaz.

Antecedentes **reportados en `docs/reportes-implementacion.md`, no ejecutados al crear este contexto**:

- TypeScript y build finalizaron correctamente; el build conservó una advertencia por múltiples lockfiles/raíz inferida.
- Lint general tenía dos errores previos de estado en efectos en los detalles y una advertencia de importación no usada en edición de declaraciones.
- Suite de seguridad: 67 pruebas aprobadas y dos fallidas, en `nombramientos-repository.test.mjs` y `record-authorization-projection.test.mjs`.
- Prueba de API de reportes correcta. Quedaban revisión visual PDF/XLSX y validación de interfaz con sesión autorizada.
- La auditoría documentó dependencias con avisos de seguridad; no ejecutar `audit fix --force` sin investigar el impacto.

Repetir las verificaciones pertinentes para la tarea recibida. No trasladar estos resultados históricos como si fueran resultados actuales.

## Límites y forma de trabajar

1. Inspeccionar archivos y cambios locales antes de editar; mantener pasos pequeños y preservar trabajo ajeno.
2. Reutilizar componentes y mantener diseño institucional blanco/grises con acentos rojos, accesibilidad y adaptación móvil.
3. Usar datos ficticios. No consultar expedientes reales ni contactar PocketBase o Gemini solo para explorar el proyecto.
4. La integración ya presente no autoriza nuevas conexiones, cambios de permisos o modificaciones remotas. Solicitar autorización cuando la tarea la requiera.
5. No modificar backend, bases, respaldos, `.env`, Tailscale, firewall, Docker o servicios Debian. No realizar migraciones u operaciones destructivas sin autorización explícita y explicación de riesgos.
6. No hacer commits, pushes ni despliegues sin solicitud o autorización explícita.
7. Al entregar: indicar qué cambió, archivos afectados, verificaciones ejecutadas con resultados reales y pendientes.

## Mensaje de arranque sugerido para otro agente

> Trabaja en el frontend de Control de Nombramientos. Lee `AGENTS.md` y `CONTEXTO_PROYECTO.md`, revisa el estado de Git y los archivos relacionados con mi tarea. Usa el código actual para verificar los contratos y distingue documentos históricos de comportamiento implementado. Mantén los límites de seguridad y autorización. Después realiza la tarea solicitada y reporta cambios, verificaciones y pendientes.
