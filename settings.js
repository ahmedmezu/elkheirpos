
// ===================================
// إعدادات نظام الكاشير
// ===================================

const SETTINGS_KEY = "posSettings";

const defaultSettings = {
  shopName: "المحل",
  shopPhone: "",
  shopAddress: "",
  taxNumber: "",
  currency: "جنيه",
  taxRate: 0,
  paperSize: "80",
  showShop: "yes",
  showPhone: "yes"
};

let settings = {
  ...defaultSettings,
  ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}")
};

let productsDB = JSON.parse(
  localStorage.getItem("productsDB") || "{}"
);

let editingCode = null;

// ===================================
// حفظ الإعدادات
// ===================================

function saveSettings() {
  localStorage.setItem(
    SETTINGS_KEY,
    JSON.stringify(settings)
  );
}

function showMessage(message) {
  const box = document.getElementById("message");

  box.textContent = message;
  box.style.display = "block";

  setTimeout(() => {
    box.style.display = "none";
  }, 2500);
}

// ===================================
// التنقل بين الأقسام
// ===================================

document.querySelectorAll(".nav-btn").forEach(button => {

  button.addEventListener("click", () => {

    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.classList.remove("active");
    });

    document.querySelectorAll(".settings-section").forEach(section => {
      section.classList.remove("active");
    });

    button.classList.add("active");

    document.getElementById(
      button.dataset.section
    ).classList.add("active");

  });

});

// ===================================
// تحميل بيانات المحل
// ===================================

function loadStoreSettings() {

  document.getElementById("shopName").value = settings.shopName;
  document.getElementById("shopPhone").value = settings.shopPhone;
  document.getElementById("shopAddress").value = settings.shopAddress;
  document.getElementById("taxNumber").value = settings.taxNumber;

}

document.getElementById("saveStore").addEventListener("click", () => {

  settings.shopName = document.getElementById("shopName").value.trim();
  settings.shopPhone = document.getElementById("shopPhone").value.trim();
  settings.shopAddress = document.getElementById("shopAddress").value.trim();
  settings.taxNumber = document.getElementById("taxNumber").value.trim();

  saveSettings();

  showMessage("تم حفظ بيانات المحل بنجاح");

});

// ===================================
// إعدادات الفاتورة
// ===================================

function loadInvoiceSettings() {

  document.getElementById("currency").value = settings.currency;
  document.getElementById("taxRate").value = settings.taxRate;

  document.getElementById("invoiceStart").value =
    Number(localStorage.getItem("invoiceNumber")) || 1001;

}

document.getElementById("saveInvoice").addEventListener("click", () => {

  const taxRate = Number(document.getElementById("taxRate").value);
  const invoiceNumber = Number(document.getElementById("invoiceStart").value);

  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
    alert("أدخل نسبة ضريبة صحيحة من 0 إلى 100");
    return;
  }

  if (!Number.isSafeInteger(invoiceNumber) || invoiceNumber < 1) {
    alert("أدخل رقم فاتورة صحيح");
    return;
  }

  settings.currency = document.getElementById("currency").value;
  settings.taxRate = taxRate;

  localStorage.setItem("invoiceNumber", invoiceNumber);

  saveSettings();

  showMessage("تم حفظ إعدادات الفاتورة");

});

// ===================================
// إعدادات الطباعة
// ===================================

function loadPrinterSettings() {

  document.getElementById("paperSize").value = settings.paperSize;
  document.getElementById("showShop").value = settings.showShop;
  document.getElementById("showPhone").value = settings.showPhone;

}

document.getElementById("savePrinter").addEventListener("click", () => {

  settings.paperSize = document.getElementById("paperSize").value;
  settings.showShop = document.getElementById("showShop").value;
  settings.showPhone = document.getElementById("showPhone").value;

  saveSettings();

  showMessage("تم حفظ إعدادات الطباعة");

});

// ===================================
// إدارة المنتجات
// ===================================

function saveProducts() {

  localStorage.setItem(
    "productsDB",
    JSON.stringify(productsDB)
  );

}

function clearProductForm() {

  editingCode = null;

  document.getElementById("productCode").value = "";
  document.getElementById("productName").value = "";
  document.getElementById("productPrice").value = "";
  document.getElementById("productType").value = "piece";
  document.getElementById("productUnit").value = "kg";

  document.getElementById("productCode").disabled = false;

  document.getElementById("saveProduct").textContent = "إضافة المنتج";
  document.getElementById("cancelEdit").hidden = true;

}

function renderProducts(search = "") {

  const tbody = document.getElementById("productsTable");

  tbody.innerHTML = "";

  Object.entries(productsDB).forEach(([code, product]) => {

    const matches =
      code.includes(search) ||
      product.name.toLowerCase().includes(search.toLowerCase());

    if (!matches) return;

    const tr = document.createElement("tr");

    const values = [
      code,
      product.name,
      Number(product.price).toFixed(2),
      product.type === "weight" ? "بالوزن" : "بالقطعة"
    ];

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });

    const actions = document.createElement("td");

    const editBtn = document.createElement("button");
    editBtn.textContent = "تعديل";
    editBtn.className = "action-btn edit-btn";
    editBtn.addEventListener("click", () => editProduct(code));

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "حذف";
    deleteBtn.className = "action-btn delete-btn";
    deleteBtn.addEventListener("click", () => deleteProduct(code));

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    tr.appendChild(actions);

    tbody.appendChild(tr);

  });

}

