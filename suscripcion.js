// ====================================================================
// SUSCRIPCION.JS - SUSCRIPCIÓN CON CUPÓN DE BIENVENIDA (10% OFF)
// VINCULADO CON:
//   - index.html -> Formulario #form-suscripcion, #correo-suscripcion y #mensaje-suscripcion
//   - cupones.js -> generarCuponBienvenida() y estaCuponUsado()
// ====================================================================

const SUSCRIPTORES_KEY = 'imperium_threads_suscriptores_v1';

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('form-suscripcion');
    if (!form) return;

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        const inputCorreo = document.getElementById('correo-suscripcion');
        const mensajeBox = document.getElementById('mensaje-suscripcion');
        const correo = (inputCorreo?.value || '').trim().toLowerCase();

        if (correo === '' || !correo.includes('@')) {
            if (mensajeBox) mensajeBox.textContent = 'Ingresa un correo electrónico válido.';
            return;
        }

        // Bucle for: verifica si ese correo ya recibió su cupón de bienvenida antes
        const suscriptores = leerStorage(SUSCRIPTORES_KEY, []);
        let existente = null;
        for (let i = 0; i < suscriptores.length; i++) {
            if (suscriptores[i].correo === correo) {
                existente = suscriptores[i];
                break;
            }
        }

        if (existente !== null) {
            const yaUsado = (typeof estaCuponUsado === 'function') && estaCuponUsado(existente.cupon);
            if (mensajeBox) {
                mensajeBox.innerHTML = yaUsado
                    ? `Este correo ya usó su cupón de bienvenida (<strong>${existente.cupon}</strong>).`
                    : `Ya estás suscrito. Tu cupón gratis de 1 solo uso es: <strong>${existente.cupon}</strong> (10% OFF).`;
            }
            if (typeof mostrarNotificacion === 'function') {
                mostrarNotificacion('Este correo ya tiene un cupón asignado.', 'info');
            }
            return;
        }

        // Genera un cupón único de categoría "Bienvenida" (10% OFF, 1 solo uso)
        const codigo = (typeof generarCuponBienvenida === 'function')
            ? generarCuponBienvenida(correo)
            : 'NUEVO10';

        suscriptores.push({ correo, cupon: codigo, fecha: new Date().toLocaleDateString('es-PE') });
        guardarStorage(SUSCRIPTORES_KEY, suscriptores);

        if (mensajeBox) {
            mensajeBox.innerHTML = `🎉 ¡Gracias por suscribirte! Tu cupón gratis de Bienvenida (1 solo uso) es: <strong>${codigo}</strong> — úsalo al finalizar tu compra.`;
        }
        if (typeof mostrarNotificacion === 'function') {
            mostrarNotificacion(`¡Cupón ${codigo} (10% OFF) generado para tu primera compra!`, 'exito');
        }
        form.reset();
    });
});
