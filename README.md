# Imperium Threads — Tienda Virtual de Moda Urbana

Proyecto web de tienda de ropa **Imperium Threads (Urban Muse Collection)** desarrollado en HTML, CSS y JavaScript puro, con cada página y módulo JS separado de forma clara.

## Mapa de Páginas HTML y Scripts Vinculados

| Página HTML | Qué muestra | Scripts `.js` vinculados |
| :--- | :--- | :--- |
| **`index.html`** | Portada, nosotros, galería y suscripción 10% OFF (cupón Bienvenida) | `script.js`, `cupones.js`, `usuarios.js`, `carrito.js`, `suscripcion.js` |
| **`index2.html`** | Catálogo oficial (59 prendas: Polos, Pantalones, Poleras y Casacas) con filtro **Todos / Hombre / Mujer** | `script.js`, `usuarios.js`, `filtros.js`, `carrito.js` |
| **`index3.html`** | Formulario de contacto conectado al correo + 4 canales directos | `script.js`, `usuarios.js`, `carrito.js`, `contacto.js` |
| **`carrito.html`** | Carrito de compras y aplicación de cupones | `script.js`, `usuarios.js`, `cupones.js`, `carrito.js` |
| **`pagos.html`** | Checkout, cupón opcional (3 categorías / 1 solo uso), 4 medios de pago en HTML puro y ticket imprimible | `script.js`, `usuarios.js`, `cupones.js`, `carrito.js`, `pagos.js` |
| **`cuenta.html`** | Iniciar sesión, registrarse (entrega cupón gratis Bienvenida), y perfil de cliente | `script.js`, `cupones.js`, `usuarios.js`, `carrito.js` |

## Qué hace cada archivo JavaScript
- **`script.js`**: Configuración general (`TIENDA_CONFIG`), `localStorage`, carruseles, notificaciones toast e inicialización.
- **`usuarios.js`**: Registro, login, modo `prompt/while`, vista de perfil y cierre de sesión.
- **`filtros.js`**: Filtro por género (`Hombre` / `Mujer` / `Todos`), buscador por nombre y precio máximo.
- **`carrito.js`**: Añadir prendas, modificar cantidades, eliminar, vaciar y calcular totales.
- **`cupones.js`**: 3 categorías de cupones (`Bienvenida`: `NUEVO10` / `BIENVENIDO-XXX` 10%, `Temporada`: `URBANO15` 15% desde S/ 100, `VIP`: `VIP20` 20% registrados desde S/ 150) con bloqueo de **1 solo uso** en `localStorage`.
- **`pagos.js`**: Formulario de checkout, validación de 4 medios de pago, bloqueo del cupón al pagar y generación del ticket.
- **`contacto.js`**: Validación del formulario de contacto y envío directo al correo con `fetch()` + FormSubmit.
- **`suscripcion.js`**: Entrega cupón único de Bienvenida (`10% OFF`, 1 solo uso) al suscribirse en `index.html`.

## Cómo colaborar (para el equipo)
1. Clonar el repositorio:
   ```bash
   git clone https://github.com/PrinceLen26/imperium-threads.git
   ```
2. Antes de editar, traer los últimos cambios:
   ```bash
   git pull origin main
   ```
3. Guardar y subir tus cambios:
   ```bash
   git add .
   git commit -m "Descripción breve del cambio"
   git push origin main
   ```
