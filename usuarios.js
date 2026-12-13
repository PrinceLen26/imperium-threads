// ====================================================================
// USUARIOS.JS - REGISTRO, INGRESO Y PERFIL DE CLIENTE
// VINCULADO CON:
//   - cuenta.html  -> Formularios #form-login, #form-registro y perfil
//   - Todas las páginas -> Botón #btn-usuario-nav del encabezado
// ¿Para qué sirve?
// Administra las cuentas de usuario de la tienda usando arreglos,
// funciones (function), condiciones (if/else), bucles (for y while)
// y almacenamiento en localStorage para recordar sesiones y registros.
// ====================================================================

// Arreglo con cuentas iniciales de prueba listas para ingresar
const USUARIOS_BASE = [
    { nombre: "Ana Pérez", usuario: "ana", correo: "ana@correo.com", clave: "1234" },
    { nombre: "Carlos Gómez", usuario: "carlos", correo: "carlos@correo.com", clave: "abcd" }
];

// Nombres de las claves donde se guardan los usuarios y la sesión en localStorage
const USERS_KEY = 'imperium_threads_usuarios_v1';
const SESSION_KEY = 'imperium_threads_sesion_v1';

// Límite máximo de intentos fallidos al iniciar sesión
const MAX_INTENTOS = 3;
let intentosFallidos = 0;

// Obtiene todos los usuarios: junta los de USUARIOS_BASE con los registrados en localStorage
function obtenerUsuarios() {
    const lista = leerStorage(USERS_KEY, []);

    // Bucle for: revisa cada usuario base y lo agrega solo si todavía no está en la lista
    for (let i = 0; i < USUARIOS_BASE.length; i++) {
        let existe = false;
        for (let j = 0; j < lista.length; j++) {
            if (lista[j].usuario === USUARIOS_BASE[i].usuario) {
                existe = true;
                break;
            }
        }
        if (!existe) lista.push(USUARIOS_BASE[i]);
    }
    return lista;
}

// Cambia el botón "Ingresar" del encabezado por "Hola, [Nombre]" cuando hay sesión activa
function actualizarUIUsuario() {
    const sesion = leerStorage(SESSION_KEY, null);
    const btnNav = document.getElementById('btn-usuario-nav');
    const textoNav = document.getElementById('nav-usuario-texto');

    if (btnNav && textoNav) {
        if (sesion) {
            textoNav.textContent = `Hola, ${sesion.nombre.split(' ')[0]}`;
            btnNav.classList.add('logueado');
        } else {
            textoNav.textContent = 'Ingresar';
            btnNav.classList.remove('logueado');
        }
    }
}

// Actualiza la vista dentro de cuenta.html (muestra login/registro o el perfil del cliente)
function renderizarVistaCuenta() {
    const authVista = document.getElementById('usuario-auth-vista');
    const perfilVista = document.getElementById('usuario-perfil-vista');
    const titulo = document.getElementById('usuario-modal-titulo');
    if (!authVista || !perfilVista) return;

    const sesion = leerStorage(SESSION_KEY, null);

    if (sesion) {
        authVista.style.display = 'none';
        perfilVista.style.display = 'flex';
        if (titulo) titulo.textContent = 'Mi Perfil';
        document.getElementById('perfil-saludo').textContent = `¡Hola, ${sesion.nombre}!`;
        document.getElementById('perfil-usuario-info').textContent = `Usuario: @${sesion.usuario} | Correo: ${sesion.correo}`;

        // Muestra el cupón gratuito de bienvenida (si se le asignó al registrarse) y su estado (disponible o usado)
        const boxBienvenida = document.getElementById('perfil-cupon-bienvenida');
        if (boxBienvenida) {
            if (sesion.cuponBienvenida) {
                const usado = (typeof estaCuponUsado === 'function') && estaCuponUsado(sesion.cuponBienvenida);
                boxBienvenida.style.display = 'block';
                boxBienvenida.innerHTML = usado
                    ? `🎁 Cupón de Bienvenida (<strong>${sesion.cuponBienvenida}</strong>): <span style="color:#F87171;">Ya utilizado</span>`
                    : `🎁 Tu cupón gratis de <strong>Bienvenida (10% OFF, 1 solo uso)</strong>: <strong>${sesion.cuponBienvenida}</strong>`;
            } else {
                boxBienvenida.style.display = 'none';
            }
        }

        // Muestra el historial de pedidos recientes guardados en localStorage
        const histBox = document.getElementById('perfil-historial-pedidos');
        if (histBox) {
            const pedidos = leerStorage('imperium_threads_pedidos_v1', []);
            if (pedidos.length === 0) {
                histBox.innerHTML = '<p style="color:var(--gris); font-size:12px;">Aún no tienes pedidos registrados.</p>';
            } else {
                let html = '';
                for (let i = pedidos.length - 1; i >= 0; i--) {
                    const p = pedidos[i];
                    html += `
                        <div class="historial-pedido-item">
                            <div>
                                <strong>#${p.orden}</strong>
                                <small>${p.fecha} · ${p.metodo}</small>
                            </div>
                            <span class="texto-morado" style="font-weight:800;">${TIENDA_CONFIG.moneda} ${Number(p.total).toFixed(2)}</span>
                        </div>
                    `;
                }
                histBox.innerHTML = html;
            }
        }
    } else {
        authVista.style.display = 'block';
        perfilVista.style.display = 'none';
        if (titulo) titulo.textContent = 'Acceso de Cliente';
    }
}

