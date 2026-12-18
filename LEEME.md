# Bella Mujer

## Abrir la tienda
En Windows, hacé doble clic en **Abrir tienda.cmd** y dejá la ventana abierta. Si aparece un aviso de conexión al iniciar, actualizá la página. La dirección local es http://127.0.0.1:4286/ y solo funciona en esa computadora. Si ya hay una instancia abierta, el acceso directo abre esa instancia. El proyecto requiere Node.js 24 o posterior. En una instalación nueva del código fuente, ejecutá npm ci desde esta carpeta antes de iniciar. Las dependencias directas son mercadopago y @netlify/database.

En otro sistema, ejecutá `node server.mjs` dentro de la carpeta y abrí la dirección que muestra la consola. Sin el acceso directo, el puerto predeterminado es 4173.

## Administrar
1. Entrá a Administración al pie de la tienda o agregá /admin a la dirección local.
2. Copiá la clave privada del archivo **datos/acceso.txt**, creado durante el primer inicio. No compartas ese archivo ni la carpeta datos.
3. En Editar, corregí los precios si cambiaron y cargá el stock real. Dejá el campo vacío para recibir consultas, usá cero para marcar agotado o desactivá Publicado para archivar. Podés cambiar fotos y destacar productos. Para manejar tonos con stock independiente, cargá un producto por tono.
4. En Portada y envíos configurá WhatsApp, textos y tarifas. Usá una línea por rango de códigos postales de cuatro cifras. Por ejemplo, `1000-1499=2500` cobra $2.500 para ese rango. Es solo un ejemplo. Las zonas sin tarifa se consultan por WhatsApp. No hay cotización automática de transportistas.
5. En Pedidos aparecen las operaciones iniciadas por Mercado Pago. Los mensajes por WhatsApp se coordinan por separado. Verificá el cobro y la disponibilidad antes de despachar, especialmente si figura un pago tardío.

La base SQLite **datos/tienda.db** conserva el catálogo, las imágenes cargadas, las tarifas y los pedidos. Cerrá el servidor antes de copiar la carpeta datos como respaldo. El ZIP inicial no contiene datos privados ni modificaciones posteriores.

## Antes de vender por internet
Para publicar en Netlify usá el procedimiento de abajo. Si preferís alojar la versión local de Node.js en otro servidor, usá almacenamiento persistente para SQLite y un proxy HTTPS. Configurá las variables fuera de public y del repositorio.

- BASE_URL con el origen HTTPS sin barra final
- ADMIN_PASSWORD con una clave privada larga y única
- MP_ACCESS_TOKEN con el Access Token de Mercado Pago, únicamente en el servidor
- MP_SANDBOX con true para pruebas o false para producción. El valor predeterminado es true.
- MP_SECRET con la clave de firma de Webhooks
- DATA con una ruta persistente privada, opcional
- PORT con el puerto interno elegido

Configurá eventos de pagos en Mercado Pago para **/api/webhook** sobre tu dominio. Probá con credenciales de prueba antes de habilitar cobros reales. La compra requiere stock confirmado y tarifa válida. La reserva dura 30 minutos y se libera al consultar el catálogo o los pedidos tras vencer. El regreso del navegador no acredita pagos. El servidor valida la firma y consulta la operación. Los pagos tardíos y devoluciones requieren revisión manual.

Ejecutá npm test para probar el panel y el flujo simulado con una base temporal sin contactar a Mercado Pago. Antes del lanzamiento revisá los datos comerciales, condiciones de entrega, cambios, privacidad, facturación, copias de seguridad y límites de solicitudes del hosting.

[Documentación de Mercado Pago](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-preferences/additional-settings/optional-notifications)

## Recursos
La cabecera usa la firma en cursiva con corazones de neón. El logo Glamour se ve completo en el banner animado y al pie. El botón de reproducción permite pausar o activar las luces. Se recuerda la elección en el navegador y se respeta la preferencia de movimiento reducido del dispositivo al ingresar por primera vez. Las cuatro fichas usan fotos del catálogo compartido. Las imágenes promocionales y de categorías son ilustrativas. Las tipografías Archivo Black y DM Sans incluyen sus licencias.

## Prueba local de Checkout Pro
Desde la carpeta donde está package.json, con Node.js 24 y npm, ejecutá en PowerShell los siguientes comandos. El comando npm test usa credenciales ficticias. Para abrir la tienda local sin cobros dejá BASE_URL y MP_SECRET vacíos.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd start
```

Abrí http://127.0.0.1:4173/ y detené el proceso con Ctrl+C. El acceso directo de Windows usa el puerto 4286. Las pruebas usan el 4397, datos temporales y respuestas simuladas del proveedor. No cobran dinero.

El formulario envía los datos de entrega a POST /api/delivery. La respuesta contiene un token de un solo uso válido por cinco minutos. POST /api/create-preference recibe el token en X-Delivery-Token y un cuerpo JSON como [{"id":"BM-MAQ-001","quantity":2}]. La tienda toma los precios, títulos, disponibilidad y tarifas de SQLite. La respuesta contiene init_point, que en pruebas apunta al checkout de sandbox.

Para una prueba externa usá un dominio HTTPS de prueba o un túnel HTTPS al puerto local. Configurá BASE_URL sin barra final, MP_SANDBOX=true, MP_ACCESS_TOKEN y MP_SECRET en .env, reiniciá y abrí la dirección HTTPS. Configurá notificaciones de pagos para /api/webhook y cargá stock y tarifas desde /admin en la base de prueba. Los retornos success, pending y failure se distinguen por el parámetro resultado. Solo el pago consultado por el backend permite confirmar el pedido.

## Publicación en Netlify

1. Conectá el proyecto desde un repositorio privado. Usá como raíz la carpeta con netlify.toml. Publicá solo public. No arrastres el ZIP a Netlify Drop. Se requiere un build con Functions y Netlify Database.
2. Configurá en Netlify las variables para Functions antes del deploy. Usá ADMIN_PASSWORD con al menos 14 caracteres aleatorios, MP_ACCESS_TOKEN, MP_SECRET (firma del webhook) y MP_SANDBOX=true para pruebas. BASE_URL debe apuntar al dominio HTTPS canónico sin barra final. Si se omite, se usa URL de Netlify. Limitá los secretos reales al contexto de producción.
3. La migración en netlify/database/migrations crea las tablas de PostgreSQL. No copies datos/ al sitio. La base remota se inicia con los cuatro productos originales. Cargá el stock, los cambios de catálogo y las tarifas de envío en /admin del sitio. La base local es independiente.
4. En Mercado Pago configurá el evento payment para https://TU-DOMINIO/api/webhook. Probá con cuentas de prueba y confirmá el pedido en /admin antes de pasar a producción. Para cobrar, configurá las credenciales de producción, la firma correspondiente y MP_SANDBOX=false. Volvé a desplegar tras cambiar variables.
5. Para probar desde PowerShell en esta PC, entrá a BellaMujer y ejecutá & ".\Probar tienda.cmd". El parámetro --solo-pruebas omite el inicio del servidor. El script instala las dependencias bloqueadas, ejecuta los dos escenarios simulados y abre el servidor en http://127.0.0.1:4173/. Usá Ctrl+C para detenerlo.
