/**
 * ====================================================================
 * SCRIPT.JS - NÚCLEO PRINCIPAL DE LA TIENDA IMPERIUM THREADS
 * VINCULADO CON:
 *   - Todas las páginas (index.html, index2.html, index3.html, carrito.html, cuenta.html)
 * ¿Para qué sirve?
 * Guarda los datos generales de la tienda, helpers de localStorage,
 * control de modales (checkout/ticket en carrito.html), notificaciones
 * toast, carruseles e inicialización automática de cada página.
 * ====================================================================
 */

// Objeto con la información principal de la tienda (se reutiliza en WhatsApp, pagos y ticket)
const TIENDA_CONFIG = {
    nombre: "IMPERIUM THREADS",
    subtitulo: "Urban Muse Collection",
    telefono: "+51 994 290 169",
    telefonoWsp: "51994290169",
    correo: "sr.evil26@gmail.com",
    moneda: "S/",
    envioLima: 10.00,
    envioGratisDesde: 150.00,
    envioProvincia: 18.00,
    cuentas: {
        yapePlin: { numero: "994 290 169", titular: "Diego Alonso Sarria Alarcón" },
        bcp: {
            cuenta: "191-94827103-0-12",
            cci: "002-191-009482710301-24",
            titular: "IMPERIUM THREADS SAC"
        }
    }
};

// Lee datos guardados en localStorage y los convierte de texto JSON a objeto/arreglo de JS
function leerStorage(clave, defecto) {
    try {
        const dato = localStorage.getItem(clave);
        // Si existe el dato guardado lo convierte con JSON.parse; si no, devuelve el valor por defecto
        return dato ? JSON.parse(dato) : defecto;
    } catch (e) {
        return defecto;
    }
}

// Guarda cualquier dato en localStorage convirtiéndolo a texto JSON (o lo borra si valor es null)
function guardarStorage(clave, valor) {
    try {
        if (valor === null) {
            localStorage.removeItem(clave);
        } else {
            localStorage.setItem(clave, JSON.stringify(valor));
        }
    } catch (e) {
        console.error("Error al guardar en localStorage:", e);
    }
}

// Crea solo el fondo oscuro (overlay) y el contenedor de avisos toast si no existen
function asegurarElementosUI() {
    if (!document.getElementById('tienda-overlay')) {
        const overlay = document.createElement('div');
        overlay.id = 'tienda-overlay';
        overlay.className = 'tienda-overlay';
        overlay.onclick = cerrarTodo;
        document.body.appendChild(overlay);
    }
    if (!document.getElementById('toast-contenedor')) {
        const toastBox = document.createElement('div');
        toastBox.id = 'toast-contenedor';
        toastBox.className = 'toast-contenedor';
        document.body.appendChild(toastBox);
    }
}

// Abre o cierra cualquier ventana/panel según su id (true = abrir, false = cerrar)
function alternarModal(id, abrir) {
    if (abrir) asegurarElementosUI();
    const elemento = document.getElementById(id);
    const overlay = document.getElementById('tienda-overlay');

    if (elemento) {
        elemento.classList.toggle('activo', abrir);
    }
    if (overlay) {
        overlay.classList.toggle('activo', abrir);
    }
    document.body.style.overflow = abrir ? 'hidden' : '';
}

// Cierra las ventanas emergentes de checkout/ticket en carrito.html
function cerrarTodo() {
    const ids = ['checkout-modal', 'exito-modal'];
    for (let i = 0; i < ids.length; i++) {
        const el = document.getElementById(ids[i]);
        if (el) el.classList.remove('activo');
    }
    const overlay = document.getElementById('tienda-overlay');
    if (overlay) overlay.classList.remove('activo');
    document.body.style.overflow = '';
}

// Muestra un aviso flotante temporal en la esquina superior derecha ("exito", "alerta" o "info")
function mostrarNotificacion(mensaje, tipo = "info") {
    if (typeof asegurarElementosUI === 'function') asegurarElementosUI();
    const contenedor = document.getElementById('toast-contenedor');
    if (!contenedor) return;

    // Elige el ícono según el tipo de mensaje usando if / else if
    let icono = "ℹ️";
    if (tipo === "exito") icono = "✓";
    else if (tipo === "alerta") icono = "⚠️";

    const toast = document.createElement('div');
    toast.className = `toast toast-${tipo}`;
    toast.innerHTML = `<span class="toast-icono">${icono}</span><span class="toast-mensaje">${mensaje}</span>`;
    contenedor.appendChild(toast);

    // Hace aparecer la notificación y la elimina automáticamente después de 3 segundos
    setTimeout(() => toast.classList.add('visible'), 10);
    setTimeout(() => {
        toast.classList.remove('visible');
        setTimeout(() => toast.remove(), 350);
    }, 3000);
}

