// ====================================================================
// CARRITO.JS - GESTIÓN DEL CARRITO DE COMPRAS
// VINCULADO CON:
//   - carrito.html       -> Lista #carrito-items-contenedor y totales
//   - index2.html        -> Botones "Añadir" / "Comprar" y selector de talla
//   - Todas las páginas  -> Botón "Carrito" y contador .cart-badge-count
// ====================================================================

// Clave donde se guarda la lista de productos del carrito en localStorage
const CART_KEY = 'imperium_threads_cart_v1';

// Guarda la lista actualizada del carrito, actualiza el número rojo y redibuja el panel
function guardarCarrito(carrito) {
    guardarStorage(CART_KEY, carrito);
    actualizarBadgeCarrito();
    renderizarCarrito();
}

// Agrega una prenda al carrito (si ya existe con la misma talla, solo aumenta la cantidad)
function agregarAlCarrito(producto, talla = 'M') {
    const carrito = leerStorage(CART_KEY, []);
    let encontrado = false;

    // Bucle for: revisa si la prenda con esa misma talla ya estaba agregada
    for (let i = 0; i < carrito.length; i++) {
        if (carrito[i].id === producto.id && carrito[i].talla === talla) {
            carrito[i].cantidad += 1;
            encontrado = true;
            break;
        }
    }

    // Condicional if: si no existía todavía, la añade como un elemento nuevo en el arreglo
    if (!encontrado) {
        carrito.push({
            id: producto.id,
            nombre: producto.nombre,
            precio: parseFloat(producto.precio),
            imagen: producto.imagen,
            talla: talla,
            cantidad: 1
        });
    }

    guardarCarrito(carrito);
    mostrarNotificacion(`¡"${producto.nombre}" (Talla ${talla}) añadido al carrito!`, "exito");
}

// Modifica la cantidad de un producto (+1 o -1) o lo elimina si llega a 0
function cambiarCantidad(id, talla, delta) {
    const carrito = leerStorage(CART_KEY, []);
    const nuevo = [];

    // Bucle for: recorre el carrito actual y arma una nueva lista actualizada
    for (let i = 0; i < carrito.length; i++) {
        const item = carrito[i];
        if (item.id === id && item.talla === talla) {
            item.cantidad += delta;
            // Solo conserva la prenda si su cantidad sigue siendo mayor a 0
            if (item.cantidad > 0) nuevo.push(item);
            else mostrarNotificacion("Producto retirado del carrito.", "info");
        } else {
            nuevo.push(item);
        }
    }
    guardarCarrito(nuevo);
}

// Borra todas las prendas del carrito pidiendo confirmación previa con confirm()
function vaciarCarrito() {
    if (confirm("¿Deseas vaciar todo el carrito?")) {
        guardarCarrito([]);
        mostrarNotificacion("Carrito vaciado.", "info");
    }
}

// Calcula el costo de envío según modalidad (Lima gratis desde S/ 150, Provincia S/ 18, Recojo gratis)
function calcularCostoEnvio(subtotal, tipoEntrega) {
    if (subtotal <= 0) return 0;
    if (tipoEntrega === 'recojo') return 0;
    if (tipoEntrega === 'provincia') return TIENDA_CONFIG.envioProvincia;
    return subtotal >= TIENDA_CONFIG.envioGratisDesde ? 0 : TIENDA_CONFIG.envioLima;
}

// Calcula subtotal, descuento por cupón, envío, total a pagar y cantidad total de prendas
function calcularTotales(tipoEntrega = 'lima') {
    const carrito = leerStorage(CART_KEY, []);
    let subtotal = 0;
    let itemsCount = 0;

    // Bucle for: multiplica precio por cantidad de cada prenda para obtener el subtotal
    for (let i = 0; i < carrito.length; i++) {
        subtotal += carrito[i].precio * carrito[i].cantidad;
        itemsCount += carrito[i].cantidad;
    }

    // Revisa si hay un cupón guardado para calcular el monto de descuento
    const cupon = leerStorage('imperium_threads_cupon_v1', null);
    const porcentaje = (cupon && subtotal > 0) ? cupon.porcentaje : 0;
    const descuento = subtotal * (porcentaje / 100);
    const envio = calcularCostoEnvio(subtotal, tipoEntrega);
    const total = Math.max(0, subtotal - descuento + envio);

    return { subtotal, descuento, cupon, envio, total, itemsCount };
}

// Actualiza el numerito rojo (badge) en el botón del menú y en el botón flotante
function actualizarBadgeCarrito() {
    const { itemsCount } = calcularTotales();
    const badges = document.querySelectorAll('.cart-badge-count');
    for (let i = 0; i < badges.length; i++) {
        badges[i].textContent = itemsCount;
        badges[i].style.display = itemsCount > 0 ? 'inline-flex' : 'none';
    }
}

