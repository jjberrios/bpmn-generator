# Reglas de modelado

Convenciones inspiradas en la referencia Bizagi `claro-post-consultareclamos.bpm` (observadas con `inspect-reference`; la referencia solo sirve para convenciones, no para atribuir comportamiento a otros proyectos):

- Un **pool** con el nombre del servicio y **lanes por responsabilidad** (capas/clases con evidencia). Sin lanes si solo hay una responsabilidad.
- Tareas con nombre de acción; compuertas con la **condición** como nombre (`¿condición?`); flujos de decisión etiquetados **SI/NO**; el flujo NO suele ser el `default`.
- **Un evento final por resultado observable** (p. ej. "Respuesta 200 OK", "Respuesta 404 NOT_FOUND"), no un único final genérico.
- Almacenes de datos como `DataStoreReference` asociados a la actividad que los usa.
- Servicios externos como pools colapsados con message flows (solicitud y respuesta).

## Elección de elementos

| Código observado | BPMN |
|---|---|
| `if/else`, `switch`, `orElseThrow` | Compuerta exclusiva (XOR), una salida `default` |
| try/catch cuyo catch converge con el flujo | Excepción "capturada" registrada en `exceptions[]`, sin rama |
| try/catch cuyo catch diverge o lanza | XOR "¿Falla la llamada…?" con rama de excepción |
| `throw` + `@ExceptionHandler` | Tarea "Manejar <Excepción>" + evento final del código HTTP |
| Repositorio / JDBC | serviceTask + DataStoreReference (read/write) |
| RestTemplate / WebClient / Feign | serviceTask + message flows a pool externo |
| Llamada no resoluble | Tarea marcada `DESCONOCIDA` + incertidumbre |
| Paralelo (`CompletableFuture`, etc.) | Compuerta paralela, solo con evidencia de concurrencia |
| Inclusiva | Solo si varias ramas pueden activarse simultáneamente |

## Reglas

1. Representar solo comportamiento sustentado por el backend (`BACKEND_OBSERVABLE`); no asumir usuarios, aprobaciones ni operaciones manuales.
2. No convertir cada método en tarea: agrupar operaciones técnicas en actividades con sentido; lo agrupado es `INFERIDA`.
3. Pools/lanes solo con justificación y evidencia.
4. Todo elemento relevante con evidencia; sin evidencia suficiente → `DESCONOCIDA`.
5. IDs estables; nodos con el ID de la definición.
6. **Diagrama por funcionalidad e insumos, compacto**: `functional-service-view` agrupa en una actividad INFERIDA toda región de decisiones/pasos técnicos (SESE) sin accesos a datos, llamadas externas, desconocidos ni finales; las decisiones sin efecto diferenciado no se dibujan. Objetivo ~25 actividades / ~12 decisiones. Los nombres funcionales se derivan de los métodos o de `functional-names.json` (escrito por el orquestador; UTF-8 sin BOM).
7. Layout horizontal, etiquetas legibles, sin solapes.

## Vista general por actividades (diagrama entregable)

El diagrama que se entrega explica el proceso de forma general, por ejemplo, cómo consultar, modificar o cancelar un pedido. No es un mapa de métodos ni de ramas técnicas.

1. **Tamaño:** de 7 a 15 actividades y ≤ ~12 decisiones; nunca más de ~25 actividades.
2. **Una actividad por paso de negocio:** validar la solicitud, consultar datos, invocar un sistema externo, registrar en BD, responder. Nunca la misma actividad repetida seguida (p. ej. doce «Validar campo obligatorio»): las validaciones del mismo tipo se agrupan en una actividad y **una** decisión («¿Datos obligatorios completos?»).
3. **Decisiones como preguntas de negocio:** «¿Producto disponible?», «¿Token de acceso obtenido?». Prohibido en nombres y etiquetas: expresiones de código (`== null`, `!=`, `&&`, `instanceof`, `getX()`), «¿Cumple la condición de…?», «Retorno anticipado», «Evaluar…». Las condiciones de los flujos (`condition`) también se redactan en lenguaje de negocio.
4. **Variantes:** cuando varios tipos de operación siguen la misma secuencia (por ejemplo, solicitudes web y móviles), se dibuja una sola rama con la lista de variantes en la etiqueta; solo se separan las que cambian el orden o los pasos.
5. **Resultados:** un final por resultado funcional distinto (éxito, rechazo de negocio, error técnico), aunque todos devuelvan HTTP 200. Las rutas de error convergen en una compuerta de unión y una actividad «Responder con código de error» / «Asignar código de error a la respuesta».
6. **Participantes:** un pool del servicio, lanes por responsabilidad (controlador, servicio, clientes, repositorio), un pool externo por **cada** sistema invocado (token, API, SOAP…) y un almacén por base de datos accedida.
7. **Numeración:** las actividades se numeran en el orden de la ruta principal («1. Validar…», «2. Obtener…»).
8. **Mecanismo:** si la vista automática (`functional-service-view`) no cumple estas reglas, el `process-analyst` prepara `workspace/<id>/processes/<pid>/functional-view.json` = `{ "process_id", "justification", "definition": <process-definition FUNCIONAL>, "covers": { "<id de la vista>": ["<ids del detalle>"] } }`. `generate` la usa en lugar de la vista automática, sin tocar `process-definition.json` (detalle), y comprueba que cubra todos los finales, accesos a datos y decisiones del detalle. Toda actividad conserva evidencias reales (archivo y líneas existentes); lo agrupado es `INFERIDA`.
9. **Alerta automática:** `validate-bpmn` emite las advertencias `ACTIVIDADES_REPETIDAS_CONSECUTIVAS`, `DIAGRAMA_EXTENSO` y `NOMBRE_CON_CODIGO` (control `legibilidad_funcional`). Ninguna debe quedar en una entrega FINAL.

### Ejemplos de nombres

| Evitar | Usar |
|---|---|
| `¿req == null?` | ¿Solicitud vacía? |
| `¿valor instanceof String && …isEmpty()?` (×12) | ¿Datos obligatorios completos? |
| `¿Cumple la condición de ejecutar flujo?` | ¿Qué tipo de operación es? |
| `¿result.getResultCode() == 0?` | ¿Registro aceptado por la base de datos? |
| Invocar llamada / Execute procedure | Registrar el detalle del pedido |

## Advertencias conocidas

- `UNION_IMPLICITA` / bpmnlint `fake-join`: varios flujos convergen en una tarea o evento sin compuerta de unión (p. ej. varias ramas hacia un mismo evento final o manejador). Es BPMN válido; se reporta como advertencia aceptada.
- Un elemento `DESCONOCIDA` genera la advertencia `COMPORTAMIENTO_DESCONOCIDO`.
