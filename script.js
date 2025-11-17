// Variable Global para almacenar los datos de los vehículos
let vehiclesData = [];
// Variable Global para almacenar los ítems del carrito
let cart = [];

// Constantes del DOM
const SEARCH_API_URL = 'https://raw.githubusercontent.com/JUANCITOPENA/Pagina_Vehiculos_Ventas/refs/heads/main/vehiculos.json';
const productsContainer = document.getElementById('productsContainer');
const loadingSpinner = document.getElementById('loadingSpinner');
const searchInput = document.getElementById('searchInput');
const cartCountSpan = document.getElementById('cartCount');
const cartItemsContainer = document.getElementById('cartItems');
const cartTotalSpan = document.getElementById('cartTotal');
const checkoutBtn = document.getElementById('checkoutBtn');
const paymentTotalDisplay = document.getElementById('paymentTotalDisplay');
const processPaymentBtn = document.getElementById('processPaymentBtn');
const emptyCartMessage = document.getElementById('emptyCartMessage');
const quantityModalBody = document.getElementById('quantityModalBody');

// Instancias de Modales de Bootstrap
let quantityModalInstance;
let cartModalInstance;
let paymentModalInstance;

/**
 * 🛠️ Inicialización de la Aplicación
 */
document.addEventListener('DOMContentLoaded', () => {
    // Inicializar instancias de modales
    quantityModalInstance = new bootstrap.Modal(document.getElementById('quantityModal'));
    cartModalInstance = new bootstrap.Modal(document.getElementById('cartModal'));
    paymentModalInstance = new bootstrap.Modal(document.getElementById('paymentModal'));

    // Cargar vehículos al inicio
    loadVehicles();

    // Event Listener para el filtrado de búsqueda
    searchInput.addEventListener('input', filterVehicles);
    
    // Event Listener para el botón de pago (simulación)
    processPaymentBtn.addEventListener('click', processPayment);

    // Event Delegation para "Ver Detalles" / "Añadir al Carrito"
    // Este oyente único maneja todos los clics en las tarjetas de productos.
    productsContainer.addEventListener('click', handleProductActions);
});

/**
 * 1. ⚙️ Carga de Datos (Fetch API con async/await)
 */
async function loadVehicles() {
    loadingSpinner.style.display = 'flex'; // Mostrar Spinner
    productsContainer.innerHTML = ''; 
    
    try {
        const response = await fetch(SEARCH_API_URL);
        if (!response.ok) {
            throw new Error(`Error de red: ${response.status}`);
        }
        vehiclesData = await response.json();
        
        displayVehicles(vehiclesData);
        
    } catch (error) {
        console.error('Error al cargar los vehículos:', error);
        productsContainer.innerHTML = `
            <div class="col-12 alert alert-danger" role="alert">
                <i class="fas fa-exclamation-triangle me-2"></i> Error al cargar los datos.
            </div>
        `;
    } finally {
        loadingSpinner.style.display = 'none'; // Ocultar Spinner
    }
}

/**
 * 2. 🖼️ Visualización de Vehículos (Renderizado de Tarjetas)
 */