document.getElementById("saveProduct").addEventListener("click", () => {

  const code = document.getElementById("productCode").value.trim();
  const name = document.getElementById("productName").value.trim();
  const price = Number(document.getElementById("productPrice").value);
  const type = document.getElementById("productType").value;
  const unit = document.getElementById("productUnit").value;

  if (!code || !name || document.getElementById("productPrice").value.trim() === "") {
    alert("من فضلك أكمل بيانات المنتج");
    return;
  }

  if (!Number.isFinite(price) || price < 0) {
    alert("السعر غير صحيح");
    return;
  }

  if (editingCode === null && productsDB[code]) {
    alert("هذا الباركود مسجل بالفعل");
    return;
  }

  if (editingCode !== null && code !== editingCode && productsDB[code]) {
    alert("الباركود الجديد مسجل بالفعل");
    return;
  }

  const product = {
    name,
    price,
    type
  };

  if (type === "weight") {
    product.unit = unit;
  }

  if (editingCode !== null && editingCode !== code) {
    delete productsDB[editingCode];
  }

  productsDB[code] = product;

  saveProducts();
  renderProducts();
  clearProductForm();

  showMessage("تم حفظ المنتج بنجاح");

});

// ===================================
// تعديل منتج
// ===================================

function editProduct(code) {

  const product = productsDB[code];

  if (!product) return;

  editingCode = code;

  document.getElementById("productCode").value = code;
  document.getElementById("productName").value = product.name;
  document.getElementById("productPrice").value = product.price;
  document.getElementById("productType").value = product.type;
  document.getElementById("productUnit").value = product.unit || "kg";

  document.getElementById("productCode").disabled = false;

  document.getElementById("saveProduct").textContent = "حفظ التعديل";
  document.getElementById("cancelEdit").hidden = false;

  document.getElementById("productName").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

}

// ===================================
// حذف منتج
// ===================================

function deleteProduct(code) {

  if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) {
    return;
  }

  delete productsDB[code];

  saveProducts();
  renderProducts();

  if (editingCode === code) {
    clearProductForm();
  }

  showMessage("تم حذف المنتج");

}

// إلغاء التعديل
document.getElementById("cancelEdit").addEventListener("click", clearProductForm);

// البحث عن المنتجات
document.getElementById("searchProduct").addEventListener("input", function() {
  renderProducts(this.value.trim());
});

// ===================================
// النسخ الاحتياطي
// ===================================

document.getElementById("exportBackup").addEventListener("click", () => {

  const backup = {
    productsDB: JSON.parse(localStorage.getItem("productsDB") || "{}"),
    currentCart: JSON.parse(localStorage.getItem("currentCart") || "[]"),
    invoiceNumber: localStorage.getItem("invoiceNumber") || "1001",
    posSettings: settings
  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "POS-Backup-" + new Date().toISOString().slice(0, 10) + ".json";

  link.click();

  URL.revokeObjectURL(url);

  showMessage("تم تصدير النسخة الاحتياطية");

});

// ===================================
// استيراد النسخة الاحتياطية
// ===================================

document.getElementById("importBackup").addEventListener("click", () => {

  const file = document.getElementById("importFile").files[0];

  if (!file) {
    alert("اختر ملف النسخة الاحتياطية أولاً");
    return;
  }

  const reader = new FileReader();

  reader.onload = function(event) {

    try {

      const backup = JSON.parse(event.target.result);

      if (
        !backup ||
        !backup.productsDB ||
        typeof backup.productsDB !== "object" ||
        Array.isArray(backup.productsDB) ||
        !backup.posSettings ||
        typeof backup.posSettings !== "object" ||
        Array.isArray(backup.posSettings)
      ) {
        throw new Error("ملف غير صالح");
      }

      for (const [code, product] of Object.entries(backup.productsDB)) {
        if (
          !product ||
          typeof product.name !== "string" ||
          !Number.isFinite(Number(product.price)) ||
          Number(product.price) < 0 ||
          !["piece", "weight"].includes(product.type)
        ) {
          throw new Error("بيانات المنتجات غير صالحة");
        }
      }

      if (
        backup.currentCart !== undefined &&
        !Array.isArray(backup.currentCart)
      ) {
        throw new Error("بيانات الفاتورة غير صالحة");
      }

      if (
        backup.invoiceNumber !== undefined &&
        (!Number.isSafeInteger(Number(backup.invoiceNumber)) ||
          Number(backup.invoiceNumber) < 1)
      ) {
        throw new Error("رقم الفاتورة غير صالح");
      }

      if (!confirm("سيتم استبدال بيانات المنتجات والإعدادات الحالية. هل تريد المتابعة؟")) {
        return;
      }

      localStorage.setItem(
        "productsDB",
        JSON.stringify(backup.productsDB)
      );

      localStorage.setItem(
        "posSettings",
        JSON.stringify({
          ...defaultSettings,
          ...backup.posSettings
        })
      );

      if (backup.currentCart !== undefined) {
        localStorage.setItem(
          "currentCart",
          JSON.stringify(backup.currentCart)
        );
      }

      if (backup.invoiceNumber !== undefined) {
        localStorage.setItem(
          "invoiceNumber",
          String(backup.invoiceNumber)
        );
      }

      alert("تم استيراد النسخة الاحتياطية بنجاح. سيتم تحديث الصفحة.");

      location.reload();

    } catch(error) {

      alert("تعذر استيراد الملف: " + error.message);

    }

  };

  reader.readAsText(file);

});

// ===================================
// تشغيل الصفحة
// ===================================

loadStoreSettings();
loadInvoiceSettings();
loadPrinterSettings();
renderProducts();
