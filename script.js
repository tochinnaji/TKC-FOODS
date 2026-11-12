const products = [
  {
    id: "butter-bread",
    name: "Butter Bread & Loaves",
    price: 3500,
    image: "images/butter-bread.webp",
    imageClass: "img-butter",
    badge: "Best seller",
    description:
      "A soft everyday loaf with a rich buttery finish, great for breakfast and family meals.",
  },
  {
    id: "sardine-bread",
    name: "Sardine Bread",
    price: 4200,
    image: "images/sardine-bread.webp",
    imageClass: "img-sardine",
    badge: "Savory pick",
    description:
      "A savory bread packed with satisfying sardine flavor for customers who want something filling.",
  },
  {
    id: "coconut-bread",
    name: "Coconut Bread",
    price: 4000,
    image: "images/coconut-bread.webp",
    imageClass: "img-coconut",
    badge: "Sweet choice",
    description:
      "A sweet and fragrant loaf baked with coconut notes and a tender golden crumb.",
  },
  {
    id: "banana-bread",
    name: "Banana Bread",
    price: 4500,
    image: "images/banana-bread.jpg",
    imageClass: "img-banana",
    badge: "Premium loaf",
    description:
      "A moist banana loaf with a bakery-style texture that works as a snack or dessert option.",
  },
];

const deliveryFee = 1500;
const cartStorageKey = "tkc-foods-cart";

const page = document.body.dataset.page || "home";
const productGrid = document.getElementById("product-grid");
const cartItems = document.getElementById("cart-items");
const checkoutItems = document.getElementById("checkout-items");
const orderPreviewEl = document.getElementById("order-preview");
const subtotalEl = document.getElementById("subtotal");
const totalEl = document.getElementById("total");
const orderTotalEl = document.getElementById("order-total");
const cartCountEls = document.querySelectorAll("#cart-count");
const orderMessageEl = document.getElementById("order-message");
const checkoutForm = document.getElementById("checkout-form");
const breadTypeEl = document.getElementById("o-prod");
const quantityEl = document.getElementById("o-qty");
const whatsappNumber = "2348000000000";
const menuToggle = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector("[data-mobile-menu]");

function getField(name) {
  return checkoutForm?.elements.namedItem(name);
}

function getErrorElement(name) {
  return document.querySelector(`[data-error-for="${name}"]`);
}

function clearFieldError(name) {
  const field = getField(name);
  const errorEl = getErrorElement(name);

  if (field instanceof HTMLElement) {
    field.classList.remove("field-invalid");
    field.removeAttribute("aria-invalid");
  }

  if (errorEl instanceof HTMLElement) {
    errorEl.textContent = "";
  }
}

function setFieldError(name, message) {
  const field = getField(name);
  const errorEl = getErrorElement(name);

  if (field instanceof HTMLElement) {
    field.classList.add("field-invalid");
    field.setAttribute("aria-invalid", "true");
  }

  if (errorEl instanceof HTMLElement) {
    errorEl.textContent = message;
  }
}

