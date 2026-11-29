# May Beauty — página web

Tienda luxury con catálogo, bolsa de compras, pedidos por WhatsApp (+57 311 609 5537) y panel de administrador.
Redes: Instagram @maybeautyy__ · TikTok @maybeautyy__

## Archivos
- `index.html` inicio · `tienda.html` catálogo · `producto.html` ficha de cada producto
- `admin.html` panel de administrador (no aparece en Google)
- `estilos.css`, `tienda.js` diseño, animaciones y lógica (bolsa y pedido por WhatsApp)
- `functions/api/[[ruta]].js` el "servidor" que guarda productos, fotos, pedidos y ajustes en Cloudflare
- `assets/` logo e íconos

## Publicar en Cloudflare Pages (gratis), igual que las otras tiendas
1. Sube **todo el contenido** de esta carpeta a un repositorio nuevo de GitHub (ej. `maybeauty`).
   Revisa que el archivo quede en `functions/api/[[ruta]].js` (si GitHub lo deja suelto, edita el nombre y escribe la ruta completa).
2. Cloudflare → **Workers y Pages → Crear → Pages → Conectar a Git** → elige el repositorio.
   - Build command: *(vacío)* · Output directory: `/`
   - Nombre del proyecto: `maybeauty` (queda en maybeauty.pages.dev)
3. **Workers y Pages → KV → Crear namespace** con el nombre `maybeauty-tienda`.
4. Proyecto → **Configuración → Enlaces (Bindings) → Agregar → KV namespace**: nombre `TIENDA`, namespace `maybeauty-tienda`.
5. **Configuración → Variables y secretos → Agregar**: `ADMIN_PASSWORD` (tipo Secreto) con la contraseña del panel.
6. **Implementaciones → Reintentar implementación**.
7. Entra a `maybeauty.pages.dev/admin`.

Si el proyecto queda con otro nombre o con dominio propio, cambia `maybeauty.pages.dev` en `robots.txt`, `sitemap.xml` y en las etiquetas `canonical` de los 3 HTML.

## Usar el panel
**Productos:** nombre, marca, categoría, precio, precio antes (para ofertas), unidades, fotos (se reducen solas), tonos o presentaciones, descripción, Visible, Favorito (sale en el inicio) y Agotado.
- Con **0 unidades** el producto sale **Agotado** solo. También se puede marcar agotado a mano tocando la etiqueta "Disponible".
- Las unidades se suben o bajan con − / + desde la lista.

**Pedidos:** cada pedido que llega por WhatsApp también queda guardado aquí (número MB-XXXXX).
Al pasarlo a Confirmado, Enviado o Entregado se descuentan las unidades del inventario; si se cancela, vuelven.

**Ajustes:** mensaje de la franja superior, texto y foto de la portada (vertical 1080 × 1350), categorías, mostrar u ocultar cuántas unidades quedan, WhatsApp, costo del domicilio, formas de pago, dirección para recoger, horario y redes sociales.
