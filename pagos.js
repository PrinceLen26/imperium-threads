// ====================================================================
// PAGOS.JS - CHECKOUT PROFESIONAL, MEDIOS DE PAGO Y TICKET
// VINCULADO CON:
//   - pagos.html -> #checkout-seccion, #form-checkout, paneles de pago y #ticket-seccion
// ====================================================================

const PEDIDOS_KEY = 'imperium_threads_pedidos_v1';
let ultimoPedido = null;

// -------------------- FORMATEO Y VALIDACIÓN DE TARJETA --------------------

function formatearNumeroTarjeta(input) {
    const digitos = input.value.replace(/\D/g, '').slice(0, 16);
    input.value = digitos.replace(/(.{4})/g, '$1 ').trim();

    const badge = document.getElementById('badge-marca-tarjeta');
    if (badge) {
        if (digitos.startsWith('4')) badge.textContent = 'VISA';
        else if (/^5[1-5]/.test(digitos) || /^2[2-7]/.test(digitos)) badge.textContent = 'MASTERCARD';
        else if (/^3[47]/.test(digitos)) badge.textContent = 'AMEX';
        else badge.textContent = 'VISA / MC / AMEX';
    }
}

function formatearCaducidad(input) {
    const digitos = input.value.replace(/\D/g, '').slice(0, 4);
    if (digitos.length >= 3) {
        input.value = `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
    } else {
        input.value = digitos;
    }
}

// Algoritmo de Luhn para validar estructura real del número de tarjeta
function validarLuhn(numero) {
    let suma = 0;
    let duplicar = false;
    for (let i = numero.length - 1; i >= 0; i--) {
        let n = parseInt(numero.charAt(i), 10);
        if (duplicar) {
            n *= 2;
            if (n > 9) n -= 9;
        }
        suma += n;
        duplicar = !duplicar;
    }
    return (suma % 10) === 0;
}

function previsualizarComprobante(input, contenedorId) {
    const box = document.getElementById(contenedorId);
    if (!box) return;

    const archivo = input.files && input.files[0];
    if (!archivo) {
        box.style.display = 'none';
        box.innerHTML = '';
        return;
    }

    const lector = new FileReader();
    lector.onload = (ev) => {
        box.style.display = 'flex';
        box.innerHTML = `<img src="${ev.target.result}" alt="Comprobante adjunto"><span>✓ Comprobante adjuntado: <strong>${archivo.name}</strong></span>`;
    };
    lector.readAsDataURL(archivo);
}

// -------------------- CHECKOUT EN PAGOS.HTML --------------------

function cambiarTipoEntrega() {
    const tipo = document.getElementById('chk-entrega')?.value || 'lima';
    const bloqueDir = document.getElementById('bloque-direccion-envio');
    const inpCiudad = document.getElementById('chk-ciudad');
    const inpDir = document.getElementById('chk-direccion');

    const esRecojo = (tipo === 'recojo');
    if (bloqueDir) bloqueDir.style.display = esRecojo ? 'none' : 'grid';
    if (inpCiudad) inpCiudad.required = !esRecojo;
    if (inpDir) inpDir.required = !esRecojo;

    actualizarResumenCheckout();
}

function actualizarResumenCheckout() {
    const contenedorResumen = document.getElementById('checkout-items-resumen');
    if (!contenedorResumen) return;

    const carrito = leerStorage('imperium_threads_cart_v1', []);
    if (carrito.length === 0) {
        contenedorResumen.innerHTML = '<p style="color:var(--gris); font-size:13px;">Tu carrito está vacío. <a href="index2.html" style="color:var(--morado-claro); text-decoration:underline;">Volver al catálogo</a></p>';
        return;
    }

    const tipoEntrega = document.getElementById('chk-entrega')?.value || 'lima';
    const { subtotal, descuento, cupon, envio, total } = calcularTotales(tipoEntrega);
    let html = '';

    for (let i = 0; i < carrito.length; i++) {
        const item = carrito[i];
        html += `
            <div class="chk-item-row">
                <img src="${item.imagen}" alt="${item.nombre}">
                <div class="chk-item-info">
                    <strong>${item.nombre}</strong>
                    <small>Talla: ${item.talla} | Cant: ${item.cantidad}</small>
                </div>
                <span>${TIENDA_CONFIG.moneda} ${(item.precio * item.cantidad).toFixed(2)}</span>
            </div>
        `;
    }

    contenedorResumen.innerHTML = html;
    document.getElementById('chk-subtotal').textContent = `${TIENDA_CONFIG.moneda} ${subtotal.toFixed(2)}`;
    document.getElementById('chk-total').textContent = `${TIENDA_CONFIG.moneda} ${total.toFixed(2)}`;

    const envioEl = document.getElementById('chk-envio');
    if (envioEl) {
        envioEl.textContent = envio === 0 ? '¡Gratis!' : `${TIENDA_CONFIG.moneda} ${envio.toFixed(2)}`;
    }

    const btnConfirmar = document.getElementById('btn-confirmar-pago');
    if (btnConfirmar) {
        btnConfirmar.textContent = `CONFIRMAR PEDIDO Y PAGAR (${TIENDA_CONFIG.moneda} ${total.toFixed(2)}) ➔`;
    }

    const descRow = document.getElementById('chk-descuento-row');
    const btnQuitar = document.getElementById('btn-quitar-cupon-pago');
    if (descRow) {
        const tieneDesc = (descuento > 0 && cupon);
        descRow.style.display = tieneDesc ? 'flex' : 'none';
        if (btnQuitar) btnQuitar.style.display = tieneDesc ? 'inline-block' : 'none';
        if (tieneDesc) {
            const etiquetaCat = cupon.categoria ? ` - ${cupon.categoria}` : '';
            document.getElementById('chk-cupon-codigo').textContent = `${cupon.codigo}${etiquetaCat}`;
            document.getElementById('chk-descuento').textContent = `- ${TIENDA_CONFIG.moneda} ${descuento.toFixed(2)}`;
        }
    }
}

function cargarCheckout() {
    if (!document.getElementById('checkout-items-resumen')) return;

    const fechaInput = document.getElementById('transferencia-fecha');
    if (fechaInput) {
        fechaInput.max = new Date().toISOString().split('T')[0];
    }

    const sesion = leerStorage(SESSION_KEY, null);
    if (sesion) {
        const chkNombre = document.getElementById('chk-nombre');
        const chkCorreo = document.getElementById('chk-correo');
        if (chkNombre && !chkNombre.value) chkNombre.value = sesion.nombre;
        if (chkCorreo && !chkCorreo.value) chkCorreo.value = sesion.correo;
    }

    cambiarTipoEntrega();
    seleccionarMetodo('yape');
}

function seleccionarMetodo(metodo) {
    const opciones = document.querySelectorAll('.metodo-opcion');
    for (let i = 0; i < opciones.length; i++) opciones[i].classList.remove('active');

    const radio = document.querySelector(`input[name="metodo_pago"][value="${metodo}"]`);
    if (radio) {
        radio.checked = true;
        radio.closest('.metodo-opcion').classList.add('active');
    }

    const paneles = document.querySelectorAll('.panel-pago-metodo');
    for (let i = 0; i < paneles.length; i++) {
        paneles[i].style.display = 'none';
        const campos = paneles[i].querySelectorAll('[data-req="true"]');
        for (let j = 0; j < campos.length; j++) campos[j].required = false;
    }

    const panelActivo = document.getElementById(`panel-pago-${metodo}`);
    if (panelActivo) {
        panelActivo.style.display = 'block';
        const camposActivos = panelActivo.querySelectorAll('[data-req="true"]');
        for (let j = 0; j < camposActivos.length; j++) camposActivos[j].required = true;
    }
}

function procesarPedido(e) {
    e.preventDefault();

    const carrito = leerStorage('imperium_threads_cart_v1', []);
    if (carrito.length === 0) {
        mostrarNotificacion("Tu carrito está vacío. Agrega prendas para continuar.", "alerta");
        return;
    }

    const nombre = document.getElementById('chk-nombre').value.trim();
    const telefono = document.getElementById('chk-telefono').value.trim();
    const correo = document.getElementById('chk-correo').value.trim();
    const tipoEntrega = document.getElementById('chk-entrega')?.value || 'lima';
    const ciudad = tipoEntrega === 'recojo' ? 'Miraflores, Lima' : document.getElementById('chk-ciudad').value.trim();
    const direccion = tipoEntrega === 'recojo' ? 'Recojo en Showroom (Av. Larco 1050)' : document.getElementById('chk-direccion').value.trim();
    const metodo = document.querySelector('input[name="metodo_pago"]:checked')?.value || 'yape';

    if (!nombre || !telefono || !correo || !direccion || !ciudad) {
        mostrarNotificacion("Por favor completa los campos obligatorios.", "alerta");
        return;
    }

    let detallePago = metodo.toUpperCase();

    if (metodo === 'yape') {
        const operacion = (document.getElementById('yape-operacion')?.value || '').trim();
        if (!/^\d{6,10}$/.test(operacion)) {
            mostrarNotificacion('Ingresa un N° de operación válido de Yape/Plin (6 a 10 dígitos).', 'alerta');
            return;
        }
        detallePago = `YAPE / PLIN (Op. ${operacion})`;
    } else if (metodo === 'tarjeta') {
        const titular = (document.getElementById('pago-titular-tarjeta')?.value || '').trim();
        const numero = (document.getElementById('pago-numero-tarjeta')?.value || '').replace(/\s/g, '');
        const caducidad = document.getElementById('pago-caducidad')?.value || '';
        const cvv = document.getElementById('pago-cvv')?.value || '';

        if (!titular || !/^\d{13,16}$/.test(numero) || !validarLuhn(numero)) {
            mostrarNotificacion('Verifica el titular y el número de tarjeta ingresado.', 'alerta');
            return;
        }
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(caducidad) || !/^\d{3,4}$/.test(cvv)) {
            mostrarNotificacion('Verifica la fecha de vencimiento (MM/AA) y el CVV.', 'alerta');
            return;
        }
        const [mes, anio] = caducidad.split('/').map(Number);
        const ahora = new Date();
        const anioActual = ahora.getFullYear() % 100;
        if (anio < anioActual || (anio === anioActual && mes < ahora.getMonth() + 1)) {
            mostrarNotificacion('La tarjeta ingresada se encuentra vencida.', 'alerta');
            return;
        }
        detallePago = `TARJETA •••• ${numero.slice(-4)}`;
    } else if (metodo === 'transferencia') {
        const banco = document.getElementById('transferencia-banco')?.value || '';
        const titular = (document.getElementById('transferencia-titular')?.value || '').trim();
        const operacion = (document.getElementById('transferencia-operacion')?.value || '').trim();
        const fecha = document.getElementById('transferencia-fecha')?.value || '';
        if (!banco || !titular || !/^\d{5,15}$/.test(operacion) || !fecha) {
            mostrarNotificacion('Completa correctamente todos los datos de la transferencia.', 'alerta');
            return;
        }
        detallePago = `TRANSFERENCIA ${banco} (Op. ${operacion})`;
    } else {
        detallePago = 'CONTRA ENTREGA (Efectivo / POS)';
    }

    const { descuento, cupon, envio, total } = calcularTotales(tipoEntrega);
    if (cupon && cupon.codigo && typeof marcarCuponComoUsado === 'function') {
        marcarCuponComoUsado(cupon.codigo);
    }

    ultimoPedido = {
        orden: 'IT-' + Math.floor(100000 + Math.random() * 900000),
        fecha: new Date().toLocaleDateString('es-PE', {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }),
        cliente: nombre,
        correo,
        telefono,
        ciudad,
        direccion,
        metodo: detallePago,
        cupon: cupon ? `${cupon.codigo} (${cupon.categoria || 'Promo'} -${cupon.porcentaje}%)` : null,
        descuento,
        envio,
        productos: [...carrito],
        total
    };

    // Guarda el pedido en el Historial de Pedidos (visible en cuenta.html)
    const historial = leerStorage(PEDIDOS_KEY, []);
    historial.push(ultimoPedido);
    guardarStorage(PEDIDOS_KEY, historial);

    // Envía notificación del pedido al correo de la tienda en segundo plano (FormSubmit)
    const resumenTexto = ultimoPedido.productos.map(p => `${p.cantidad}x ${p.nombre} (Talla ${p.talla}) - S/ ${(p.precio * p.cantidad).toFixed(2)}`).join(' | ');
    fetch(`https://formsubmit.co/ajax/${encodeURIComponent(TIENDA_CONFIG.correo)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
            _subject: `[NUEVO PEDIDO #${ultimoPedido.orden}] ${nombre} - S/ ${total.toFixed(2)}`,
            _template: 'table',
            _captcha: 'false',
            Orden: ultimoPedido.orden,
            Cliente: nombre,
            Telefono: telefono,
            Correo: correo,
            Entrega: `${direccion} (${ciudad})`,
            Pago: detallePago,
            Productos: resumenTexto,
            Total: `S/ ${total.toFixed(2)}`
        })
    }).catch(() => {});

    // Llena el ticket imprimible
    document.getElementById('tkt-numero-orden').textContent = `ORDEN #${ultimoPedido.orden}`;
    document.getElementById('tkt-fecha').textContent = `Fecha: ${ultimoPedido.fecha}`;
    document.getElementById('tkt-cliente').textContent = ultimoPedido.cliente;
    document.getElementById('tkt-telefono').textContent = ultimoPedido.telefono;
    document.getElementById('tkt-direccion').textContent = `${ultimoPedido.direccion} (${ultimoPedido.ciudad})`;
    document.getElementById('tkt-metodo').textContent = ultimoPedido.metodo;
    document.getElementById('tkt-total').textContent = `${TIENDA_CONFIG.moneda} ${ultimoPedido.total.toFixed(2)}`;

    let listaHtml = '';
    for (let i = 0; i < ultimoPedido.productos.length; i++) {
        const p = ultimoPedido.productos[i];
        listaHtml += `
            <div class="tkt-item-line">
                <span>${p.cantidad}x ${p.nombre} (Talla ${p.talla})</span>
                <strong>${TIENDA_CONFIG.moneda} ${(p.precio * p.cantidad).toFixed(2)}</strong>
            </div>
        `;
    }
    if (ultimoPedido.cupon && ultimoPedido.descuento > 0) {
        listaHtml += `
            <div class="tkt-item-line" style="color:#059669; font-weight:700;">
                <span>Cupón (${ultimoPedido.cupon})</span>
                <strong>- ${TIENDA_CONFIG.moneda} ${ultimoPedido.descuento.toFixed(2)}</strong>
            </div>
        `;
    }
    listaHtml += `
        <div class="tkt-item-line">
            <span>Envío</span>
            <strong>${ultimoPedido.envio === 0 ? 'Gratis' : `${TIENDA_CONFIG.moneda} ${ultimoPedido.envio.toFixed(2)}`}</strong>
        </div>
    `;
    document.getElementById('tkt-productos').innerHTML = listaHtml;

    // Limpia campos sensibles de tarjeta
    ['pago-numero-tarjeta', 'pago-caducidad', 'pago-cvv'].forEach(id => {
        const campo = document.getElementById(id);
        if (campo) campo.value = '';
    });

    document.getElementById('checkout-seccion').style.display = 'none';
    document.getElementById('ticket-seccion').style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });

    guardarStorage(CUPON_KEY, null);
    guardarCarrito([]);
    mostrarNotificacion("¡Pedido confirmado exitosamente!", "exito");
}

