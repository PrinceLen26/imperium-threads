// ====================================================================
// FILTROS.JS - FILTRO POR GÉNERO (HOMBRE/MUJER), NOMBRE Y PRECIO
// VINCULADO CON:
//   - index2.html -> Tabs .genero-tab, #filtro-nombre, #filtro-precio y #filtro-resultado
// ====================================================================

let generoActivo = 'todos';

// Cambia el género seleccionado ('todos', 'hombre' o 'mujer') y actualiza el catálogo
function seleccionarGenero(genero, btn) {
    generoActivo = genero;
    const tabs = document.querySelectorAll('.genero-tab');
    for (let i = 0; i < tabs.length; i++) {
        tabs[i].classList.remove('activo');
    }
    if (btn) btn.classList.add('activo');
    filtrarCatalogo();
}

// Cuenta cuántas tarjetas de ropa quedaron visibles y actualiza el texto en pantalla
function actualizarContadorFiltro() {
    const resultado = document.getElementById('filtro-resultado');
    const tarjetas = document.querySelectorAll('.producto-card');
    if (!resultado || tarjetas.length === 0) return;

    let visibles = 0;
    for (let i = 0; i < tarjetas.length; i++) {
        if (tarjetas[i].style.display !== 'none') visibles++;
    }

    let etiquetaGenero = '';
    if (generoActivo === 'hombre') etiquetaGenero = ' (Sección Hombre)';
    else if (generoActivo === 'mujer') etiquetaGenero = ' (Sección Mujer)';

    resultado.textContent = `Mostrando ${visibles} de ${tarjetas.length} prendas disponibles${etiquetaGenero}.`;
}

// Recorre todas las tarjetas y deja visibles solo las que cumplen género, nombre y precio máximo
function filtrarCatalogo() {
    const texto = document.getElementById('filtro-nombre')?.value.trim().toLowerCase() || "";
    const precioMax = parseFloat(document.getElementById('filtro-precio')?.value);
    const tarjetas = document.querySelectorAll('.producto-card');
    if (tarjetas.length === 0) return;

    for (let i = 0; i < tarjetas.length; i++) {
        const card = tarjetas[i];
        const titulo = (card.dataset.nombre || card.querySelector('h3')?.textContent || '').toLowerCase();
        const precio = parseFloat(card.dataset.precio || 0);
        const genero = (card.dataset.genero || 'todos').toLowerCase();

        const okGenero = (generoActivo === 'todos' || genero === generoActivo);
        const okNombre = (texto === "" || titulo.includes(texto));
        const okPrecio = (isNaN(precioMax) || precioMax <= 0 || precio <= precioMax);

        card.style.display = (okGenero && okNombre && okPrecio) ? '' : 'none';
    }

    // Oculta las secciones de categoría que queden sin prendas visibles
    const secciones = document.querySelectorAll('.categoria');
    for (let i = 0; i < secciones.length; i++) {
        const cardsSeccion = secciones[i].querySelectorAll('.producto-card');
        let algunaVisible = false;
        for (let j = 0; j < cardsSeccion.length; j++) {
            if (cardsSeccion[j].style.display !== 'none') {
                algunaVisible = true;
                break;
            }
        }
        secciones[i].style.display = algunaVisible ? '' : 'none';
    }

    actualizarContadorFiltro();
}

// Borra los campos de búsqueda, vuelve a "Todos" y muestra el catálogo completo
function limpiarFiltrosCatalogo() {
    const inputNombre = document.getElementById('filtro-nombre');
    const inputPrecio = document.getElementById('filtro-precio');
    if (inputNombre) inputNombre.value = '';
    if (inputPrecio) inputPrecio.value = '';

    generoActivo = 'todos';
    const tabs = document.querySelectorAll('.genero-tab');
    for (let i = 0; i < tabs.length; i++) {
        tabs[i].classList.toggle('activo', tabs[i].dataset.genero === 'todos');
    }
    filtrarCatalogo();
}