function displayVehicles(vehicles) {
    productsContainer.innerHTML = ''; 
    
    if (vehicles.length === 0) {
        productsContainer.innerHTML = `
            <div class="col-12 alert alert-info text-center" role="alert">
                <i class="fas fa-search me-2"></i> No se encontraron vehículos que coincidan con tu búsqueda.
            </div>
        `;
        return;
    }

    vehicles.forEach(vehicle => {
        const formattedPrice = vehicle.precio_venta.toLocaleString('es-DO', { style: 'currency', currency: 'USD' });
        const cleanType = vehicle.tipo.replace(/[\uD800-\uDBFF\uDC00-\uDFFF\uFE00-\uFE0F]/g, '');

        const cardHTML = `
            <div class="col-xl-3 col-lg-4 col-md-6 col-sm-6 mb-4" role="listitem">
                <div class="card h-100 shadow-sm" aria-labelledby="cardTitle-${vehicle.codigo}">
                    <img src="${vehicle.imagen}" class="card-img-top" alt="Imagen del vehículo ${vehicle.marca} ${vehicle.modelo}" loading="lazy">
                    <div class="card-body">
                        <h3 class="card-title fw-bold" id="cardTitle-${vehicle.codigo}">${vehicle.marca} ${vehicle.modelo}</h3>
                        <p class="card-text text-muted card-text-description">Categoría: ${vehicle.categoria} - Tipo: ${cleanType}</p>
                        <p class="card-text text-success vehicle-price">${formattedPrice}</p>
                        
                        <div class="mt-auto">
                            <button 
                                class="btn btn-primary w-100 viewDetailsBtn" 
                                data-codigo="${vehicle.codigo}" 
                                aria-label="Ver detalles y añadir ${vehicle.marca} ${vehicle.modelo} al carrito">
                                <i class="fas fa-cart-plus me-2" aria-hidden="true"></i> Añadir al Carrito
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        productsContainer.insertAdjacentHTML('beforeend', cardHTML);
    });
}

/**
 * 3. 🔍 Filtrado de Vehículos
 */
function filterVehicles() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    
    const filteredVehicles = vehiclesData.filter(vehicle => {
        const fullModel = `${vehicle.marca} ${vehicle.modelo}`.toLowerCase();
        return fullModel.includes(searchTerm) || 
               vehicle.categoria.toLowerCase().includes(searchTerm);
    });
    
    displayVehicles(filteredVehicles);
}


/**
 * 4. 🛒 Gestión del Carrito (Event Delegation)
 */

/**
 * Maneja las acciones de los productos (Ver Detalles / Añadir al Carrito) usando delegation.
 */
function handleProductActions(e) {
    // Busca el botón con la clase .viewDetailsBtn más cercano al elemento clicado
    const target = e.target.closest('.viewDetailsBtn');
    if (target) {
        const codigo = parseInt(target.getAttribute('data-codigo'));
        const vehicle = vehiclesData.find(v => v.codigo === codigo);
        if (vehicle) {
            showQuantityModal(vehicle);
        }
    }
}

/**
 * Muestra el modal de detalles y cantidad.
 */
function showQuantityModal(vehicle) {
    const formattedPrice = vehicle.precio_venta.toLocaleString('es-DO', { style: 'currency', currency: 'USD' });
    
    // Contenido dinámico del modal (Detalle + Input de Cantidad)
    quantityModalBody.innerHTML = `
        <div class="row">
            <div class="col-md-6 mb-3">
                <img src="${vehicle.imagen}" class="img-fluid rounded shadow-sm" alt="Detalle del ${vehicle.marca} ${vehicle.modelo}">
            </div>
            <div class="col-md-6">
                <h3 class="fw-bold text-primary">${vehicle.marca} ${vehicle.modelo}</h3>
                <p class="lead vehicle-price">${formattedPrice}</p>
                <ul class="list-unstyled" role="list">
                    <li role="listitem"><i class="fas fa-tag me-2"></i><strong>Categoría:</strong> ${vehicle.categoria}</li>
                    <li role="listitem"><i class="fas fa-car-side me-2"></i><strong>Tipo:</strong> ${vehicle.tipo.replace(/[\uD800-\uDBFF\uDC00-\uDFFF\uFE00-\uFE0F]/g, '')}</li>
                    <li role="listitem"><i class="fas fa-industry me-2"></i><strong>País:</strong> ${vehicle.pais_origen}</li>
                    <li role="listitem"><i class="fas fa-star me-2"></i><strong>Puntuación:</strong> ${vehicle.puntuacion} / 5</li>
                </ul>
                <div class="mb-3">
                    <label for="quantityInput" class="form-label fw-bold">Cantidad:</label>
                    <input type="number" class="form-control" id="quantityInput" value="1" min="1" aria-label="Cantidad a añadir al carrito">
                </div>
                <button type="button" class="btn btn-success w-100 mt-3" id="addToCartBtn" data-codigo="${vehicle.codigo}">
                    <i class="fas fa-check me-2"></i> Confirmar y Añadir al Carrito
                </button>
            </div>
        </div>
    `;

    quantityModalInstance.show();

    // Listener para el botón de confirmar dentro del modal
    const addToCartBtn = document.getElementById('addToCartBtn');
    addToCartBtn.onclick = () => {
        const quantityInput = document.getElementById('quantityInput');
        const quantity = parseInt(quantityInput.value);
        
        if (quantity > 0) {
            addItemToCart(vehicle, quantity);
            quantityModalInstance.hide();
        } else {
            alert('Por favor, ingresa una cantidad válida (mínimo 1).');
        }
    };
}

/**
 * Añade un vehículo al array del carrito.
 */
function addItemToCart(vehicle, quantity) {
    const existingItem = cart.find(item => item.codigo === vehicle.codigo);

    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            imagen: vehicle.imagen,
            logo: vehicle.logo_marca,
            codigo: vehicle.codigo,
            marca: vehicle.marca,
            modelo: vehicle.modelo,
            precio: vehicle.precio_venta,
            quantity: quantity
        });
    }
    
    updateCartUI();
}

/**
 * Actualiza la interfaz de usuario del carrito y el contador.
 */
function updateCartUI() {
    cartItemsContainer.innerHTML = ''; 
    let cartTotal = 0;
    let totalItems = 0;

    if (cart.length === 0) {
        emptyCartMessage.style.display = 'block';
        checkoutBtn.disabled = true;
    } else {
        emptyCartMessage.style.display = 'none';
        checkoutBtn.disabled = false;

        cart.forEach(item => {
            const subtotal = item.precio * item.quantity;
            cartTotal += subtotal;
            totalItems += item.quantity;

            const formattedPrice = item.precio.toLocaleString('es-DO', { style: 'currency', currency: 'USD' });
            const formattedSubtotal = subtotal.toLocaleString('es-DO', { style: 'currency', currency: 'USD' });

            const itemHTML = `
                <div class="list-group-item list-group-item-action d-flex justify-content-between align-items-center" role="listitem">
                    <div class="d-flex align-items-center">
                        <img src="${item.imagen}" alt="${item.marca} ${item.modelo}" class="rounded me-3" style="width: 50px; height: 50px; object-fit: cover;">
                        <div>
                            <h6 class="mb-0 fw-bold">${item.marca} ${item.modelo}</h6>
                            <small class="text-muted">Precio unitario: ${formattedPrice}</small>
                        </div>
                    </div>
                    <div class="text-end">
                        <span class="d-block">Cant: <strong class="text-primary">${item.quantity}</strong></span>
                        <span class="d-block fw-bold">${formattedSubtotal}</span>
                    </div>
                </div>
            `;
            cartItemsContainer.insertAdjacentHTML('beforeend', itemHTML);
        });
    }

    // Actualizar Total y Contador
    const formattedCartTotal = cartTotal.toLocaleString('es-DO', { style: 'currency', currency: 'USD' });
    cartTotalSpan.textContent = formattedCartTotal;
    cartCountSpan.textContent = totalItems;
    paymentTotalDisplay.textContent = formattedCartTotal; 
}

/**
 * 5. 💳 Simulación de Pago y Generación de Factura
 */
function processPayment(e) {
    e.preventDefault(); 
    
    const cardHolderName = document.getElementById('cardHolderName').value.trim();
    const cardNumber = document.getElementById('cardNumber').value.trim();
    
    if (cart.length === 0) {
        alert('El carrito está vacío. No se puede procesar el pago.');
        return;
    }

    // Validación básica de 16 dígitos
    if (!cardHolderName || !/^\d{16}$/.test(cardNumber)) {
        alert('Por favor, completa los campos de pago correctamente (Nombre y Número de Tarjeta de 16 dígitos).');
        return;
    }

    alert('✅ Pago procesado con éxito. ¡Gracias por tu compra!');

    generateInvoice(cart);

    // Limpiar Carrito
    cart = [];
    updateCartUI();

    // Ocultar modales
    paymentModalInstance.hide();
    const cartModalEl = document.getElementById('cartModal');
    const existingCartModal = bootstrap.Modal.getInstance(cartModalEl);
    if (existingCartModal) {
        existingCartModal.hide();
    }

    document.getElementById('paymentForm').reset();
}

/**
 * Genera una factura en formato PDF con los detalles de la compra.
 */
function generateInvoice(items) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    const invoiceTotal = items.reduce((sum, item) => sum + (item.precio * item.quantity), 0);
    const formattedTotal = invoiceTotal.toLocaleString('es-DO', { style: 'currency', currency: 'USD' });

    let y = 10; 

    // Título y datos de la tienda
    doc.setFontSize(22);
    doc.text('FACTURA DE VENTA', 105, y, { align: 'center' });
    y += 10;
    doc.setFontSize(10);
    doc.text('GarageOnline - Tu Concesionario Virtual', 105, y, { align: 'center' });
    y += 5;
    doc.text(`Fecha: ${new Date().toLocaleDateString('es-DO')}`, 105, y, { align: 'center' });
    y += 15;

    // Encabezados de la tabla
    doc.setFontSize(12);
    doc.text('Vehículo', 10, y);
    doc.text('Cantidad', 100, y);
    doc.text('Precio Unit.', 130, y);
    doc.text('Subtotal', 170, y);
    y += 5;
    doc.line(10, y, 200, y); 
    y += 5;

    // Detalles de los ítems
    doc.setFontSize(10);
    items.forEach(item => {
        const subtotal = item.precio * item.quantity;
        const price = item.precio.toLocaleString('es-DO', { style: 'currency', currency: 'USD' });
        const subtotalFormatted = subtotal.toLocaleString('es-DO', { style: 'currency', currency: 'USD' });

        doc.text(`${item.marca} ${item.modelo}`, 10, y);
        doc.text(`${item.quantity}`, 100, y);
        doc.text(`${price}`, 130, y);
        doc.text(`${subtotalFormatted}`, 170, y);
        y += 7;

        if (y > 280) { // Salto de página
            doc.addPage();
            y = 10;
            doc.setFontSize(12);
            doc.text('Vehículo', 10, y);
            doc.text('Cantidad', 100, y);
            doc.text('Precio Unit.', 130, y);
            doc.text('Subtotal', 170, y);
            y += 5;
            doc.line(10, y, 200, y);
            y += 5;
            doc.setFontSize(10);
        }
    });

    // Línea de separación final
    y += 5;
    doc.line(10, y, 200, y); 
    y += 5;

    // Total
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`TOTAL FINAL: ${formattedTotal}`, 200, y, { align: 'right' });
    y += 10;

    // Mensaje de Agradecimiento
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Gracias por preferirnos. ¡Conduce seguro!', 105, y + 10, { align: 'center' });

    // Guardar el PDF
    doc.save(`Factura_GarageOnline_${Date.now()}.pdf`);
}