function validateCheckoutForm(formData, items) {
  const customerName = String(formData.get("customerName") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const preferredDate = String(formData.get("preferredDate") || "").trim();
  const breadType = String(formData.get("breadType") || "").trim();
  const quantity = Number(formData.get("quantity")) || 0;
  const hasCartItems = items.length > 0;
  const fieldNames = [
    "customerName",
    "phone",
    "email",
    "address",
    "city",
    "preferredDate",
    "breadType",
    "quantity",
  ];

  fieldNames.forEach(clearFieldError);

  let isValid = true;

  if (customerName.length < 2) {
    setFieldError("customerName", "Enter the customer's full name.");
    isValid = false;
  }

  if (!/^[+\d][\d\s()-]{7,}$/.test(phone)) {
    setFieldError("phone", "Enter a valid phone number.");
    isValid = false;
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setFieldError("email", "Enter a valid email address or leave it empty.");
    isValid = false;
  }

  if (address.length < 6) {
    setFieldError("address", "Enter a clearer delivery address.");
    isValid = false;
  }

  if (city.length < 2) {
    setFieldError("city", "Enter the city or delivery area.");
    isValid = false;
  }

  if (!preferredDate) {
    setFieldError("preferredDate", "Choose a preferred delivery date.");
    isValid = false;
  } else {
    const selectedDate = new Date(`${preferredDate}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      setFieldError("preferredDate", "Preferred date cannot be in the past.");
      isValid = false;
    }
  }

  if (!hasCartItems) {
    if (!breadType) {
      setFieldError("breadType", "Select a bread type or add items to the cart.");
      isValid = false;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      setFieldError("quantity", "Enter a quantity of at least 1 loaf.");
      isValid = false;
    }
  }

  return isValid;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(value);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

function getStoredCart() {
  try {
    const rawCart = localStorage.getItem(cartStorageKey);
    return rawCart ? JSON.parse(rawCart) : {};
  } catch {
    return {};
  }
}

function saveCart(cart) {
  localStorage.setItem(cartStorageKey, JSON.stringify(cart));
}

function getProductById(productId) {
  return products.find((product) => product.id === productId);
}

function getCartEntries() {
  const storedCart = getStoredCart();

  return Object.entries(storedCart)
    .map(([productId, quantity]) => {
      const product = getProductById(productId);

      if (!product || quantity <= 0) {
        return null;
      }

      return { ...product, quantity };
    })
    .filter(Boolean);
}

function getSubtotal() {
  return getCartEntries().reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function updateCartCount() {
  const count = getCartEntries().reduce((sum, item) => sum + item.quantity, 0);
  cartCountEls.forEach((element) => {
    element.textContent = String(count);
  });
}

function createProductCard(product) {
  return `
    <article class="product-card">
      <div class="product-image-frame">
        <img class="${product.imageClass}" src="${product.image}" alt="${product.name}" />
      </div>
      <div class="product-card-body">
        <div class="product-card-header">
          <div>
            <h3>${product.name}</h3>
            <p>${product.description}</p>
          </div>
          <span class="product-badge">${product.badge}</span>
          </div>
          <div class="product-card-top">
            <span class="price-tag">${formatCurrency(product.price)}</span>
            <button class="add-button" type="button" data-add="${product.id}">
              Add to cart
            </button>
          </div>
          <div class="added-to-cart" data-added-message="${product.id}">
            <span class="checkmark-badge" aria-hidden="true">✓</span>
            Added
          </div>
        </div>
      </article>
    `;
  }

function renderProducts() {
  if (!productGrid) {
    return;
  }

  const visibleProducts = page === "home" ? products.slice(0, 2) : products;
  productGrid.innerHTML = visibleProducts.map(createProductCard).join("");
}

function renderCartList(targetElement, emptyMessage, readonly = false) {
  if (!targetElement) {
    return;
  }

  const items = getCartEntries();

  if (items.length === 0) {
    targetElement.innerHTML = `<div class="empty-state">${emptyMessage}</div>`;
    return;
  }

  targetElement.innerHTML = items
    .map(
      (item) => `
        <article class="cart-item">
          <div class="cart-item-top">
            <div>
              <h3>${item.name}</h3>
              <p>${formatCurrency(item.price)} each</p>
            </div>
            <strong>${formatCurrency(item.price * item.quantity)}</strong>
          </div>
          ${
            readonly
              ? `<div class="cart-item-note">${item.quantity} loaf(s) selected</div>`
              : `<div class="cart-item-controls">
                  <button class="qty-button" type="button" data-decrease="${item.id}">-</button>
                  <strong>${item.quantity}</strong>
                  <button class="qty-button" type="button" data-increase="${item.id}">+</button>
                  <button class="remove-link" type="button" data-remove="${item.id}">Remove</button>
                </div>`
          }
        </article>
      `
    )
    .join("");
}

function renderTotals() {
  const subtotal = getSubtotal();
  const total = subtotal > 0 ? subtotal + deliveryFee : 0;

  if (subtotalEl) {
    subtotalEl.textContent = formatCurrency(subtotal);
  }

  if (totalEl) {
    totalEl.textContent = formatCurrency(total);
  }

  if (orderTotalEl) {
    orderTotalEl.textContent = subtotal > 0 ? formatCurrency(total) : "NGN 0";
  }
}

function renderOrderPreview() {
  if (!orderPreviewEl) {
    return;
  }

  const items = getCartEntries();

  if (items.length === 0) {
    orderPreviewEl.innerHTML =
      '<p class="preview-empty">No cart items. Fill in manually below.</p>';
    if (orderTotalEl) {
      orderTotalEl.textContent = "NGN 0";
    }
    return;
  }

  orderPreviewEl.innerHTML = items
    .map(
      (item) => `
        <div class="preview-item">
          <div class="preview-item-top">
            <strong>${item.name}</strong>
            <strong>${formatCurrency(item.price * item.quantity)}</strong>
          </div>
          <p>${item.quantity} loaf(s) selected</p>
        </div>
      `
    )
    .join("");
}

function renderCartPages() {
  renderCartList(
    cartItems,
    "Your cart is empty. Open the products page and add breads to continue."
  );
  renderCartList(
    checkoutItems,
    "No product has been added yet. Go to the products page before checkout.",
    true
  );
  renderTotals();
  renderOrderPreview();
  updateCartCount();
}

function setQuantity(productId, nextQuantity) {
  const cart = getStoredCart();

  if (nextQuantity <= 0) {
    delete cart[productId];
  } else {
    cart[productId] = nextQuantity;
  }

  saveCart(cart);
  renderCartPages();
}

function addToCart(productId) {
  const cart = getStoredCart();
  const currentQuantity = cart[productId] || 0;
  cart[productId] = currentQuantity + 1;
  saveCart(cart);
  renderCartPages();
}

function bindProductEvents() {
  if (!productGrid) {
    return;
  }

  productGrid.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    const productId = target.dataset.add;
    if (productId) {
      addToCart(productId);
      const card = target.closest(".product-card");
      const addedMessage = card?.querySelector(`[data-added-message="${productId}"]`);
      if (addedMessage instanceof HTMLElement) {
        addedMessage.classList.remove("visible");
        void addedMessage.offsetWidth;
        addedMessage.classList.add("visible");
        window.setTimeout(() => {
          addedMessage.classList.remove("visible");
        }, 1400);
      }
    }
  });
}

function bindCartEvents() {
  const cartEventTarget = cartItems || checkoutItems;

  if (!cartEventTarget) {
    return;
  }

  cartEventTarget.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (target.dataset.increase) {
      const item = getCartEntries().find((entry) => entry.id === target.dataset.increase);
      if (item) {
        setQuantity(item.id, item.quantity + 1);
      }
    }

    if (target.dataset.decrease) {
      const item = getCartEntries().find((entry) => entry.id === target.dataset.decrease);
      if (item) {
        setQuantity(item.id, item.quantity - 1);
      }
    }

    if (target.dataset.remove) {
      setQuantity(target.dataset.remove, 0);
    }
  });
}

function bindCheckoutForm() {
  if (!checkoutForm || !orderMessageEl) {
    return;
  }

  checkoutForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const items = getCartEntries();
    const formData = new FormData(checkoutForm);
    if (!validateCheckoutForm(formData, items)) {
      orderMessageEl.textContent = "Please fix the highlighted fields before placing the order.";
      return;
    }

    const customerName = escapeHtml(formData.get("customerName"));
    const phone = escapeHtml(formData.get("phone"));
    const email = escapeHtml(formData.get("email") || "No email provided");
    const address = escapeHtml(formData.get("address"));
    const city = escapeHtml(formData.get("city") || "No city selected");
    const preferredDate = escapeHtml(formData.get("preferredDate") || "No preferred date");
    const breadType = escapeHtml(formData.get("breadType") || "Cart selection");
    const quantity = escapeHtml(formData.get("quantity") || "Cart quantity");
    const note = escapeHtml(formData.get("note") || "No extra delivery note");
    const cartSubtotal = getSubtotal();
    const hasCartItems = items.length > 0;
    const manualQuantity = Number(formData.get("quantity")) || 0;
    const manualBread = formData.get("breadType");
    const manualProduct = products.find((product) => product.name === manualBread);
    const manualSubtotal = manualProduct && manualQuantity > 0 ? manualProduct.price * manualQuantity : 0;

    if (!hasCartItems && !manualSubtotal) {
      orderMessageEl.textContent =
        "Add items to the cart or choose a bread type and quantity before placing an order.";
      return;
    }

    const total = (hasCartItems ? cartSubtotal : manualSubtotal) + deliveryFee;
    const orderNumber = `TKC-${Date.now().toString().slice(-6)}`;

    const webhookItems = hasCartItems
      ? items.map((item) => ({ name: item.name, quantity: item.quantity, unitPrice: item.price }))
      : [{ name: manualBread, quantity: manualQuantity, unitPrice: manualProduct.price }];

    orderMessageEl.textContent = "Recording your order...";
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          orderNumber,
          items: webhookItems,
          total,
          currency: "NGN",
          createdAt: new Date().toISOString(),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to record this order.");
    } catch (error) {
      orderMessageEl.textContent = error.message || "Unable to record this order. Please try again.";
      return;
    }

    const orderLines = hasCartItems
      ? items.map((item) => `${item.quantity} x ${escapeHtml(item.name)}`).join(", ")
      : `${quantity} x ${breadType}`;
    const whatsappMessage = [
      "Hello TKC Foods, I would like to place an order.",
      "",
      `Order No: ${orderNumber}`,
      `Customer: ${String(formData.get("customerName") || "").trim()}`,
      `Phone: ${String(formData.get("phone") || "").trim()}`,
      `Email: ${String(formData.get("email") || "").trim() || "No email provided"}`,
      `Address: ${String(formData.get("address") || "").trim()}`,
      `City / Area: ${String(formData.get("city") || "").trim()}`,
      `Preferred Date: ${String(formData.get("preferredDate") || "").trim()}`,
      `Items: ${hasCartItems ? orderLines : `${formData.get("quantity")} x ${formData.get("breadType")}`}`,
      `Delivery Note: ${String(formData.get("note") || "").trim() || "No extra delivery note"}`,
      `Total: ${formatCurrency(total)}`,
    ].join("\n");
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;

    orderMessageEl.innerHTML = `
      <strong>Order prepared for WhatsApp.</strong><br />
      Order No: ${orderNumber}<br />
      Customer: ${customerName}<br />
      Phone: ${phone}<br />
      Email: ${email}<br />
      Address: ${address}<br />
      City / Area: ${city}<br />
      Preferred Date: ${preferredDate}<br />
      Delivery note: ${note}<br />
      Items: ${orderLines}<br />
      Total: ${formatCurrency(total)}<br />
      WhatsApp: <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer">Open order chat</a>
    `;

    window.open(whatsappUrl, "_blank", "noopener");
    saveCart({});
    checkoutForm.reset();
    [
      "customerName",
      "phone",
      "email",
      "address",
      "city",
      "preferredDate",
      "breadType",
      "quantity",
    ].forEach(clearFieldError);
    renderCartPages();
  });
}

function bindMobileMenu() {
  if (!(menuToggle instanceof HTMLElement) || !(mobileMenu instanceof HTMLElement)) {
    return;
  }

  menuToggle.addEventListener("click", () => {
    const isOpen = mobileMenu.classList.toggle("is-open");
    menuToggle.classList.toggle("is-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileMenu.classList.remove("is-open");
      menuToggle.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

renderProducts();
renderCartPages();
updateCartCount();
bindProductEvents();
bindCartEvents();
bindCheckoutForm();
bindMobileMenu();

if (breadTypeEl || quantityEl) {
  const syncManualPreview = () => {
    if (!orderPreviewEl) {
      return;
    }

    const items = getCartEntries();
    if (items.length > 0) {
      return;
    }

    const selectedBread = breadTypeEl?.value || "";
    const quantity = Number(quantityEl?.value || 0);
    const selectedProduct = products.find((product) => product.name === selectedBread);

    if (!selectedBread || quantity <= 0 || !selectedProduct) {
      orderPreviewEl.innerHTML =
        '<p class="preview-empty">No cart items. Fill in manually below.</p>';
      if (orderTotalEl) {
        orderTotalEl.textContent = "NGN 0";
      }
      return;
    }

    const subtotal = selectedProduct.price * quantity;
    orderPreviewEl.innerHTML = `
      <div class="preview-item">
        <div class="preview-item-top">
          <strong>${selectedProduct.name}</strong>
          <strong>${formatCurrency(subtotal)}</strong>
        </div>
        <p>${quantity} loaf(s) selected manually</p>
      </div>
    `;
    if (orderTotalEl) {
      orderTotalEl.textContent = formatCurrency(subtotal + deliveryFee);
    }
  };

  breadTypeEl?.addEventListener("change", syncManualPreview);
  quantityEl?.addEventListener("input", syncManualPreview);
}

[
  "customerName",
  "phone",
  "email",
  "address",
  "city",
  "preferredDate",
  "breadType",
  "quantity",
].forEach((name) => {
  const field = getField(name);
  if (field instanceof HTMLElement) {
    const eventName = field.tagName === "SELECT" ? "change" : "input";
    field.addEventListener(eventName, () => clearFieldError(name));
  }
});

