// May Beauty — "servidor" en Cloudflare Pages Functions
// Requiere: KV namespace enlazado como TIENDA y el secreto ADMIN_PASSWORD.

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
const err = (msg, status = 400) => json({ error: msg }, status);

const AJUSTES_BASE = {
  anuncio: "Envíos a toda Colombia · Pide fácil por WhatsApp",
  whatsapp: "573116095537",
  instagram: "https://www.instagram.com/maybeautyy__/",
  tiktok: "https://www.tiktok.com/@maybeautyy__",
  facebook: "",
  direccion: "",
  horario: "",
  costoDomicilio: 0,
  zonaDomicilio: "",
  categorias: ["Maquillaje", "Skincare", "Cuidado capilar", "Uñas", "Accesorios"],
  mostrarUnidades: true,
  pagos: "Nequi, transferencia o efectivo contra entrega",
  portadaTitulo: "Tu belleza, en su versión más luminosa",
  portadaTexto: "Maquillaje, skincare y accesorios originales, elegidos con amor para ti.",
  imagenPortada: "",
};

async function leer(env, clave, base) {
  const v = await env.TIENDA.get(clave, "json");
  return v ?? base;
}
const guardar = (env, clave, v) => env.TIENDA.put(clave, JSON.stringify(v));

// ---------- Autenticación (token firmado con HMAC) ----------
const enc = new TextEncoder();
async function firma(texto, secreto) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, enc.encode(texto));
  return [...new Uint8Array(s)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function igualSeguro(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function esAdmin(request, env) {
  const h = request.headers.get("Authorization") || "";
  const tok = h.replace(/^Bearer\s+/i, "");
  const [exp, f] = tok.split(".");
  if (!exp || !f || !env.ADMIN_PASSWORD) return false;
  if (Date.now() > Number(exp)) return false;
  return igualSeguro(f, await firma("mb:" + exp, env.ADMIN_PASSWORD));
}

// ---------- Utilidades de productos ----------
const num = (v, def = 0) => {
  const n = Number(String(v ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : def;
};
const txt = (v, max = 300) => String(v ?? "").trim().slice(0, max);
const idNuevo = (pref = "") => pref + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const slug = (s) =>
  txt(s, 80).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const estaAgotado = (p) => !!p.agotado || num(p.unidades) <= 0;

function limpiarProducto(d, previo = {}) {
  const variantes = (Array.isArray(d.variantes) ? d.variantes : String(d.variantes || "").split(/[\n,]/))
    .map((x) => txt(x, 40)).filter(Boolean).slice(0, 30);
  return {
    id: previo.id || slug(d.nombre) + "-" + Math.random().toString(36).slice(2, 6),
    nombre: txt(d.nombre, 120),
    marca: txt(d.marca, 60),
    categoria: txt(d.categoria, 60),
    precio: Math.max(0, Math.round(num(d.precio))),
    precioAntes: Math.max(0, Math.round(num(d.precioAntes))),
    unidades: Math.max(0, Math.round(num(d.unidades))),
    agotado: !!d.agotado,
    descripcion: txt(d.descripcion, 3000),
    variantes,
    fotos: (Array.isArray(d.fotos) ? d.fotos : []).map((x) => txt(x, 300)).filter((u) => u.startsWith("/api/img/") || u.startsWith("https://")).slice(0, 8),
    visible: d.visible !== false,
    destacado: !!d.destacado,
    orden: Math.round(num(d.orden, 100)),
    creado: previo.creado || Date.now(),
    actualizado: Date.now(),
  };
}
const ordenar = (lista) => lista.sort((a, b) => a.orden - b.orden || b.creado - a.creado);
const publico = (p) => ({ ...p, agotado: estaAgotado(p) });

// ---------- Rutas ----------
export async function onRequest(context) {
  const { request, env, params } = context;
  if (!env.TIENDA) return err("Falta enlazar el KV 'TIENDA' en Cloudflare.", 500);
  const partes = Array.isArray(params.ruta) ? params.ruta : [params.ruta].filter(Boolean);
  const [recurso, id] = partes;
  const m = request.method;

  try {
    // Imágenes públicas
    if (recurso === "img" && id && m === "GET") {
      const { value, metadata } = await env.TIENDA.getWithMetadata("img:" + id, "arrayBuffer");
      if (!value) return new Response("No encontrada", { status: 404 });
      return new Response(value, {
        headers: { "Content-Type": metadata?.tipo || "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
      });
    }

    // Datos públicos de la tienda
    if (recurso === "datos" && m === "GET") {
      const [productos, ajustes] = await Promise.all([leer(env, "productos", []), leer(env, "ajustes", {})]);
      return json(
        { productos: ordenar(productos.filter((p) => p.visible)).map(publico), ajustes: { ...AJUSTES_BASE, ...ajustes } },
        200,
        { "Cache-Control": "public, max-age=20" }
      );
    }

    // Login
    if (recurso === "login" && m === "POST") {
      if (!env.ADMIN_PASSWORD) return err("Falta configurar ADMIN_PASSWORD en Cloudflare.", 500);
      const { password } = await request.json().catch(() => ({}));
      await new Promise((r) => setTimeout(r, 400));
      if (!password || !igualSeguro(String(password), env.ADMIN_PASSWORD)) return err("Contraseña incorrecta", 401);
      const exp = String(Date.now() + 1000 * 60 * 60 * 24 * 7);
      return json({ token: exp + "." + (await firma("mb:" + exp, env.ADMIN_PASSWORD)) });
    }

    // Crear pedido (público): el total se calcula aquí con los precios reales
    if (recurso === "pedidos" && m === "POST") {
      const d = await request.json().catch(() => null);
      if (!d || !Array.isArray(d.items) || !d.items.length) return err("Pedido vacío");
      const [productos, ajustes0] = await Promise.all([leer(env, "productos", []), leer(env, "ajustes", {})]);
      const ajustes = { ...AJUSTES_BASE, ...ajustes0 };
      const items = [];
      for (const it of d.items.slice(0, 50)) {
        const p = productos.find((x) => x.id === it.id && x.visible);
        if (!p || estaAgotado(p) || !(p.precio > 0)) continue;
        const cant = Math.min(Math.max(1, Math.round(num(it.cantidad, 1))), p.unidades);
        items.push({ id: p.id, nombre: p.nombre, marca: p.marca, variante: txt(it.variante, 40), precio: p.precio, cantidad: cant });
      }
      if (!items.length) return err("Los productos del pedido ya no están disponibles");
      const entrega = d.entrega === "recoger" ? "recoger" : "domicilio";
      const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
      const envio = entrega === "domicilio" ? num(ajustes.costoDomicilio) : 0;
      const pedido = {
        id: "MB-" + Math.random().toString(36).slice(2, 7).toUpperCase(),
        fecha: Date.now(),
        cliente: {
          nombre: txt(d.cliente?.nombre, 80), celular: txt(d.cliente?.celular, 20),
          direccion: txt(d.cliente?.direccion, 160), ciudad: txt(d.cliente?.ciudad, 60), notas: txt(d.cliente?.notas, 400),
        },
        entrega, pago: txt(d.pago, 40), items, subtotal, envio, total: subtotal + envio,
        estado: "Nuevo", descontado: false,
      };
      if (!pedido.cliente.nombre || !pedido.cliente.celular) return err("Falta nombre o celular");
      const pedidos = await leer(env, "pedidos", []);
      pedidos.unshift(pedido);
      await guardar(env, "pedidos", pedidos.slice(0, 600));
      return json(pedido);
    }

    // ---- De aquí en adelante, solo administrador ----
    if (!(await esAdmin(request, env))) return err("No autorizado", 401);

    if (recurso === "yo") return json({ ok: true });

    if (recurso === "productos") {
      let productos = await leer(env, "productos", []);
      if (m === "GET") return json(ordenar(productos).map((p) => ({ ...p, sinStock: estaAgotado(p) })));
      if (m === "POST") {
        const d = await request.json();
        if (!txt(d.nombre)) return err("El producto necesita nombre");
        const i = productos.findIndex((p) => p.id === d.id);
        const nuevo = limpiarProducto(d, i >= 0 ? productos[i] : {});
        if (i >= 0) productos[i] = nuevo; else productos.push(nuevo);
        await guardar(env, "productos", productos);
        return json(nuevo);
      }
      if (m === "DELETE" && id) {
        const p = productos.find((x) => x.id === id);
        productos = productos.filter((x) => x.id !== id);
        await guardar(env, "productos", productos);
        for (const f of p?.fotos || []) if (f.startsWith("/api/img/")) await env.TIENDA.delete("img:" + f.split("/").pop());
        return json({ ok: true });
      }
    }

    if (recurso === "ajustes" && m === "PUT") {
      const d = await request.json();
      const actual = await leer(env, "ajustes", {});
      const nuevo = { ...AJUSTES_BASE, ...actual };
      for (const k of ["anuncio", "instagram", "tiktok", "facebook", "direccion", "horario", "zonaDomicilio", "pagos", "portadaTitulo", "portadaTexto", "imagenPortada"])
        if (k in d) nuevo[k] = txt(d[k], 400);
      if ("whatsapp" in d) nuevo.whatsapp = String(d.whatsapp).replace(/\D/g, "").slice(0, 15) || AJUSTES_BASE.whatsapp;
      if ("costoDomicilio" in d) nuevo.costoDomicilio = Math.max(0, Math.round(num(d.costoDomicilio)));
      if ("mostrarUnidades" in d) nuevo.mostrarUnidades = !!d.mostrarUnidades;
      if ("categorias" in d)
        nuevo.categorias = (Array.isArray(d.categorias) ? d.categorias : String(d.categorias).split("\n")).map((x) => txt(x, 60)).filter(Boolean).slice(0, 30);
      await guardar(env, "ajustes", nuevo);
      return json(nuevo);
    }

    if (recurso === "img" && m === "POST") {
      const tipo = request.headers.get("Content-Type") || "image/jpeg";
      if (!/^image\/(jpeg|png|webp|gif)$/.test(tipo)) return err("Formato de imagen no permitido");
      const buf = await request.arrayBuffer();
      if (buf.byteLength > 5 * 1024 * 1024) return err("La imagen pesa más de 5 MB");
      const nid = idNuevo();
      await env.TIENDA.put("img:" + nid, buf, { metadata: { tipo } });
      return json({ url: "/api/img/" + nid });
    }

    if (recurso === "pedidos") {
      const pedidos = await leer(env, "pedidos", []);
      if (m === "GET") return json(pedidos);
      if (m === "PUT" && id) {
        const { estado } = await request.json();
        const ESTADOS = ["Nuevo", "Confirmado", "Enviado", "Entregado", "Cancelado"];
        if (!ESTADOS.includes(estado)) return err("Estado no válido");
        const p = pedidos.find((x) => x.id === id);
        if (!p) return err("Pedido no encontrado", 404);
        const productos = await leer(env, "productos", []);
        const mover = (signo) => {
          for (const it of p.items) {
            const pr = productos.find((x) => x.id === it.id);
            if (pr) pr.unidades = Math.max(0, num(pr.unidades) + signo * it.cantidad);
          }
        };
        // Confirmar / enviar / entregar descuenta del inventario una sola vez; cancelar lo devuelve
        if (estado !== "Nuevo" && estado !== "Cancelado" && !p.descontado) { mover(-1); p.descontado = true; }
        if ((estado === "Cancelado" || estado === "Nuevo") && p.descontado) { mover(1); p.descontado = false; }
        p.estado = estado;
        await Promise.all([guardar(env, "pedidos", pedidos), guardar(env, "productos", productos)]);
        return json(p);
      }
      if (m === "DELETE" && id) {
        await guardar(env, "pedidos", pedidos.filter((x) => x.id !== id));
        return json({ ok: true });
      }
    }

    return err("Ruta no encontrada", 404);
  } catch (e) {
    return err("Error del servidor: " + e.message, 500);
  }
}
