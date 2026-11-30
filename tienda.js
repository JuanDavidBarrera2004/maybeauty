/* May Beauty — lógica de la tienda (catálogo, carrito, pedido por WhatsApp) */
(() => {
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const consultar = (p) => !(Number(p?.precio) > 0);
const pesos = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("es-CO");
const PAGINA = document.body.dataset.pagina;

const ICO = {
  ig: '<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zM12 0C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.2 4.4 2.6 6.8 7 7 1.2.1 1.6.1 4.9.1s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 100 12.4 6.2 6.2 0 000-12.4zM12 16a4 4 0 110-8 4 4 0 010 8zm6.4-11.8a1.4 1.4 0 100 2.9 1.4 1.4 0 000-2.9z"/></svg>',
  tt: '<svg viewBox="0 0 24 24"><path d="M19.6 6.7a4.8 4.8 0 01-3.8-4.3V2h-3.4v13.7a2.9 2.9 0 01-5.2 1.7 2.9 2.9 0 013.2-4.5V9.4a6.3 6.3 0 00-5.4 10.7 6.3 6.3 0 0010.8-4.4V8.7a8.2 8.2 0 004.8 1.5V6.8a4.9 4.9 0 01-1-.1z"/></svg>',
  fb: '<svg viewBox="0 0 24 24"><path d="M24 12a12 12 0 10-13.9 11.9v-8.4h-3V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0024 12z"/></svg>',
  wa: '<svg viewBox="0 0 24 24"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2.1-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.8 9.8 0 1118.1-5.2c0 5.4-4.4 9.8-9.8 9.8zm8.4-18.2A11.8 11.8 0 001.7 17.8L0 24l6.3-1.7a11.8 11.8 0 005.7 1.5c6.5 0 11.8-5.3 11.8-11.8 0-3.2-1.2-6.1-3.4-8.4z"/></svg>',
  flecha: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

// ---------- Datos ----------
let DATOS = { productos: [], ajustes: {} };
async function cargarDatos() {
  try {
    const guardado = sessionStorage.getItem("mb-datos");
    if (guardado) { DATOS = JSON.parse(guardado); pintarTodo(); }
  } catch {}
  try {
    const r = await fetch("/api/datos", { cache: "no-store" });
    if (!r.ok) throw 0;
    DATOS = await r.json();
    try { sessionStorage.setItem("mb-datos", JSON.stringify(DATOS)); } catch {}
  } catch { DATOS.cargaFallida = true; }
  DATOS.listo = true;
  pintarTodo();
}
const prod = (id) => DATOS.productos.find((p) => p.id === id);
const urlProducto = (p) => "producto.html?id=" + encodeURIComponent(p.id);
const waNumero = () => DATOS.ajustes.whatsapp || "573116095537";
const waCotizar = (p, extra = "") => waLink(`Hola May Beauty ✨ quiero cotizar: ${p.nombre}${p.marca ? " (" + p.marca + ")" : ""}${extra}`);
const waLink = (texto) => "https://api.whatsapp.com/send?phone=" + waNumero() + "&text=" + encodeURIComponent(texto);

// ---------- Carrito ----------
let carrito = [];
try { carrito = JSON.parse(localStorage.getItem("mb-carrito") || "[]"); } catch {}
const guardarCarrito = () => { try { localStorage.setItem("mb-carrito", JSON.stringify(carrito)); } catch {} contador(); };
function contador(saltar) {
  const n = carrito.reduce((s, i) => s + i.cantidad, 0);
  $$(".contador").forEach((c) => {
    c.textContent = n; c.classList.toggle("si", n > 0);
    if (saltar) { c.classList.remove("salta"); void c.offsetWidth; c.classList.add("salta"); }
  });
}
function agregar(id, variante = "", cantidad = 1, origen) {
  const p = prod(id);
  if (!p || p.agotado) return aviso("Este producto está agotado");
  if (consultar(p)) return window.open(waCotizar(p), "_blank");
  const linea = carrito.find((i) => i.id === id && i.variante === variante);
  const ya = linea ? linea.cantidad : 0;
  const max = p.unidades;
  if (ya + cantidad > max) { aviso(`Solo hay ${max} unidad${max === 1 ? "" : "es"} disponible${max === 1 ? "" : "s"}`); cantidad = max - ya; if (cantidad <= 0) return; }
  if (linea) linea.cantidad += cantidad; else carrito.push({ id, variante, cantidad });
  guardarCarrito();
  if (origen) vuelo(origen); else contador(true);
  aviso("Agregado a tu bolsa ✦");
}
function vuelo(el) {
  const destino = $(".acciones .bolsa");
  if (!destino || matchMedia("(prefers-reduced-motion: reduce)").matches) return contador(true);
  const a = el.getBoundingClientRect(), b = destino.getBoundingClientRect();
  const d = document.createElement("i"); d.className = "punto-vuelo";
  d.style.left = a.left + a.width / 2 + "px"; d.style.top = a.top + a.height / 2 + "px";
  document.body.appendChild(d);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  d.animate([{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${dx * 0.5}px,${dy - 120}px) scale(1.3)`, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(.3)`, opacity: 0.6 }],
    { duration: 850, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => { d.remove(); contador(true); };
}

let vistaCarrito = "lista";
function abrirCarrito(v = "lista") { vistaCarrito = v; pintarCarrito(); $(".carrito").classList.add("ver"); $(".cortina").classList.add("ver"); document.body.style.overflow = "hidden"; }
function cerrarTodo() { $$(".carrito,.menu-movil,.cortina").forEach((e) => e.classList.remove("ver")); document.body.style.overflow = ""; }

function lineas() {
  return carrito.map((i) => ({ ...i, p: prod(i.id) })).filter((i) => i.p);
}
function totales() {
  const ls = lineas().filter((i) => !i.p.agotado);
  const sub = ls.reduce((s, i) => s + i.p.precio * i.cantidad, 0);
  return { ls, sub };
}
function pintarCarrito() {
  const cuerpo = $(".carrito .cuerpo"), pie = $(".carrito .pie-c");
  const { ls, sub } = totales();
  const aj = DATOS.ajustes;
  if (vistaCarrito === "lista") {
    $(".carrito .top h3").textContent = "Tu bolsa";
    if (!lineas().length) {
      cuerpo.innerHTML = `<div class="vacio"><h3>Tu bolsa está vacía</h3><p>Descubre productos que te harán brillar.</p><br><a class="btn btn-osc" href="tienda.html">Ver catálogo</a></div>`;
      pie.hidden = true; return;
    }
    pie.hidden = false;
    cuerpo.innerHTML = lineas().map((i, n) => `
      <div class="item" style="animation-delay:${n * 0.06}s">
        ${i.p.fotos[0] ? `<img src="${esc(i.p.fotos[0])}" alt="">` : `<div class="ph"></div>`}
        <div><small>${esc(i.p.marca)}</small><h4>${esc(i.p.nombre)}</h4>
          ${i.variante ? `<small>Tono: ${esc(i.variante)}</small>` : ""}
          ${i.p.agotado ? `<small style="color:var(--rosa-osc)">Agotado — se quitará del pedido</small>` :
          `<div class="mini-cant"><button data-menos="${n}" aria-label="Menos">−</button><span>${i.cantidad}</span><button data-mas="${n}" aria-label="Más">+</button></div>`}
        </div>
        <div style="text-align:right"><button class="quitar" data-quitar="${n}">Quitar</button><div style="margin-top:.6rem">${pesos(i.p.precio * i.cantidad)}</div></div>
      </div>`).join("");
    pie.innerHTML = `<div class="fila-t total"><span>Subtotal</span><span>${pesos(sub)}</span></div>
      <button class="btn btn-osc" style="width:100%" id="irDatos" ${ls.length ? "" : "disabled"}>Continuar pedido ${ICO.flecha}</button>
      <p style="text-align:center;font-size:.78rem;color:var(--suave);margin-top:.8rem">El pedido se envía a nuestro WhatsApp para confirmarlo contigo.</p>`;
    const todas = lineas();
    $$("[data-mas]", cuerpo).forEach((b) => b.onclick = () => { const it = todas[b.dataset.mas]; const real = carrito.find((c) => c.id === it.id && c.variante === it.variante); if (real.cantidad >= it.p.unidades) return aviso("No hay más unidades disponibles"); real.cantidad++; guardarCarrito(); pintarCarrito(); });
    $$("[data-menos]", cuerpo).forEach((b) => b.onclick = () => { const it = todas[b.dataset.menos]; const real = carrito.find((c) => c.id === it.id && c.variante === it.variante); real.cantidad = Math.max(1, real.cantidad - 1); guardarCarrito(); pintarCarrito(); });
    $$("[data-quitar]", cuerpo).forEach((b) => b.onclick = () => { const it = todas[b.dataset.quitar]; carrito = carrito.filter((c) => !(c.id === it.id && c.variante === it.variante)); guardarCarrito(); pintarCarrito(); });
    $("#irDatos").onclick = () => { vistaCarrito = "datos"; pintarCarrito(); };
    return;
  }
  // Vista de datos del cliente
  $(".carrito .top h3").textContent = "Tus datos";
  const cliente = JSON.parse(localStorage.getItem("mb-cliente") || "{}");
  const envioTxt = Number(aj.costoDomicilio) > 0 ? "+" + pesos(aj.costoDomicilio) : "Se acuerda por WhatsApp";
  const pagos = String(aj.pagos || "Nequi, transferencia o efectivo contra entrega").split(/,| o /).map((s) => s.trim()).filter(Boolean);
  cuerpo.innerHTML = `
    <button class="volver" id="volverLista">← Volver a la bolsa</button>
    <form class="form-c" id="formPedido">
      <div class="seg">
        <label><input type="radio" name="entrega" value="domicilio" checked>Domicilio<small>${esc(envioTxt)}</small></label>
        <label><input type="radio" name="entrega" value="recoger" ${aj.direccion ? "" : "disabled"}>Recoger<small>${aj.direccion ? "Sin costo" : "No disponible"}</small></label>
      </div>
      <label>Nombre completo<input name="nombre" required autocomplete="name" value="${esc(cliente.nombre)}"></label>
      <label>Celular / WhatsApp<input name="celular" required inputmode="tel" autocomplete="tel" value="${esc(cliente.celular)}"></label>
      <div id="campoDir" class="form-c">
        <label>Dirección y barrio<input name="direccion" autocomplete="street-address" value="${esc(cliente.direccion)}"></label>
        <label>Ciudad<input name="ciudad" autocomplete="address-level2" value="${esc(cliente.ciudad)}"></label>
      </div>
      <p id="infoRecoger" hidden style="font-size:.88rem;color:var(--suave)">Recoges en: <b>${esc(aj.direccion)}</b>${aj.horario ? "<br>Horario: " + esc(aj.horario) : ""}</p>
      <label>Forma de pago<select name="pago">${pagos.map((p) => `<option>${esc(p.charAt(0).toUpperCase() + p.slice(1))}</option>`).join("")}</select></label>
      <label>Notas (opcional)<textarea name="notas" rows="2" placeholder="Ej: es para regalo"></textarea></label>
    </form>`;
  const envio = () => ($("#formPedido").entrega.value === "domicilio" ? Number(aj.costoDomicilio) || 0 : 0);
  const pintarPie = () => {
    pie.hidden = false;
    pie.innerHTML = `<div class="fila-t"><span>Subtotal</span><span>${pesos(sub)}</span></div>
      <div class="fila-t"><span>Envío</span><span>${envio() ? pesos(envio()) : $("#formPedido").entrega.value === "recoger" ? "Gratis" : "Por confirmar"}</span></div>
      <div class="fila-t total"><span>Total</span><span>${pesos(sub + envio())}</span></div>
      <button class="btn btn-wa" style="width:100%" id="enviarPedido">${ICO.wa} Enviar pedido por WhatsApp</button>`;
    $("#enviarPedido").onclick = enviarPedido;
  };
  const cambiar = () => {
    const dom = $("#formPedido").entrega.value === "domicilio";
    $("#campoDir").hidden = !dom; $("#infoRecoger").hidden = dom;
    $("#formPedido").direccion.required = dom; pintarPie();
  };
  $$("input[name=entrega]").forEach((r) => (r.onchange = cambiar));
  $("#volverLista").onclick = () => { vistaCarrito = "lista"; pintarCarrito(); };
  cambiar();
}

async function enviarPedido() {
  const f = $("#formPedido");
  if (!f.reportValidity()) return;
  const btn = $("#enviarPedido"); btn.disabled = true; btn.textContent = "Preparando pedido…";
  const { ls, sub } = totales();
  const datos = {
    entrega: f.entrega.value, pago: f.pago.value,
    cliente: { nombre: f.nombre.value.trim(), celular: f.celular.value.trim(), direccion: f.direccion.value.trim(), ciudad: f.ciudad.value.trim(), notas: f.notas.value.trim() },
    items: ls.map((i) => ({ id: i.id, variante: i.variante, cantidad: i.cantidad })),
  };
  try { localStorage.setItem("mb-cliente", JSON.stringify(datos.cliente)); } catch {}
  let pedido = null;
  try {
    const r = await Promise.race([fetch("/api/pedidos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) }), new Promise((_, no) => setTimeout(no, 6000))]);
    if (r.ok) pedido = await r.json();
  } catch {}
  // Si no se pudo guardar, el pedido igual se arma con los datos del navegador
  if (!pedido) {
    const envio = datos.entrega === "domicilio" ? Number(DATOS.ajustes.costoDomicilio) || 0 : 0;
    pedido = { id: "", items: ls.map((i) => ({ nombre: i.p.nombre, marca: i.p.marca, variante: i.variante, precio: i.p.precio, cantidad: i.cantidad })), subtotal: sub, envio, total: sub + envio, ...datos };
  }
  const c = datos.cliente;
  const t = [
    "✨ *Nuevo pedido — May Beauty* ✨",
    pedido.id ? "Pedido: *" + pedido.id + "*" : "",
    "",
    ...pedido.items.map((i) => `• ${i.cantidad} x ${i.nombre}${i.variante ? " (" + i.variante + ")" : ""}${i.marca ? " — " + i.marca : ""}: ${pesos(i.precio * i.cantidad)}`),
    "",
    "Subtotal: " + pesos(pedido.subtotal),
    datos.entrega === "domicilio" ? "Envío: " + (pedido.envio ? pesos(pedido.envio) : "por confirmar") : "Envío: recoge en tienda",
    "*Total: " + pesos(pedido.total) + "*",
    "",
    "👤 " + c.nombre,
    "📱 " + c.celular,
    datos.entrega === "domicilio" ? "🚚 Domicilio: " + c.direccion + (c.ciudad ? ", " + c.ciudad : "") : "🛍️ Recoge en la tienda",
    "💳 Pago: " + datos.pago,
    c.notas ? "📝 " + c.notas : "",
  ].filter((x, i, a) => x !== "" || (a[i - 1] !== "" && i > 0)).join("\n");
  carrito = []; guardarCarrito();
  $(".carrito .cuerpo").innerHTML = `<div class="vacio"><h3>¡Gracias, ${esc(c.nombre.split(" ")[0])}! ✦</h3><p>Te estamos llevando a WhatsApp para confirmar tu pedido${pedido.id ? " <b>" + pedido.id + "</b>" : ""}.</p><br><a class="btn btn-wa" href="${waLink(t)}" target="_blank" rel="noopener">${ICO.wa} Abrir WhatsApp</a></div>`;
  $(".carrito .pie-c").hidden = true;
  setTimeout(() => (location.href = waLink(t)), 900);
}

// ---------- Tarjetas ----------
function tarjeta(p, i = 0) {
  const desc = p.precioAntes > p.precio ? Math.round((1 - p.precio / p.precioAntes) * 100) : 0;
  const pocas = !p.agotado && !consultar(p) && DATOS.ajustes.mostrarUnidades !== false && p.unidades <= 3;
  return `<article class="card rev ${p.agotado ? "agotada" : ""}" style="--d:${(i % 4) * 0.08}s">
    <div class="img-caja"><a href="${urlProducto(p)}" class="img" aria-label="${esc(p.nombre)}">
      <div class="etiq">${p.agotado ? "<span>Agotado</span>" : ""}${desc ? `<span class="of">-${desc}%</span>` : ""}${pocas ? `<span class="ult">Últimas ${p.unidades}</span>` : ""}</div>
      ${p.fotos[0] ? `<img src="${esc(p.fotos[0])}" alt="${esc(p.nombre)}" loading="lazy">` : `<span class="sin-foto">${esc(p.nombre.charAt(0))}</span>`}
      ${p.fotos[1] ? `<img class="b" src="${esc(p.fotos[1])}" alt="" loading="lazy">` : ""}
    </a>
    ${p.agotado ? "" : consultar(p) ? `<a class="rapido" style="text-align:center" href="${waCotizar(p)}" target="_blank" rel="noopener">Cotizar por WhatsApp</a>` : `<button class="rapido" data-agregar="${esc(p.id)}">${p.variantes?.length ? "Elegir tono" : "Agregar a la bolsa"}</button>`}</div>
    <div class="info"><div class="mar">${esc(p.marca || p.categoria)}</div>
      <h3><a href="${urlProducto(p)}">${esc(p.nombre)}</a></h3>
      <div class="precio">${consultar(p) ? "<b>Precio a consultar</b>" : `<b>${pesos(p.precio)}</b>${desc ? `<s>${pesos(p.precioAntes)}</s>` : ""}`}</div></div>
  </article>`;
}
function activarTarjetas(c) {
  $$("[data-agregar]", c).forEach((b) => (b.onclick = (e) => {
    e.preventDefault();
    const p = prod(b.dataset.agregar);
    if (p.variantes?.length) location.href = urlProducto(p); else agregar(p.id, "", 1, b);
  }));
  revelar(c);
}
const esqueletos = (n) => Array.from({ length: n }, () => `<article class="card esqueleto"><div class="img"></div><div class="info"><div class="mar">&nbsp;</div><h3>&nbsp;</h3></div></article>`).join("");
const vacioTienda = () => `<div class="vacio"><h3>Muy pronto, nuevos productos ✦</h3><p>Mientras tanto, escríbenos y te asesoramos.</p><br><a class="btn btn-wa" href="${waLink("Hola May Beauty ✨ quiero información de sus productos")}" target="_blank" rel="noopener">${ICO.wa} Escribir por WhatsApp</a></div>`;

// ---------- Páginas ----------
function pintarInicio() {
  const aj = DATOS.ajustes;
  if (aj.portadaTexto && $("#portadaTexto")) $("#portadaTexto").textContent = aj.portadaTexto;
  if (aj.imagenPortada && $("#arco") && !$("#arco img.foto")) $("#arco").innerHTML = `<img class="foto" src="${esc(aj.imagenPortada)}" alt="May Beauty">`;
  // Marcas en la cinta
  const marcas = [...new Set(DATOS.productos.map((p) => p.marca).filter(Boolean))];
  const palabras = marcas.length >= 3 ? marcas : ["Maquillaje", "Skincare", "Glow", "Labiales", "Cuidado capilar", "Accesorios"];
  const cinta = $("#cinta .pista");
  if (cinta) { const html = palabras.map((m) => `<span>${esc(m)}</span>`).join(""); cinta.innerHTML = html + html + html + html; }
  // Categorías
  const cats = (aj.categorias || []).slice(0, 6);
  const tonos = ["#f7b6c3,#e98aa0", "#f3d3c0,#d9a585", "#e9c3d6,#c58aa8", "#fbd5dc,#f19aae", "#efd9c4,#caa27f", "#f4c2cf,#d98199"];
  if ($("#cats")) $("#cats").innerHTML = cats.map((c, i) => {
    const p = DATOS.productos.find((x) => x.categoria === c && x.fotos[0]);
    const n = DATOS.productos.filter((x) => x.categoria === c).length;
    return `<a class="cat rev" style="--d:${i * 0.08}s" href="tienda.html?cat=${encodeURIComponent(c)}">
      <div class="fondo" style="background:linear-gradient(160deg,${tonos[i % 6]})">${p ? `<img src="${esc(p.fotos[0])}" alt="" loading="lazy">` : `<span class="letra">${esc(c.charAt(0))}</span>`}</div>
      <div><h3>${esc(c)}</h3><small>${n ? n + " producto" + (n > 1 ? "s" : "") : "Descubrir"}</small></div></a>`;
  }).join("");
  // Destacados
  const dest = $("#destacados");
  if (dest) {
    if (!DATOS.listo && !DATOS.productos.length) dest.innerHTML = esqueletos(4);
    else {
      let lista = DATOS.productos.filter((p) => p.destacado && !p.agotado);
      if (lista.length < 4) lista = lista.concat(DATOS.productos.filter((p) => !lista.includes(p) && !p.agotado)).slice(0, 8);
      dest.innerHTML = lista.length ? lista.slice(0, 8).map(tarjeta).join("") : vacioTienda();
    }
    activarTarjetas(dest);
  }
}

const filtro = { cat: new URLSearchParams(location.search).get("cat") || "", marca: "", q: new URLSearchParams(location.search).get("q") || "", orden: "" };
function pintarCatalogo() {
  const aj = DATOS.ajustes;
  const cats = ["", ...(aj.categorias || [])];
  $("#chips").innerHTML = cats.map((c) => `<button class="chip ${filtro.cat === c ? "on" : ""}" data-cat="${esc(c)}">${c ? esc(c) : "Todo"}</button>`).join("");
  $$("#chips .chip").forEach((b) => (b.onclick = () => { filtro.cat = b.dataset.cat; history.replaceState(null, "", filtro.cat ? "?cat=" + encodeURIComponent(filtro.cat) : "tienda.html"); pintarCatalogo(); }));
  const marcas = [...new Set(DATOS.productos.map((p) => p.marca).filter(Boolean))].sort();
  const sel = $("#fMarca");
  sel.innerHTML = `<option value="">Todas las marcas</option>` + marcas.map((m) => `<option ${filtro.marca === m ? "selected" : ""}>${esc(m)}</option>`).join("");
  $("#tituloCat").innerHTML = filtro.cat ? esc(filtro.cat) : "Nuestro <em>catálogo</em>";
  const q = filtro.q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  let lista = DATOS.productos.filter((p) =>
    (!filtro.cat || p.categoria === filtro.cat) && (!filtro.marca || p.marca === filtro.marca) &&
    (!q || (p.nombre + " " + p.marca + " " + p.categoria).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q)));
  if (filtro.orden === "menor") lista.sort((a, b) => a.precio - b.precio);
  if (filtro.orden === "mayor") lista.sort((a, b) => b.precio - a.precio);
  lista.sort((a, b) => a.agotado - b.agotado);
  const g = $("#catalogo");
  if (!DATOS.listo && !DATOS.productos.length) { g.innerHTML = esqueletos(8); return; }
  $("#contar").textContent = lista.length + " producto" + (lista.length === 1 ? "" : "s");
  g.innerHTML = lista.length ? lista.map(tarjeta).join("") : DATOS.productos.length ? `<div class="vacio"><h3>Sin resultados</h3><p>Prueba con otra categoría o marca.</p></div>` : vacioTienda();
  activarTarjetas(g);
}

let fichaVariante = "", fichaCant = 1, fichaFoto = 0;
function pintarProducto() {
  const id = new URLSearchParams(location.search).get("id");
  const p = prod(id), c = $("#ficha");
  if (!p) {
    if (!DATOS.listo) return;
    c.innerHTML = `<div class="vacio"><h3>Producto no encontrado</h3><p>Puede que ya no esté disponible.</p><br><a class="btn btn-osc" href="tienda.html">Ver catálogo</a></div>`; return;
  }
  document.title = p.nombre + " — May Beauty";
  const desc = p.precioAntes > p.precio ? Math.round((1 - p.precio / p.precioAntes) * 100) : 0;
  const mostrar = DATOS.ajustes.mostrarUnidades !== false;
  const stock = consultar(p) && !p.agotado ? `<span class="stock"><i></i>Disponible · precio según tu pedido</span>` : p.agotado ? `<span class="stock no"><i></i>Agotado</span>` : p.unidades <= 3 ? `<span class="stock poco"><i></i>${mostrar ? `¡Solo quedan ${p.unidades}!` : "Pocas unidades"}</span>` : `<span class="stock"><i></i>Disponible${mostrar ? ` · ${p.unidades} unidades` : ""}</span>`;
  if (p.variantes?.length && !p.variantes.includes(fichaVariante)) fichaVariante = "";
  const fotos = p.fotos.length ? p.fotos : [""];
  c.innerHTML = `
    <div class="galeria rev">
      <div class="mini">${p.fotos.length > 1 ? p.fotos.map((f, i) => `<button class="${i === fichaFoto ? "on" : ""}" data-foto="${i}"><img src="${esc(f)}" alt=""></button>`).join("") : ""}</div>
      <div class="grande" id="grande">${fotos[fichaFoto] ? `<img src="${esc(fotos[fichaFoto])}" alt="${esc(p.nombre)}">` : `<span class="sin-foto" style="position:absolute;inset:0;display:grid;place-items:center;font-family:var(--serif);font-style:italic;font-size:7rem;color:var(--rosa)">${esc(p.nombre.charAt(0))}</span>`}</div>
    </div>
    <div class="rev" style="--d:.12s">
      <div class="miga"><a href="index.html">Inicio</a> / <a href="tienda.html">Catálogo</a>${p.categoria ? ` / <a href="tienda.html?cat=${encodeURIComponent(p.categoria)}">${esc(p.categoria)}</a>` : ""}</div>
      ${p.marca ? `<span class="eyebrow">${esc(p.marca)}</span>` : ""}
      <h1>${esc(p.nombre)}</h1>
      <div class="precio">${consultar(p) ? "<b>Precio a consultar</b>" : `<b>${pesos(p.precio)}</b>${desc ? `<s>${pesos(p.precioAntes)}</s> <span class="chip on" style="font-size:.7rem;padding:.3em .8em">-${desc}%</span>` : ""}`}</div>
      ${stock}
      ${p.variantes?.length ? `<div class="opcion"><label class="t">Tono / presentación ${fichaVariante ? "· <b>" + esc(fichaVariante) + "</b>" : ""}</label><div class="variantes">${p.variantes.map((v) => `<button class="chip ${v === fichaVariante ? "on" : ""}" data-var="${esc(v)}">${esc(v)}</button>`).join("")}</div></div>` : ""}
      ${!p.agotado && consultar(p) ? `<div class="compra"><a class="btn btn-wa" style="flex:1" target="_blank" rel="noopener" href="${waCotizar(p)}">${ICO.wa} Cotizar por WhatsApp</a></div><p style="color:var(--suave);font-size:.9rem;margin:-.6rem 0 1.6rem">Cuéntanos tu presupuesto y lo armamos a tu gusto.</p>` : p.agotado ? `<div class="compra"><a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(`Hola May Beauty ✨ ¿cuándo vuelve a llegar "${p.nombre}"${p.marca ? " de " + p.marca : ""}?`)}">${ICO.wa} Avísame cuando llegue</a></div>` : `
      <div class="compra">
        <div class="cantidad"><button id="cMenos" aria-label="Menos">−</button><span id="cNum">${fichaCant}</span><button id="cMas" aria-label="Más">+</button></div>
        <button class="btn btn-osc" id="agregarFicha" style="flex:1">Agregar a la bolsa</button>
      </div>
      <a class="btn btn-borde" style="width:100%;margin-bottom:1.6rem" id="pedirYa" target="_blank" rel="noopener">${ICO.wa} Pedir ya por WhatsApp</a>`}
      ${p.descripcion ? `<div class="desc">${esc(p.descripcion)}</div>` : ""}
      <div class="garantias"><div>✦ Productos originales</div><div>✦ Envíos a toda Colombia</div><div>✦ Asesoría personalizada</div></div>
    </div>`;
  $$("[data-foto]", c).forEach((b) => (b.onclick = () => { fichaFoto = +b.dataset.foto; const img = $("#grande img"); img.style.opacity = 0; setTimeout(() => { img.src = p.fotos[fichaFoto]; img.style.opacity = 1; }, 250); $$("[data-foto]", c).forEach((x) => x.classList.toggle("on", x === b)); }));
  const g = $("#grande");
  g.onclick = () => g.classList.toggle("zoom");
  g.onmousemove = (e) => { const r = g.getBoundingClientRect(); const img = $("img", g); if (img) img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; };
  g.onmouseleave = () => g.classList.remove("zoom");
  $$("[data-var]", c).forEach((b) => (b.onclick = () => { fichaVariante = b.dataset.var; pintarProducto(); revelar(c, true); }));
  if (!p.agotado && !consultar(p)) {
    $("#cMas").onclick = () => { if (fichaCant < p.unidades) fichaCant++; else aviso("No hay más unidades disponibles"); $("#cNum").textContent = fichaCant; };
    $("#cMenos").onclick = () => { fichaCant = Math.max(1, fichaCant - 1); $("#cNum").textContent = fichaCant; };
    const falta = () => { if (p.variantes?.length && !fichaVariante) { aviso("Elige un tono o presentación"); $(".variantes").animate([{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(0)" }], 350); return true; } };
    $("#agregarFicha").onclick = (e) => { if (falta()) return; agregar(p.id, fichaVariante, fichaCant, e.currentTarget); };
    const pedir = $("#pedirYa");
    pedir.href = waLink(`Hola May Beauty ✨ quiero pedir:\n• ${fichaCant} x ${p.nombre}${fichaVariante ? " (" + fichaVariante + ")" : ""}${p.marca ? " — " + p.marca : ""}: ${pesos(p.precio * fichaCant)}`);
    pedir.onclick = (e) => { if (falta()) e.preventDefault(); else pedir.href = waLink(`Hola May Beauty ✨ quiero pedir:\n• ${fichaCant} x ${p.nombre}${fichaVariante ? " (" + fichaVariante + ")" : ""}${p.marca ? " — " + p.marca : ""}: ${pesos(p.precio * fichaCant)}`); };
  }
  // Relacionados
  const rel = DATOS.productos.filter((x) => x.id !== p.id && !x.agotado && (x.categoria === p.categoria || x.marca === p.marca)).slice(0, 4);
  const cont = $("#relacionados");
  cont.hidden = !rel.length;
  if (rel.length) { $("#rejRel").innerHTML = rel.map(tarjeta).join(""); activarTarjetas($("#rejRel")); }
  revelar(c);
}

// ---------- Comunes ----------
function pintarComunes() {
  const aj = DATOS.ajustes;
  if (aj.anuncio) $$(".franja .pista").forEach((f) => { const s = `<span>${esc(aj.anuncio)}</span>`; f.innerHTML = s.repeat(8); });
  const redes = [
    ["ig", aj.instagram, "Instagram", "@maybeautyy__", "linear-gradient(135deg,#f9a03f,#e1306c 50%,#8a3ab9)"],
    ["tt", aj.tiktok, "TikTok", "@maybeautyy__", "linear-gradient(135deg,#25f4ee,#000 45%,#fe2c55)"],
    ["wa", waLink("Hola May Beauty ✨"), "WhatsApp", "+57 311 609 5537", "linear-gradient(135deg,#25D366,#128C7E)"],
    ["fb", aj.facebook, "Facebook", "May Beauty", "linear-gradient(135deg,#1877f2,#0b4fb3)"],
  ].filter((r) => r[1]);
  $$("[data-redes]").forEach((c) => (c.innerHTML = redes.map((r, i) => `<a class="red rev" style="--g:${r[4]};--d:${i * 0.08}s" href="${esc(r[1])}" target="_blank" rel="noopener"><span class="c">${ICO[r[0]]}</span><span><b>${r[2]}</b><small>${esc(r[3])}</small></span><span class="fl">${ICO.flecha}</span></a>`).join("")));
  $$("[data-redes-mini]").forEach((c) => (c.innerHTML = redes.map((r) => `<a href="${esc(r[1])}" target="_blank" rel="noopener" aria-label="${r[2]}">${ICO[r[0]]}</a>`).join("")));
  $$("[data-wa]").forEach((a) => (a.href = waLink(a.dataset.wa || "Hola May Beauty ✨")));
  const info = [aj.direccion && "📍 " + aj.direccion, aj.horario && "🕒 " + aj.horario, "📱 +57 311 609 5537"].filter(Boolean);
  $$("[data-info]").forEach((u) => (u.innerHTML = info.map((x) => `<li>${esc(x)}</li>`).join("")));
  $$("[data-cats-pie]").forEach((u) => (u.innerHTML = (aj.categorias || []).slice(0, 6).map((c) => `<li><a href="tienda.html?cat=${encodeURIComponent(c)}">${esc(c)}</a></li>`).join("")));
}
function pintarTodo() {
  pintarComunes();
  if (PAGINA === "inicio") pintarInicio();
  if (PAGINA === "tienda") pintarCatalogo();
  if (PAGINA === "producto") pintarProducto();
  if ($(".carrito.ver")) pintarCarrito();
  contador();
  revelar(document);
}

// Revelado al bajar
let obs;
function revelar(c, todo) {
  if (!("IntersectionObserver" in window)) return $$(".rev", c).forEach((e) => e.classList.add("in"));
  obs ||= new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); obs.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  $$(".rev:not(.in)", c).forEach((e) => (todo ? e.classList.add("in") : obs.observe(e)));
}

let tAviso;
function aviso(m) {
  let a = $(".aviso"); if (!a) { a = document.createElement("div"); a.className = "aviso"; document.body.appendChild(a); }
  a.textContent = m; a.classList.add("ver"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("ver"), 2400);
}

// ---------- Arranque ----------
document.addEventListener("DOMContentLoaded", () => {
  const cab = $("header.cab");
  const alBajar = () => cab.classList.toggle("fijo", scrollY > 30);
  addEventListener("scroll", alBajar, { passive: true }); alBajar();
  $$(".bolsa").forEach((b) => (b.onclick = () => abrirCarrito()));
  $(".menu-btn")?.addEventListener("click", () => { $(".menu-movil").classList.add("ver"); $(".cortina").classList.add("ver"); });
  $$(".cortina,.cerrar").forEach((b) => (b.onclick = cerrarTodo));
  addEventListener("keydown", (e) => e.key === "Escape" && cerrarTodo());
  // Búsqueda
  if (PAGINA === "tienda") {
    const qIn = $("#fBuscar"); qIn.value = filtro.q;
    if (location.hash === "#buscar") setTimeout(() => qIn.focus(), 300);
    $$(".buscar-btn").forEach((b) => (b.onclick = (e) => { e.preventDefault(); qIn.focus(); }));
    qIn.oninput = () => { filtro.q = qIn.value; pintarCatalogo(); };
    $("#fMarca").onchange = (e) => { filtro.marca = e.target.value; pintarCatalogo(); };
    $("#fOrden").onchange = (e) => { filtro.orden = e.target.value; pintarCatalogo(); };
  }
  // Pantalla de entrada (solo la primera vez en la sesión)
  const visto = sessionStorage.getItem("mb-visto");
  if (!$("#entrada") || visto) { $("#entrada")?.remove(); requestAnimationFrame(() => document.body.classList.add("listo")); }
  else {
    sessionStorage.setItem("mb-visto", "1");
    const listo = () => setTimeout(() => document.body.classList.add("listo"), 1100);
    document.readyState === "complete" ? listo() : addEventListener("load", listo);
    setTimeout(() => document.body.classList.add("listo"), 3500);
  }
  // Parallax suave de la portada
  const arco = $(".arco-marco");
  if (arco && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    addEventListener("scroll", () => { if (scrollY < innerHeight) arco.style.transform = `translateY(${scrollY * 0.08}px)`; }, { passive: true });
  pintarTodo();
  cargarDatos();
});
})();