// Abre la página dedicada cuenta.html (o actualiza la vista si ya estamos en cuenta.html)
function abrirModalUsuario() {
    if (!document.getElementById('usuario-auth-vista')) {
        window.location.href = 'cuenta.html';
        return;
    }
    renderizarVistaCuenta();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Cambia entre la pestaña "Iniciar Sesión" y la pestaña "Registrarse"
function cambiarTabUsuario(tab) {
    const esRegistro = (tab === 'registro');
    document.getElementById('form-login').style.display = esRegistro ? 'none' : 'flex';
    document.getElementById('form-registro').style.display = esRegistro ? 'flex' : 'none';
    document.getElementById('tab-btn-login').classList.toggle('activo', !esRegistro);
    document.getElementById('tab-btn-registro').classList.toggle('activo', esRegistro);
}

// Registra un usuario nuevo y lo guarda en localStorage para que pueda volver a entrar
function registrarUsuario(e) {
    e.preventDefault();

    const nombre = document.getElementById('reg-nombre').value.trim();
    const usuario = document.getElementById('reg-usuario').value.trim().toLowerCase();
    const correo = document.getElementById('reg-correo').value.trim().toLowerCase();
    const clave = document.getElementById('reg-clave').value;
    const clave2 = document.getElementById('reg-clave2').value;
    const msg = document.getElementById('registro-mensaje');

    // Validaciones con if / else if: campos vacíos, tamaño de clave y confirmación
    if (!nombre || !usuario || !correo || !clave || !clave2) {
        msg.textContent = "Completa todos los campos obligatorios.";
        msg.className = "usuario-form-msg error";
        return;
    } else if (clave.length < 4) {
        msg.textContent = "La contraseña debe tener al menos 4 caracteres.";
        msg.className = "usuario-form-msg error";
        return;
    } else if (clave !== clave2) {
        msg.textContent = "Las contraseñas no coinciden.";
        msg.className = "usuario-form-msg error";
        return;
    }

    // Bucle for: verifica que no exista ya otro usuario con ese mismo nombre de usuario o correo
    const lista = obtenerUsuarios();
    for (let i = 0; i < lista.length; i++) {
        if (lista[i].usuario === usuario || lista[i].correo === correo) {
            msg.textContent = "Ese usuario o correo ya existe.";
            msg.className = "usuario-form-msg error";
            return;
        }
    }

    // Genera un cupón gratuito de Bienvenida (10% OFF, 1 solo uso) para el nuevo usuario
    const cuponBienvenida = (typeof generarCuponBienvenida === 'function')
        ? generarCuponBienvenida(usuario)
        : 'NUEVO10';

    // Crea el objeto del nuevo cliente, lo guarda en la lista y abre su sesión automáticamente
    const nuevo = { nombre, usuario, correo, clave, cuponBienvenida };
    lista.push(nuevo);
    guardarStorage(USERS_KEY, lista);
    guardarStorage(SESSION_KEY, nuevo);

    actualizarUIUsuario();
    document.getElementById('form-registro').reset();
    renderizarVistaCuenta();
    mostrarNotificacion(`¡Bienvenido ${nombre}! Tu cupón gratis de 1 uso es: ${cuponBienvenida} (10% OFF)`, "exito");
}

// Valida el inicio de sesión desde el formulario (for + if/else + límite de 3 intentos)
function iniciarSesionUsuario(e) {
    e.preventDefault();
    const msg = document.getElementById('login-mensaje');

    // Si ya alcanzó los 3 fallos, bloquea nuevos intentos
    if (intentosFallidos >= MAX_INTENTOS) {
        msg.textContent = "Acceso bloqueado: superaste los 3 intentos.";
        msg.className = "usuario-form-msg error";
        return;
    }

    const dato = document.getElementById('login-usuario').value.trim().toLowerCase();
    const clave = document.getElementById('login-clave').value;
    const lista = obtenerUsuarios();
    let encontrado = null;

    // Bucle for: recorre toda la lista buscando coincidencia de usuario/correo y contraseña
    for (let i = 0; i < lista.length; i++) {
        if ((lista[i].usuario === dato || lista[i].correo === dato) && lista[i].clave === clave) {
            encontrado = lista[i];
            break;
        }
    }

    // Si encontró al usuario, inicia sesión; si no, descuenta 1 intento
    if (encontrado !== null) {
        intentosFallidos = 0;
        guardarStorage(SESSION_KEY, encontrado);
        actualizarUIUsuario();
        msg.textContent = "";
        document.getElementById('form-login').reset();
        renderizarVistaCuenta();
        mostrarNotificacion(`¡Hola de nuevo, ${encontrado.nombre}!`, "exito");
    } else {
        intentosFallidos++;
        const quedan = MAX_INTENTOS - intentosFallidos;
        msg.textContent = quedan > 0
            ? `Datos incorrectos. Te quedan ${quedan} intento(s).`
            : "Acceso bloqueado: superaste los 3 intentos permitidos.";
        msg.className = "usuario-form-msg error";
    }
}

// Alternativa clásica de acceso con ventanas prompt() usando bucle while (máximo 3 intentos)
function ingresarConPrompt() {
    const lista = obtenerUsuarios();
    let intentos = 0;
    let acceso = false;

    // Bucle while: se repite mientras tenga menos de 3 intentos y no haya logrado ingresar
    while (intentos < MAX_INTENTOS && !acceso) {
        const user = prompt(`Intento ${intentos + 1} de ${MAX_INTENTOS}\nIngresa tu usuario o correo (ej. ana):`);
        if (user === null) break;

        const pass = prompt("Ingresa tu contraseña:");
        if (pass === null) break;

        const dato = user.trim().toLowerCase();
        let valido = null;

        for (let i = 0; i < lista.length; i++) {
            if ((lista[i].usuario === dato || lista[i].correo === dato) && lista[i].clave === pass) {
                valido = lista[i];
                break;
            }
        }

        if (valido !== null) {
            acceso = true;
            guardarStorage(SESSION_KEY, valido);
            actualizarUIUsuario();
            alert(`¡Bienvenido a Imperium Threads, ${valido.nombre}!`);
            renderizarVistaCuenta();
        } else {
            intentos++;
            const quedan = MAX_INTENTOS - intentos;
            alert(quedan > 0 ? `Incorrecto. Te quedan ${quedan} intento(s).` : "Superaste los 3 intentos.");
        }
    }
}

// Cierra la sesión activa y retira el cupón VIP20 si estaba aplicado
function cerrarSesionUsuario() {
    guardarStorage(SESSION_KEY, null);
    const cupon = leerStorage('imperium_threads_cupon_v1', null);
    if (cupon && cupon.codigo === 'VIP20') {
        guardarStorage('imperium_threads_cupon_v1', null);
        if (typeof renderizarCarrito === 'function') renderizarCarrito();
    }
    actualizarUIUsuario();
    renderizarVistaCuenta();
    mostrarNotificacion("Sesión cerrada correctamente.", "info");
}
