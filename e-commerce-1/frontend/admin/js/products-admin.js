/**
 * products-admin.js — Product management panel (CRUD)
 */
import { adminGetProducts, adminAddProduct, adminUpdateProduct, adminDeleteProduct } from './admin-api.js';
import { formatPrice, showToast } from './admin-utils.js';

let allProducts = [];
let editingId = null;

export async function loadProducts() {
  const panel = document.getElementById('panel-products');
  panel.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">📦 Products</h2>
        <p class="panel-subtitle">Manage your product catalog</p>
      </div>
      <button class="admin-btn admin-btn--accent" id="add-product-btn">+ Add Product</button>
    </div>

    <div class="toolbar">
      <input id="product-search" type="search" class="admin-input" placeholder="🔍 Search products…" style="max-width:300px" />
      <select id="product-category-filter" class="admin-select">
        <option value="">All Categories</option>
        <option value="Shoes">Shoes</option>
        <option value="Apparel">Apparel</option>
        <option value="Accessories">Accessories</option>
      </select>
    </div>

    <div class="data-table-wrap">
      <table class="data-table" id="products-table">
        <thead>
          <tr>
            <th>Image</th>
            <th>Name</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Rating</th>
            <th style="text-align:right">Actions</th>
          </tr>
        </thead>
        <tbody id="products-body">
          <tr><td colspan="7" style="text-align:center;padding:32px;color:rgba(255,255,255,0.4)">Loading products…</td></tr>
        </tbody>
      </table>
    </div>

    <!-- Product Modal -->
    <div id="product-modal" class="modal-overlay" style="display:none">
      <div class="modal">
        <div class="modal__header">
          <h3 id="modal-title" class="modal__title">Add Product</h3>
          <button class="modal__close" id="modal-close-btn">✕</button>
        </div>
        <div class="modal__body">
          <div id="modal-error" class="admin-alert admin-alert--error" style="display:none"></div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="admin-label">Product Name *</label>
              <input id="p-name" type="text" class="admin-input" placeholder="e.g. Air Max 2026" />
            </div>
            <div class="form-group">
              <label class="admin-label">Category *</label>
              <select id="p-category" class="admin-select">
                <option value="">Select…</option>
                <option value="Shoes">Shoes</option>
                <option value="Apparel">Apparel</option>
                <option value="Accessories">Accessories</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="admin-label">Description</label>
            <textarea id="p-desc" class="admin-input admin-textarea" placeholder="Short product description…" rows="3"></textarea>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="admin-label">Price (in paise) *</label>
              <input id="p-price" type="number" class="admin-input" placeholder="e.g. 499900 = ₹4999" min="0" />
              <span id="p-price-preview" style="font-size:12px;color:rgba(255,255,255,0.5);margin-top:4px;display:block"></span>
            </div>
            <div class="form-group">
              <label class="admin-label">Stock Quantity *</label>
              <input id="p-stock" type="number" class="admin-input" placeholder="e.g. 25" min="0" />
            </div>
          </div>
          <div class="form-group">
            <label class="admin-label">Image URL</label>
            <input id="p-image" type="url" class="admin-input" placeholder="https://images.unsplash.com/…" />
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label class="admin-label">Colors (comma separated)</label>
              <input id="p-colors" type="text" class="admin-input" placeholder="Red, Black, White" />
            </div>
            <div class="form-group">
              <label class="admin-label">Sizes (comma separated)</label>
              <input id="p-sizes" type="text" class="admin-input" placeholder="S, M, L, XL or 8, 9, 10" />
            </div>
          </div>
        </div>
        <div class="modal__footer">
          <button class="admin-btn admin-btn--ghost" id="modal-cancel-btn">Cancel</button>
          <button class="admin-btn admin-btn--accent" id="modal-save-btn">Save Product</button>
        </div>
      </div>
    </div>

    <!-- Delete Confirm Modal -->
    <div id="delete-modal" class="modal-overlay" style="display:none">
      <div class="modal" style="max-width:420px">
        <div class="modal__header">
          <h3 class="modal__title">⚠️ Delete Product</h3>
          <button class="modal__close" id="delete-modal-close">✕</button>
        </div>
        <div class="modal__body">
          <p style="color:rgba(255,255,255,0.7)">Are you sure you want to delete <strong id="delete-product-name"></strong>? This cannot be undone.</p>
        </div>
        <div class="modal__footer">
          <button class="admin-btn admin-btn--ghost" id="delete-cancel-btn">Cancel</button>
          <button class="admin-btn admin-btn--danger" id="delete-confirm-btn">Delete</button>
        </div>
      </div>
    </div>
  `;

  bindProductEvents();
  await fetchAndRender();
}

async function fetchAndRender(filterText = '', filterCat = '') {
  try {
    allProducts = await adminGetProducts();
    renderTable(filterText, filterCat);
  } catch (err) {
    document.getElementById('products-body').innerHTML =
      `<tr><td colspan="7" style="text-align:center;color:#ef4444;padding:32px">${err.message}</td></tr>`;
  }
}

function renderTable(filterText = '', filterCat = '') {
  const tbody = document.getElementById('products-body');
  let filtered = allProducts;
  if (filterText) filtered = filtered.filter(p => p.name.toLowerCase().includes(filterText.toLowerCase()));
  if (filterCat) filtered = filtered.filter(p => p.category === filterCat);

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:rgba(255,255,255,0.4);padding:32px">No products found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(p => `
    <tr data-id="${p.id}">
      <td>
        <img src="${p.image}" alt="${p.name}" style="width:48px;height:48px;object-fit:cover;border-radius:8px;border:1px solid rgba(255,255,255,0.08)" />
      </td>
      <td>
        <div style="font-weight:600">${p.name}</div>
        <div style="font-size:12px;color:rgba(255,255,255,0.45);margin-top:2px">${(p.description||'').slice(0,60)}${p.description?.length > 60 ? '…' : ''}</div>
      </td>
      <td><span class="cat-badge cat-badge--${p.category.toLowerCase()}">${p.category}</span></td>
      <td style="font-weight:700;color:#e94560">${formatPrice(p.price)}</td>
      <td>
        <span class="${p.stock === 0 ? 'stock-pill stock-pill--out' : p.stock <= 5 ? 'stock-pill stock-pill--low' : 'stock-pill stock-pill--ok'}">
          ${p.stock === 0 ? 'Out of Stock' : p.stock <= 5 ? `Low: ${p.stock}` : p.stock}
        </span>
      </td>
      <td>
        <span style="color:#fbbf24">★</span> ${p.rating || 0}
        <span style="color:rgba(255,255,255,0.4);font-size:12px">(${p.reviews?.length || 0})</span>
      </td>
      <td style="text-align:right">
        <button class="admin-btn-sm admin-btn-sm--edit edit-btn" data-id="${p.id}">✏️ Edit</button>
        <button class="admin-btn-sm admin-btn-sm--delete delete-btn" data-id="${p.id}" data-name="${p.name}">🗑 Delete</button>
      </td>
    </tr>
  `).join('');

  // Bind row actions
  tbody.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', () => openEditModal(parseInt(btn.dataset.id))));
  tbody.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', () => openDeleteModal(parseInt(btn.dataset.id), btn.dataset.name)));
}

function bindProductEvents() {
  document.getElementById('add-product-btn')?.addEventListener('click', openAddModal);
  document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  document.getElementById('modal-cancel-btn')?.addEventListener('click', closeModal);
  document.getElementById('modal-save-btn')?.addEventListener('click', handleSave);
  document.getElementById('delete-modal-close')?.addEventListener('click', closeDeleteModal);
  document.getElementById('delete-cancel-btn')?.addEventListener('click', closeDeleteModal);

  document.getElementById('product-search')?.addEventListener('input', e => {
    const cat = document.getElementById('product-category-filter')?.value || '';
    renderTable(e.target.value, cat);
  });
  document.getElementById('product-category-filter')?.addEventListener('change', e => {
    const search = document.getElementById('product-search')?.value || '';
    renderTable(search, e.target.value);
  });

  // Live price preview
  document.getElementById('p-price')?.addEventListener('input', e => {
    const preview = document.getElementById('p-price-preview');
    const val = parseInt(e.target.value);
    if (preview && !isNaN(val)) preview.textContent = `= ${formatPrice(val)}`;
    else if (preview) preview.textContent = '';
  });
}

function openAddModal() {
  editingId = null;
  document.getElementById('modal-title').textContent = 'Add New Product';
  document.getElementById('modal-save-btn').textContent = 'Add Product';
  clearForm();
  document.getElementById('product-modal').style.display = 'flex';
}

function openEditModal(id) {
  editingId = id;
  const product = allProducts.find(p => p.id === id);
  if (!product) return;
  document.getElementById('modal-title').textContent = 'Edit Product';
  document.getElementById('modal-save-btn').textContent = 'Save Changes';
  document.getElementById('p-name').value = product.name || '';
  document.getElementById('p-category').value = product.category || '';
  document.getElementById('p-desc').value = product.description || '';
  document.getElementById('p-price').value = product.price || '';
  document.getElementById('p-price-preview').textContent = `= ${formatPrice(product.price)}`;
  document.getElementById('p-stock').value = product.stock ?? '';
  document.getElementById('p-image').value = product.image || '';
  document.getElementById('p-colors').value = (product.colors || []).join(', ');
  document.getElementById('p-sizes').value = (product.sizes || []).join(', ');
  document.getElementById('modal-error').style.display = 'none';
  document.getElementById('product-modal').style.display = 'flex';
}

function openDeleteModal(id, name) {
  document.getElementById('delete-product-name').textContent = name;
  document.getElementById('delete-modal').style.display = 'flex';
  document.getElementById('delete-confirm-btn').onclick = async () => {
    try {
      await adminDeleteProduct(id);
      closeDeleteModal();
      showToast(`"${name}" deleted`, 'success');
      await fetchAndRender();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

function closeModal() {
  document.getElementById('product-modal').style.display = 'none';
  editingId = null;
}

function closeDeleteModal() {
  document.getElementById('delete-modal').style.display = 'none';
}

function clearForm() {
  ['p-name','p-category','p-desc','p-price','p-stock','p-image','p-colors','p-sizes'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('p-price-preview').textContent = '';
  document.getElementById('modal-error').style.display = 'none';
}

async function handleSave() {
  const name = document.getElementById('p-name').value.trim();
  const category = document.getElementById('p-category').value;
  const description = document.getElementById('p-desc').value.trim();
  const price = parseInt(document.getElementById('p-price').value);
  const stock = parseInt(document.getElementById('p-stock').value);
  const image = document.getElementById('p-image').value.trim();
  const colorsRaw = document.getElementById('p-colors').value.trim();
  const sizesRaw = document.getElementById('p-sizes').value.trim();
  const errorEl = document.getElementById('modal-error');

  if (!name || !category || isNaN(price)) {
    errorEl.textContent = 'Name, category, and price are required.';
    errorEl.style.display = 'block';
    return;
  }

  const payload = {
    name, category, description,
    price,
    stock: isNaN(stock) ? 0 : stock,
    image,
    images: image ? [image] : [],
    colors: colorsRaw ? colorsRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
    sizes: sizesRaw ? sizesRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
  };

  const saveBtn = document.getElementById('modal-save-btn');
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';

  try {
    if (editingId) {
      await adminUpdateProduct(editingId, payload);
      showToast('Product updated!', 'success');
    } else {
      await adminAddProduct(payload);
      showToast('Product added!', 'success');
    }
    closeModal();
    await fetchAndRender();
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = editingId ? 'Save Changes' : 'Add Product';
  }
}
