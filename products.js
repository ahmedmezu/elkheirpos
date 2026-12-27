const API = 'api/products.php';
let productsDB = [];
let editingId = null;
const form = document.getElementById('productForm');
const barcode = document.getElementById('barcode');
const productName = document.getElementById('productName');
const productsTable = document.getElementById('productsTable');
const searchInput = document.getElementById('searchInput');
const message = document.getElementById('formMessage');
const money = value => Number(value || 0).toFixed(2);

async function api(url, options = {}) {
  const response = await fetch(url, { ...options, headers: {'Content-Type':'application/json', ...(options.headers || {})} });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'تعذر تنفيذ الطلب. تأكد من تشغيل Apache وMySQL.');
  return data;
}
async function loadProducts() {
  try {
    const data = await api(API);
    productsDB = data.products || [];
    renderProducts();
  } catch (error) { message.textContent = error.message; message.style.color = '#b91c1c'; }
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  const payload = {
    barcode: barcode.value.trim(), name: productName.value.trim(),
    purchase_price: Number(document.getElementById('purchasePrice').value),
    expiry_date: document.getElementById('expiryDate').value,
    selling_price: Number(document.getElementById('price').value),
    quantity: Number(document.getElementById('quantity').value),
    category: document.getElementById('category').value.trim(),
    type: document.getElementById('productType').value
  };
  if (!payload.barcode || !payload.name || payload.purchase_price < 0 || payload.selling_price < 0 || payload.quantity < 0) {
    message.textContent = 'راجع بيانات المنتج والأسعار والكمية.'; message.style.color = '#b91c1c'; return;
  }
  try {
    if (editingId) payload.id = editingId;
    const result = await api(API, {method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload)});
    message.textContent = result.message; message.style.color = '#047857';
    cancelEdit(); await loadProducts(); barcode.focus();
  } catch (error) { message.textContent = error.message; message.style.color = '#b91c1c'; }
});
function renderProducts() {
  const term = searchInput.value.trim().toLowerCase();
  const entries = productsDB.filter(p => String(p.barcode).toLowerCase().includes(term) || p.name.toLowerCase().includes(term));
  document.getElementById('totalProducts').textContent = productsDB.length;
  document.getElementById('pieceProducts').textContent = productsDB.filter(p => p.type === 'piece').length;
  document.getElementById('weightProducts').textContent = productsDB.filter(p => p.type === 'weight').length;
  productsTable.replaceChildren();
  document.getElementById('emptyMessage').style.display = entries.length ? 'none' : 'block';
  entries.forEach(p => {
    const tr = document.createElement('tr');
    [p.barcode,p.name,money(p.purchase_price),money(p.selling_price),p.quantity,p.expiry_date || '-',p.category || '-'].forEach(value => {
      const td = document.createElement('td'); td.textContent = value; tr.appendChild(td);
    });
    const actions = document.createElement('td');
    const edit = document.createElement('button'); edit.className='btn-edit'; edit.textContent='تعديل'; edit.onclick=()=>editProduct(p.id);
    const del = document.createElement('button'); del.className='btn-delete'; del.textContent='حذف'; del.onclick=()=>deleteProduct(p.id);
    actions.append(edit,del); tr.appendChild(actions); productsTable.appendChild(tr);
  });
}
function editProduct(id) {
  const p = productsDB.find(item => Number(item.id) === Number(id)); if (!p) return;
  editingId = p.id; barcode.value=p.barcode; productName.value=p.name;
  document.getElementById('purchasePrice').value=p.purchase_price;
  document.getElementById('expiryDate').value=p.expiry_date || '';
  document.getElementById('price').value=p.selling_price;
  document.getElementById('quantity').value=p.quantity;
  document.getElementById('category').value=p.category || '';
  document.getElementById('productType').value=p.type;
  document.getElementById('formTitle').textContent='تعديل المنتج';
  document.getElementById('saveBtn').textContent='حفظ التعديلات';
  window.scrollTo({top:0,behavior:'smooth'});
}
async function deleteProduct(id) {
  if (!confirm('هل أنت متأكد من حذف المنتج؟')) return;
  try { const result=await api(API,{method:'DELETE',body:JSON.stringify({id})}); message.textContent=result.message; await loadProducts(); }
  catch(error) { message.textContent=error.message; }
}
function cancelEdit() {
  form.reset(); editingId=null; document.getElementById('productId').value='';
  document.getElementById('formTitle').textContent='إضافة منتج جديد';
  document.getElementById('saveBtn').textContent='حفظ المنتج';
}
searchInput.addEventListener('input',renderProducts);
barcode.addEventListener('keydown', e => { if(e.key==='Enter') { e.preventDefault(); productName.focus(); } });
loadProducts();