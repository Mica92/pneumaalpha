# Planes y Dodo Payments (solo modo de prueba)

Estado al 2026-12-29. Nada de esto está publicado y no hay cobros reales: el código solo habla con la API de prueba de Dodo.

## Catálogo (mensual, USD)

| Plan | Precio | Abre |
| --- | --- | --- |
| Gratis | 0 | Sin tarjeta ni límite de mensajes; diálogo completo con Platón, Aristóteles y Kant; historial; una comparación; una conexión en el mapa personal; guía de muestra (`/muestra`) |
| Explora | 9 | Catálogo completo; diálogo con corrientes |
| Profundiza | 9 | Comparaciones sin límite eligiendo pensadores; objeciones; mapa personal sin límite |
| Kionas Integral | 14 | Unión exacta de Explora y Profundiza, sin Docente. En `/planes` muestra un ahorro del 22,2 % frente a US$18 (suma de ambos precios) |
| Docente | 18 | Kionas Docente: guías, mapas, analizador, fuentes, investigación, exportación |
| Docente Plus | 25 | Docente + rúbricas, evaluaciones, clases y programas |
| Familia | 24 | Explora + Docente |
| Familia Plus | 38 | Explora + Profundiza + Docente Plus + segundo adulto |

Reglas en `src/lib/billing/plans.ts` (con pruebas en `billing.test.ts`).

## Configuración guardada (Project Settings → Secrets)

- `DODO_PAYMENTS_API_KEY`: clave de API de **modo de prueba**.
- `DODO_PAYMENTS_WEBHOOK_KEY`: secreto de firma del webhook de prueba.
- `DODO_PRODUCT_EXPLORA`, `DODO_PRODUCT_PROFUNDIZA`, `DODO_PRODUCT_INTEGRAL`, `DODO_PRODUCT_DOCENTE`, `DODO_PRODUCT_DOCENTE_PLUS`, `DODO_PRODUCT_FAMILIA`, `DODO_PRODUCT_FAMILIA_PLUS`: un producto de suscripción mensual en USD por plan. Explora y Profundiza deben ser dos productos distintos; si dos planes comparten id, ninguno se vende.

Webhook a registrar en Dodo (modo de prueba), con los eventos `subscription.*`:
`https://project--090064a4-66b6-4733-9de3-e3a3a961c83f-dev.lovable.app/api/public/payments/dodo/webhook`

## Cómo funciona

- Compra: `startCheckout` exige sesión de Google, confirma con Dodo que el producto cobra exactamente el precio del catálogo, mensual y en USD, y crea la sesión de pago.
- Webhook: firma Standard Webhooks sobre el cuerpo sin procesar, tolerancia de 5 minutos, cada entrega se registra una vez (`billing_webhook_events`) y un evento más antiguo nunca pisa a uno más reciente. El plan sale del producto cobrado, nunca de los metadatos.
- Acceso: solo `active` y `past_due` abren funciones. `on_hold`, `paused`, `canceled`, `expired` y `failed` las cierran; historial, mapa y materiales se conservan.
- Portal de cliente: `openBillingPortal` desde `/planes`.
- Acceso institucional (docente aprobado o administrador): sin cambios, equivale a todo.
- Familia Plus: `/familia`. El segundo adulto entra con su propia cuenta; los historiales son privados y solo se comparten copias sin pauta de materiales.

## Invitación a los planes (plan gratuito)

- Solo para quien no tiene ningún plan ni acceso institucional (`isFreeTier`). Con cualquier plan activo no aparece nunca.
- Aparece tras la 2.ª interacción y luego cada 2 (`countInteraction`); el contador se guarda en el navegador y sobrevive a recargas.
- Cuentan: respuesta de un pensador, comparación o síntesis, diálogo/contraste/objeciones con corrientes, idea guardada, conexión pedida en el mapa y apertura de la guía de muestra.
- Siempre se puede cerrar y seguir usando Kionas: es una invitación, no un límite de mensajes.
- Pestañas «Individual» y «Docentes y familias»; Kionas Integral va marcado «Recomendado». Cada botón inicia el pago si la persona ya entró con Google; si no, lleva a `/planes`.
- Reglas en `src/lib/billing/upgrade-prompt.ts`, ventana en `src/components/upgrade-prompt.tsx`.

## Verificado

- Los ocho secretos fueron guardados por el propietario. Los seis productos se consultaron contra la API TEST y sus precios, moneda USD y periodicidad mensual coinciden con el catálogo.

- 18 pruebas de reglas (precios, periodicidad, permisos, firma, compra, suspensión, cancelación).
- Prueba en la base de datos con datos temporales no guardados: aislamiento familiar, historiales privados, nadie puede darse un plan, suspensión cierra el acceso de ambos adultos, evento antiguo ignorado.
- Navegador, visitante sin plan: `/planes`, `/muestra`, Kant abierto, Nietzsche con aviso de Explora, primera comparación gratis y segunda con aviso de Profundiza.

- Kionas Integral (2026-12-29): 5 pruebas nuevas (unión exacta Explora + Profundiza sin Docente, US$14, ahorro 22,2 %, producto propio, compra y cancelación); prueba temporal no guardada en la base de datos: activo abre el mapa personal y no abre Docente, suspendido y cancelado lo cierran; `/planes` comprobado en el navegador. El producto de prueba quedó guardado y Dodo TEST confirma US$14, mensual, USD, distinto de los otros seis. Sin compra real todavía.

## Falta


- Compra, suspensión y cancelación reales contra Dodo en modo de prueba (requiere los secretos y los productos).
- Confirmar en esa prueba que Dodo copia `metadata.user_id` de la sesión de pago a la suscripción.
- Correo de invitación al segundo adulto (hoy acepta entrando en `/familia`).
- `/conocimiento`, Modo Sócrates, Oráculo, análisis y lente siguen abiertos para todos: no estaban en el catálogo.
- Antes de cobros reales: borrar suscripciones de prueba, añadir el entorno real al código y revisar textos legales.