function enviarPedidoPorWhatsApp(desdeTicket = false) {
    if (desdeTicket) {
        if (!ultimoPedido) return;
        const msg = `👑 *COMPROBANTE - ${TIENDA_CONFIG.nombre}*%0A🧾 *Orden:* #${ultimoPedido.orden}%0A👤 *Cliente:* ${encodeURIComponent(ultimoPedido.cliente)}%0A💳 *Pago:* ${encodeURIComponent(ultimoPedido.metodo)}%0A💰 *Total:* S/ ${ultimoPedido.total.toFixed(2)}`;
        window.open(`https://wa.me/${TIENDA_CONFIG.telefonoWsp}?text=${msg}`, '_blank');
        return;
    }

    const carrito = leerStorage('imperium_threads_cart_v1', []);
    if (carrito.length === 0) {
        mostrarNotificacion("El carrito está vacío.", "alerta");
        return;
    }

    const nombre = document.getElementById('chk-nombre')?.value.trim() || 'Cliente';
    const tipoEntrega = document.getElementById('chk-entrega')?.value || 'lima';
    const direccion = tipoEntrega === 'recojo' ? 'Recojo en Showroom' : (document.getElementById('chk-direccion')?.value.trim() || 'A coordinar');
    const { total } = calcularTotales(tipoEntrega);

    let mensaje = `👑 *¡NUEVO PEDIDO - ${TIENDA_CONFIG.nombre}!*%0A👤 *Cliente:* ${encodeURIComponent(nombre)}%0A📍 *Entrega:* ${encodeURIComponent(direccion)}%0A`;
    for (let i = 0; i < carrito.length; i++) {
        mensaje += `${i + 1}. ${encodeURIComponent(carrito[i].nombre)} (${carrito[i].talla}) x${carrito[i].cantidad}%0A`;
    }
    mensaje += `💰 *TOTAL:* S/ ${total.toFixed(2)}`;

    window.open(`https://wa.me/${TIENDA_CONFIG.telefonoWsp}?text=${mensaje}`, '_blank');
}