// Copia un dato al portapapeles (ej. número Yape o cuenta BCP) y muestra aviso
function copiarTexto(texto, etiqueta) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).then(() => {
            mostrarNotificacion(`${etiqueta || 'Dato'} copiado: ${texto}`, "exito");
        }).catch(() => {
            mostrarNotificacion(`Copia manualmente: ${texto}`, "info");
        });
    } else {
        mostrarNotificacion(`Copia manualmente: ${texto}`, "info");
    }
}

// Desplaza horizontalmente las galerías de fotos y productos (-1 izquierda, 1 derecha)
function moverCarrusel(id, direccion) {
    const carrusel = document.getElementById(id);
    if (carrusel) carrusel.scrollBy({ left: direccion * 330, behavior: "smooth" });
}

// Reutiliza moverCarrusel para las flechas de categorías en index2.html
function desplazar(id, direccion) {
    moverCarrusel(id, direccion);
}

// Se ejecuta automáticamente apenas termina de cargar el HTML de cada página
document.addEventListener('DOMContentLoaded', () => {
    // Crea las ventanas emergentes en el DOM y actualiza el número del carrito
    if (typeof asegurarElementosUI === 'function') asegurarElementosUI();
    if (typeof actualizarBadgeCarrito === 'function') actualizarBadgeCarrito();

    // Busca todas las tarjetas de ropa en index2.html y les agrega tallas y botones de compra
    const tarjetas = document.querySelectorAll('.producto-card');
    for (let i = 0; i < tarjetas.length; i++) {
        const card = tarjetas[i];
        if (card.querySelector('.card-acciones-tienda')) continue;

        // Lee el nombre, precio e imagen desde el HTML de cada tarjeta
        const info = card.querySelector('.producto-info');
        const titulo = info ? info.querySelector('h3')?.textContent.trim() : `Producto ${i + 1}`;
        const precioTxt = info ? info.querySelector('span')?.textContent.trim() : 'S/ 0.00';
        const precio = parseFloat(precioTxt.replace(/[^0-9.]/g, '')) || 59.90;

        // Guarda esos datos en atributos data-* para usarlos en el carrito y en el filtro
        card.dataset.id = card.dataset.id || `prod-${i + 1}`;
        card.dataset.nombre = titulo;
        card.dataset.precio = precio.toString();
        card.dataset.imagen = card.querySelector('img')?.src || '';

        // Muestra una etiqueta visual discreta de género (Hombre / Mujer) si la tarjeta tiene data-genero
        if (card.dataset.genero && !card.querySelector('.genero-badge')) {
            const badge = document.createElement('span');
            badge.className = `genero-badge genero-${card.dataset.genero}`;
            badge.textContent = card.dataset.genero === 'mujer' ? 'Mujer' : 'Hombre';
            card.appendChild(badge);
        }

        // Inserta los botones de talla (S, M, L, XL) y los botones Añadir / Comprar
        const acciones = document.createElement('div');
        acciones.className = 'card-acciones-tienda';
        acciones.innerHTML = `
            <div class="selector-talla">
                <span>Talla:</span>
                <div class="tallas-badges">
                    <button type="button" class="talla-btn" onclick="seleccionarTallaCard(this)">S</button>
                    <button type="button" class="talla-btn activa" onclick="seleccionarTallaCard(this)">M</button>
                    <button type="button" class="talla-btn" onclick="seleccionarTallaCard(this)">L</button>
                    <button type="button" class="talla-btn" onclick="seleccionarTallaCard(this)">XL</button>
                </div>
            </div>
            <div class="botones-compra-grid">
                <button type="button" class="btn-comprar-card btn-add-cart" onclick="comprarProducto(this, false)">🛒 Añadir</button>
                <button type="button" class="btn-comprar-card btn-buy-now" onclick="comprarProducto(this, true)">⚡ Comprar</button>
            </div>
        `;
        card.appendChild(acciones);
    }

    // Crea el botón hamburguesa (☰) para abrir el menú en pantallas de celular
    const nav = document.querySelector('.nav-menu');
    if (nav && !document.querySelector('.btn-menu-movil')) {
        const btnMenu = document.createElement('button');
        btnMenu.className = 'btn-menu-movil';
        btnMenu.innerHTML = '☰';
        btnMenu.setAttribute('aria-label', 'Menú');
        btnMenu.onclick = () => {
            nav.classList.toggle('nav-menu-abierto');
            btnMenu.innerHTML = nav.classList.contains('nav-menu-abierto') ? '✕' : '☰';
        };
        nav.parentNode.insertBefore(btnMenu, nav);
    }

    // Inicializa cada página según los elementos HTML que existan en ella
    if (typeof actualizarUIUsuario === 'function') actualizarUIUsuario();
    if (typeof renderizarVistaCuenta === 'function') renderizarVistaCuenta();
    if (typeof actualizarContadorFiltro === 'function') actualizarContadorFiltro();
    if (document.getElementById('carrito-items-contenedor') && typeof renderizarCarrito === 'function') {
        renderizarCarrito();
    }
    if (document.getElementById('checkout-items-resumen') && typeof cargarCheckout === 'function') {
        cargarCheckout();
    }
});
