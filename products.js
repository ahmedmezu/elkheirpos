
// استرجاع المنتجات المحفوظة
let productsDB = JSON.parse(
  localStorage.getItem("productsDB")
) || {
  "622100000001": {
    name: "حليب كامل الدسم 1 لتر",
    price: 42,
    type: "piece"
  },
  "622100000002": {
    name: "أرز أبيض 1 كجم",
    price: 35,
    type: "piece"
  },
  "00001": {
    name: "جبنة رومي",
    price: 300,
    type: "weight",
    unit: "kg"
  }
};

let editingCode = null;

// عناصر الصفحة
const form = document.getElementById("productForm");
const barcode = document.getElementById("barcode");
const productName = document.getElementById("productName");
const price = document.getElementById("price");
const productType = document.getElementById("productType");
const productsTable = document.getElementById("productsTable");
const searchInput = document.getElementById("searchInput");

// حفظ قاعدة البيانات
function saveProducts() {
  localStorage.setItem(
    "productsDB",
    JSON.stringify(productsDB)
  );
}

// إضافة أو تعديل منتج
form.addEventListener("submit", function(e) {
  e.preventDefault();

  const code = barcode.value.trim();
  const name = productName.value.trim();
  const productPrice = Number(price.value);
  const type = productType.value;

  if (!code || !name || !Number.isFinite(productPrice) ||
      productPrice <= 0) {
    alert("تأكد من إدخال بيانات المنتج بشكل صحيح");
    return;
  }

  // منع تكرار الباركود
  if (editingCode === null && productsDB[code]) {
    alert("هذا الباركود مسجل بالفعل!");
    return;
  }

  // عند تعديل المنتج مع تغيير الباركود
  if (editingCode !== null &&
      code !== editingCode &&
      productsDB[code]) {
    alert("الباركود الجديد مستخدم بالفعل!");
    return;
  }

  const product = {
    name: name,
    price: productPrice,
    type: type
  };

  if (type === "weight") {
    product.unit = "kg";
  }

  // تعديل المنتج
  if (editingCode !== null) {
    delete productsDB[editingCode];
    productsDB[code] = product;
    alert("تم تعديل المنتج بنجاح");
  } else {
    productsDB[code] = product;
    alert("تمت إضافة المنتج بنجاح");
  }

  saveProducts();
  form.reset();
  editingCode = null;

  document.getElementById("formTitle").textContent =
    "إضافة منتج جديد";

  document.getElementById("saveBtn").textContent =
    "حفظ المنتج";

  renderProducts();
});

// عرض المنتجات
function renderProducts() {

  productsTable.innerHTML = "";

  const search = searchInput.value.trim().toLowerCase();

  const entries = Object.entries(productsDB).filter(
    ([code, product]) =>
      code.toLowerCase().includes(search) ||
      product.name.toLowerCase().includes(search)
  );

  document.getElementById("totalProducts").textContent =
    Object.keys(productsDB).length;

  document.getElementById("pieceProducts").textContent =
    Object.values(productsDB).filter(
      p => p.type === "piece"
    ).length;

  document.getElementById("weightProducts").textContent =
    Object.values(productsDB).filter(
      p => p.type === "weight"
    ).length;

  document.getElementById("emptyMessage").style.display =
    entries.length === 0 ? "block" : "none";

  entries.forEach(([code, product]) => {

    const tr = document.createElement("tr");

    const values = [
      code,
      product.name,
      product.price.toFixed(2) + " جنيه",
      product.type === "weight" ? "بالوزن / كجم" : "بالقطعة"
    ];

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });

    const actions = document.createElement("td");

    const editBtn = document.createElement("button");
    editBtn.className = "btn-edit";
    editBtn.textContent = "تعديل";
    editBtn.onclick = () => editProduct(code);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-delete";
    deleteBtn.textContent = "حذف";
    deleteBtn.onclick = () => deleteProduct(code);

    actions.append(editBtn, deleteBtn);
    tr.appendChild(actions);

    productsTable.appendChild(tr);
  });
}

// تعديل المنتج
function editProduct(code) {

  const product = productsDB[code];

  barcode.value = code;
  productName.value = product.name;
  price.value = product.price;
  productType.value = product.type;

  editingCode = code;

  document.getElementById("formTitle").textContent =
    "تعديل المنتج";

  document.getElementById("saveBtn").textContent =
    "حفظ التعديلات";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// حذف المنتج
function deleteProduct(code) {

  if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) {
    return;
  }

  delete productsDB[code];

  saveProducts();
  renderProducts();

  if (editingCode === code) {
    cancelEdit();
  }
}

// إلغاء التعديل
function cancelEdit() {

  form.reset();
  editingCode = null;

  document.getElementById("formTitle").textContent =
    "إضافة منتج جديد";

  document.getElementById("saveBtn").textContent =
    "حفظ المنتج";
}

// البحث
searchInput.addEventListener("input", renderProducts);

// تشغيل الصفحة
saveProducts();
renderProducts();
