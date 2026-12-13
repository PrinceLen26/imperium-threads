// ====================================================================
// CONTACTO.JS - FORMULARIO DE CONTACTO EN INDEX3.HTML
// VINCULADO CON:
//   - index3.html -> Formulario #form-contacto y botón #btn-enviar-contacto
// ====================================================================

const CONTACTO_KEY = 'imperium_threads_mensajes_v1';

// Correo real donde llegarán los mensajes de los clientes (cámbialo por tu Gmail/Outlook si deseas recibirlos ahí)
const CORREO_DESTINO = (typeof TIENDA_CONFIG !== 'undefined' && TIENDA_CONFIG.correo)
    ? TIENDA_CONFIG.correo
    : 'sr.evil26@gmail.com';

async function enviarContacto(e) {
    // Evita que la página se recargue al enviar el formulario
    if (e) e.preventDefault();

    // Obtiene los valores de cada caja del formulario usando su id
    const nombre = document.getElementById('nombre').value.trim();
    const correo = document.getElementById('correo').value.trim();
    const telefono = document.getElementById('telefono').value.trim();
    const asunto = document.getElementById('asunto').value;
    const mensaje = document.getElementById('mensaje').value.trim();
    const estado = document.getElementById('contacto-estado');
    const boton = document.getElementById('btn-enviar-contacto');

    // Validación con if: si algún campo obligatorio está vacío, avisa y detiene el envío
    if (nombre === "" || correo === "" || telefono === "" || asunto === "" || mensaje === "") {
        if (estado) {
            estado.textContent = "Por favor completa todos los campos obligatorios.";
            estado.className = "usuario-form-msg error";
        }
        if (typeof mostrarNotificacion === 'function') {
            mostrarNotificacion("Por favor completa los campos obligatorios.", "alerta");
        }
        return;
    }

    // Deshabilita el botón mientras se realiza el envío al correo
    if (boton) {
        boton.disabled = true;
        boton.textContent = "ENVIANDO MENSAJE...";
    }
    if (estado) {
        estado.textContent = "Enviando tu consulta al correo...";
        estado.className = "usuario-form-msg";
    }

    // Guarda un respaldo local en localStorage
    if (typeof leerStorage === 'function' && typeof guardarStorage === 'function') {
        const mensajes = leerStorage(CONTACTO_KEY, []);
        mensajes.push({
            nombre,
            correo,
            telefono,
            asunto,
            mensaje,
            fecha: new Date().toLocaleString('es-PE')
        });
        guardarStorage(CONTACTO_KEY, mensajes);
    }

    try {
        // Envío directo al correo mediante la API AJAX de FormSubmit usando fetch()
        const respuesta = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(CORREO_DESTINO)}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                _subject: `[Imperium Threads] ${asunto} - ${nombre}`,
                _template: 'table',
                _captcha: 'false',
                Nombre: nombre,
                Correo: correo,
                Telefono: telefono,
                Motivo: asunto,
                Mensaje: mensaje
            })
        });

        const data = await respuesta.json();

        if (respuesta.ok && (data.success === 'true' || data.success === true)) {
            if (estado) {
                estado.textContent = `✅ ¡Gracias ${nombre}! Tu mensaje sobre "${asunto}" fue enviado al correo ${CORREO_DESTINO}.`;
                estado.className = "usuario-form-msg exito";
            }
            if (typeof mostrarNotificacion === 'function') {
                mostrarNotificacion(`Mensaje enviado al correo. ¡Gracias, ${nombre}!`, "exito");
            }
            document.getElementById('form-contacto').reset();
        } else {
            throw new Error(data.message || 'No se pudo completar el envío.');
        }
    } catch (error) {
        // Si no hay conexión o el correo aún requiere activación en FormSubmit, informa claramente
        if (estado) {
            estado.textContent = `⚠️ No se pudo conectar con el servidor de correo (${error.message}). Verifica tu conexión o activa ${CORREO_DESTINO} en FormSubmit.`;
            estado.className = "usuario-form-msg error";
        }
        if (typeof mostrarNotificacion === 'function') {
            mostrarNotificacion("Error al enviar el correo. Revisa el aviso en pantalla.", "alerta");
        }
    } finally {
        if (boton) {
            boton.disabled = false;
            boton.textContent = "ENVIAR MENSAJE";
        }
    }
}
