// ====================================================================
// CUPONES.JS - SISTEMA DE CUPONES (3 CATEGORÍAS Y 1 SOLO USO)
// VINCULADO CON:
//   - carrito.html -> Campo #input-cupon y botón aplicarCupon()
//   - pagos.html   -> Campo opcional #input-cupon-pago y bloqueo al pagar
//   - cuenta.html  -> Entrega cupón gratis de Bienvenida al registrarse
//   - index.html   -> Entrega cupón gratis de Bienvenida al suscribirse
// ====================================================================

// Claves en localStorage
const CUPON_KEY = 'imperium_threads_cupon_v1';
const CUPONES_GENERADOS_KEY = 'imperium_threads_cupones_generados_v1';
const CUPONES_USADOS_KEY = 'imperium_threads_cupones_usados_v1';

// Arreglo base con las 3 CATEGORÍAS de cupones (todos de 1 solo uso)
const CUPONES_DISPONIBLES = [
    {
        codigo: "NUEVO10",
        categoria: "Bienvenida",
        porcentaje: 10,
        minimo: 0,
        soloRegistrados: false,
        unSoloUso: true
    },
    {
        codigo: "URBANO15",
        categoria: "Temporada",
        porcentaje: 15,
        minimo: 100,
        soloRegistrados: false,
        unSoloUso: true
    },
    {
        codigo: "VIP20",
        categoria: "VIP",
        porcentaje: 20,
        minimo: 150,
        soloRegistrados: true,
        unSoloUso: true
    }
];

// Une los cupones fijos del arreglo con los cupones de Bienvenida generados para nuevos usuarios
function obtenerTodosLosCupones() {
    const lista = [];
    for (let i = 0; i < CUPONES_DISPONIBLES.length; i++) {
        lista.push(CUPONES_DISPONIBLES[i]);
    }
    const generados = leerStorage(CUPONES_GENERADOS_KEY, []);
    for (let i = 0; i < generados.length; i++) {
        lista.push(generados[i]);
    }
    return lista;
}

// Revisa con un bucle for si el cupón ya fue utilizado anteriormente
function estaCuponUsado(codigo) {
    const usados = leerStorage(CUPONES_USADOS_KEY, []);
    const buscado = (codigo || '').trim().toUpperCase();
    for (let i = 0; i < usados.length; i++) {
        if (usados[i] === buscado) {
            return true;
        }
    }
    return false;
}

// Marca un cupón como usado en localStorage al finalizar una compra (bloqueo de 1 solo uso)
function marcarCuponComoUsado(codigo) {
    if (!codigo) return;
    const cod = codigo.trim().toUpperCase();
    const usados = leerStorage(CUPONES_USADOS_KEY, []);
    if (!estaCuponUsado(cod)) {
        usados.push(cod);
        guardarStorage(CUPONES_USADOS_KEY, usados);
    }
}

// Genera un cupón único gratuito de categoría "Bienvenida" (10% OFF, 1 solo uso) para nuevos usuarios
function generarCuponBienvenida(dueno) {
    const numero = Math.floor(100 + Math.random() * 900);
    const codigo = `BIENVENIDO-${numero}`;
    const generados = leerStorage(CUPONES_GENERADOS_KEY, []);

    const nuevoCupon = {
        codigo: codigo,
        categoria: "Bienvenida",
        porcentaje: 10,
        minimo: 0,
        soloRegistrados: false,
        unSoloUso: true,
        dueno: dueno || 'nuevo_usuario'
    };

    generados.push(nuevoCupon);
    guardarStorage(CUPONES_GENERADOS_KEY, generados);
    return codigo;
}

// Refresca los totales en carrito.html o pagos.html según la página actual
function actualizarVistasConCupon() {
    if (typeof renderizarCarrito === 'function' && document.getElementById('carrito-items-contenedor')) {
        renderizarCarrito();
    }
    if (typeof actualizarResumenCheckout === 'function' && document.getElementById('checkout-items-resumen')) {
        actualizarResumenCheckout();
    }
}

// Quita el cupón aplicado actualmente (opcional para el cliente)
function quitarCupon() {
    guardarStorage(CUPON_KEY, null);
    const inp1 = document.getElementById('input-cupon');
    const inp2 = document.getElementById('input-cupon-pago');
    if (inp1) inp1.value = '';
    if (inp2) inp2.value = '';
    actualizarVistasConCupon();
    if (typeof mostrarNotificacion === 'function') {
        mostrarNotificacion("Cupón retirado.", "info");
    }
}

// Valida el código ingresado (categoría, mínimo, registro y 1 solo uso) y aplica el descuento
function aplicarCupon(inputId = 'input-cupon') {
    const input = document.getElementById(inputId);
    if (!input) return;

    const codigo = input.value.trim().toUpperCase();
    if (codigo === "") {
        mostrarNotificacion("Escribe un código de cupón (ej. NUEVO10, URBANO15 o VIP20).", "alerta");
        return;
    }

    // Bucle for: busca el código en el arreglo completo de cupones
    const lista = obtenerTodosLosCupones();
    let encontrado = null;
    for (let i = 0; i < lista.length; i++) {
        if (lista[i].codigo === codigo) {
            encontrado = lista[i];
            break;
        }
    }

    const sesion = leerStorage('imperium_threads_sesion_v1', null);
    const { subtotal } = (typeof calcularTotales === 'function') ? calcularTotales() : { subtotal: 0 };

    // Validaciones con if / else if / else (existencia, 1 solo uso, sesión VIP y compra mínima)
    if (encontrado === null) {
        mostrarNotificacion("Cupón no válido. Revisa el código e inténtalo nuevamente.", "alerta");
    } else if (encontrado.unSoloUso && estaCuponUsado(encontrado.codigo)) {
        mostrarNotificacion(`El cupón ${encontrado.codigo} ya fue utilizado (válido solo 1 vez).`, "alerta");
    } else if (encontrado.soloRegistrados && sesion === null) {
        mostrarNotificacion(`El cupón ${encontrado.codigo} (Categoría ${encontrado.categoria}) es solo para usuarios registrados.`, "alerta");
    } else if (encontrado.minimo > 0 && subtotal < encontrado.minimo) {
        mostrarNotificacion(`El cupón ${encontrado.codigo} (Categoría ${encontrado.categoria}) requiere una compra mínima de S/ ${encontrado.minimo.toFixed(2)}.`, "alerta");
    } else {
        guardarStorage(CUPON_KEY, encontrado);
        actualizarVistasConCupon();
        mostrarNotificacion(`¡Cupón ${encontrado.codigo} aplicado (${encontrado.categoria} - ${encontrado.porcentaje}% OFF)!`, "exito");
    }
}