// Dibuja la lista de prendas y los totales dentro del panel lateral del carrito
function renderizarCarrito() {
    if (typeof asegurarElementosUI === 'function') asegurarElementosUI();
    const contenedor = document.getElementById('carrito-items-contenedor');
    if (!contenedor) return;

    const carrito = leerStorage(CART_KEY, []);
    const { subtotal, descuento, cupon, envio, total } = calcularTotales('lima');

    // Actualiza los montos de subtotal, envío y total en el pie del carrito
    document.getElementById('cart-subtotal').textContent = `${TIENDA_CONFIG.moneda} ${subtotal.toFixed(2)}`;
    document.getElementById('cart-total').textContent = `${TIENDA_CONFIG.moneda} ${total.toFixed(2)}`;
    const envioEl = document.getElementById('cart-envio');
    if (envioEl) {
        envioEl.textContent = envio === 0 ? '¡GRATIS!' : `${TIENDA_CONFIG.moneda} ${envio.toFixed(2)}`;
    }

    // Muestra u oculta la fila de descuento según si hay cupón aplicado
    const descRow = document.getElementById('cart-descuento-row');
    if (descRow) {
        descRow.style.display = (descuento > 0 && cupon) ? 'flex' : 'none';
        if (descuento > 0 && cupon) {
            document.getElementById('cart-cupon-codigo').textContent = cupon.codigo;
            document.getElementById('cart-descuento').textContent = `- ${TIENDA_CONFIG.moneda} ${descuento.toFixed(2)}`;
        }
    }

    // Si no hay productos, muestra el mensaje de carrito vacío con botón al catálogo
    if (carrito.length === 0) {
        contenedor.innerHTML = `
            <div class="carrito-vacio">
                <span class="vacio-icono">🛍️</span>
                <h4>Tu carrito está vacío</h4>
                <p>Explora nuestras prendas y añade las que más te gusten.</p>
                <a href="index2.html" class="btn btn-dark">Ver Catálogo</a>
            </div>
        `;
        return;
    }

    // Bucle for: genera el HTML de cada prenda dentro del carrito con sus botones -, + y X
    let html = '';
    for (let i = 0; i < carrito.length; i++) {
        const item = carrito[i];
        html += `
            <div class="carrito-item">
                <img src="${item.imagen}" alt="${item.nombre}" class="item-thumb">
                <div class="item-detalles">
                    <h4>${item.nombre}</h4>
                    <div class="item-meta">
                        <span class="item-talla">Talla: <strong>${item.talla}</strong></span>
                        <span class="item-precio-unit">${TIENDA_CONFIG.moneda} ${item.precio.toFixed(2)}</span>
                    </div>
                    <div class="item-controles">
                        <div class="qty-control">
                            <button type="button" onclick="cambiarCantidad('${item.id}', '${item.talla}', -1)">−</button>
                            <span>${item.cantidad}</span>
                            <button type="button" onclick="cambiarCantidad('${item.id}', '${item.talla}', 1)">+</button>
                        </div>
                        <span class="item-total-precio">${TIENDA_CONFIG.moneda} ${(item.precio * item.cantidad).toFixed(2)}</span>
                        <button type="button" class="btn-eliminar-item" onclick="cambiarCantidad('${item.id}', '${item.talla}', -${item.cantidad})" title="Eliminar">&times;</button>
                    </div>
                </div>
            </div>
        `;
    }
    contenedor.innerHTML = html;
}

// Abre la página dedicada del carrito (carrito.html)
function abrirCarrito() {
    if (!document.getElementById('carrito-items-contenedor')) {
        window.location.href = 'carrito.html';
        return;
    }
    renderizarCarrito();
    actualizarBadgeCarrito();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Marca la talla seleccionada (S, M, L o XL) dentro de una tarjeta del catálogo
function seleccionarTallaCard(btn) {
    const botones = btn.closest('.tallas-badges').querySelectorAll('.talla-btn');
    for (let i = 0; i < botones.length; i++) botones[i].classList.remove('activa');
    btn.classList.add('activa');
}

// Redirige a pagos.html solo si el carrito tiene al menos una prenda
function irAPagos() {
    const carrito = leerStorage(CART_KEY, []);
    if (carrito.length === 0) {
        mostrarNotificacion("Tu carrito está vacío. Agrega prendas para continuar.", "alerta");
        return;
    }
    window.location.href = 'pagos.html';
}

// Lee los datos de la tarjeta y agrega la prenda; si irAPagar es true, lleva directo a pagos.html
function comprarProducto(btn, irAPagar) {
    const card = btn.closest('.producto-card');
    const producto = {
        id: card.dataset.id,
        nombre: card.dataset.nombre || card.querySelector('h3')?.textContent.trim(),
        precio: parseFloat(card.dataset.precio) || 0,
        imagen: card.dataset.imagen || card.querySelector('img')?.src
    };
    const talla = card.querySelector('.talla-btn.activa')?.textContent.trim() || 'M';

    agregarAlCarrito(producto, talla);
    if (irAPagar) {
        window.location.href = 'pagos.html';
    }
}
