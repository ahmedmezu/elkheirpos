
// ======================================
// قاعدة بيانات الموردين والمشتريات
// ======================================

const SUPPLIERS_KEY = "suppliersDB";
const SUPPLIER_MOVEMENTS_KEY = "supplierMovements";
const PURCHASES_KEY = "supplierPurchases";

let suppliersDB = JSON.parse(
  localStorage.getItem(SUPPLIERS_KEY) || "{}"
);

let supplierMovements = JSON.parse(
  localStorage.getItem(SUPPLIER_MOVEMENTS_KEY) || "[]"
);

let supplierPurchases = JSON.parse(
  localStorage.getItem(PURCHASES_KEY) || "[]"
);

let productsDB = JSON.parse(
  localStorage.getItem("productsDB") || "{}"
);

let purchaseCart = [];
let editingSupplierId = null;

// ======================================
// الحفظ
// ======================================

function saveSuppliers() {
  localStorage.setItem(
    SUPPLIERS_KEY,
    JSON.stringify(suppliersDB)
  );
}

function saveSupplierMovements() {
  localStorage.setItem(
    SUPPLIER_MOVEMENTS_KEY,
    JSON.stringify(supplierMovements)
  );
}

function savePurchases() {
  localStorage.setItem(
    PURCHASES_KEY,
    JSON.stringify(supplierPurchases)
  );
}

function money(value) {
  return Number(value || 0).toFixed(2);
}

// ======================================
// الرسائل
// ======================================

function notify(message, error = false) {

  const box = document.getElementById("message");

  box.textContent = message;
  box.className = error ? "error" : "";
  box.style.display = "block";

  setTimeout(() => {
    box.style.display = "none";
  }, 3000);

}

// ======================================
// التنقل
// ======================================

document.querySelectorAll(".nav-btn").forEach(button => {

  button.addEventListener("click", () => {

    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.classList.remove("active");
    });

    document.querySelectorAll(".page-section").forEach(section => {
      section.classList.remove("active");
    });

    button.classList.add("active");

    document.getElementById(
      button.dataset.section
    ).classList.add("active");

    refreshPage();

  });

});

// ======================================
// حسابات المورد
// ======================================

function getSupplierBalance(id) {

  let balance = 0;

  supplierMovements.forEach(move => {

    if (move.supplierId !== id) return;

    if (move.type === "purchase") {
      balance += Number(move.amount);
    }

    if (move.type === "payment") {
      balance -= Number(move.amount);
    }

  });

  return balance;

}

function getSupplierTotals(id) {

  let purchases = 0;
  let paid = 0;

  supplierMovements.forEach(move => {

    if (move.supplierId !== id) return;

    if (move.type === "purchase") {
      purchases += Number(move.amount);
    }

    if (move.type === "payment") {
      paid += Number(move.amount);
    }

  });

  return {
    purchases,
    paid,
    balance: purchases - paid
  };

}

// ======================================
// إحصائيات الرئيسية
// ======================================

function renderDashboard() {

  const ids = Object.keys(suppliersDB);

  let totalPurchases = 0;
  let totalPaid = 0;
  let totalDebt = 0;

  ids.forEach(id => {

    const totals = getSupplierTotals(id);

    totalPurchases += totals.purchases;
    totalPaid += totals.paid;
    totalDebt += totals.balance;

  });

  document.getElementById("totalSuppliers").textContent =
    ids.length;

  document.getElementById("totalPurchases").textContent =
    money(totalPurchases);

  document.getElementById("totalPaid").textContent =
    money(totalPaid);

  document.getElementById("totalDebt").textContent =
    money(totalDebt);

  const tbody = document.getElementById("recentTransactions");

  tbody.innerHTML = "";

  supplierMovements.slice(0, 10).forEach(move => {

    const supplier = suppliersDB[move.supplierId];

    const tr = document.createElement("tr");

    const values = [
      move.date,
      supplier ? supplier.name : "مورد محذوف",
      move.type === "purchase" ? "فاتورة شراء" : "سداد",
      money(move.amount)
    ];

    values.forEach(value => {

      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);

    });

    tbody.appendChild(tr);

  });

  if (!supplierMovements.length) {
    tbody.innerHTML =
      '<tr><td colspan="4">لا توجد عمليات حتى الآن</td></tr>';
  }

}

// ======================================
// إضافة مورد
// ======================================

document.getElementById("newSupplierBtn").addEventListener("click", () => {

  editingSupplierId = null;

  document.getElementById("supplierFormTitle").textContent =
    "إضافة مورد جديد";

  document.getElementById("supplierName").value = "";
  document.getElementById("supplierPhone").value = "";
  document.getElementById("supplierAddress").value = "";
  document.getElementById("supplierNotes").value = "";

  document.getElementById("supplierFormCard").hidden = false;

  document.getElementById("supplierName").focus();

});

document.getElementById("cancelSupplier").addEventListener("click", () => {

  document.getElementById("supplierFormCard").hidden = true;
  editingSupplierId = null;

});

// ======================================
// حفظ المورد
// ======================================

document.getElementById("saveSupplier").addEventListener("click", () => {

  const name = document.getElementById("supplierName").value.trim();
  const phone = document.getElementById("supplierPhone").value.trim();
  const address = document.getElementById("supplierAddress").value.trim();
  const notes = document.getElementById("supplierNotes").value.trim();

  if (!name) {
    notify("اكتب اسم المورد", true);
    return;
  }

  const id = editingSupplierId || (
    "SUP-" + Date.now()
  );

  suppliersDB[id] = {
    id,
    name,
    phone,
    address,
    notes
  };

  saveSuppliers();

  document.getElementById("supplierFormCard").hidden = true;

  editingSupplierId = null;

  refreshPage();

  notify("تم حفظ بيانات المورد بنجاح");

});

// ======================================
// تعديل مورد
// ======================================

function editSupplier(id) {

  const supplier = suppliersDB[id];

  if (!supplier) return;

  editingSupplierId = id;

  document.getElementById("supplierName").value =
    supplier.name;

  document.getElementById("supplierPhone").value =
    supplier.phone || "";

  document.getElementById("supplierAddress").value =
    supplier.address || "";

  document.getElementById("supplierNotes").value =
    supplier.notes || "";

  document.getElementById("supplierFormTitle").textContent =
    "تعديل بيانات المورد";

  document.getElementById("supplierFormCard").hidden = false;

  document.getElementById("supplierName").focus();

}

// ======================================
// حذف مورد
// ======================================

function deleteSupplier(id) {

  const totals = getSupplierTotals(id);

  const hasHistory = supplierMovements.some(
    move => move.supplierId === id
  );

  if (hasHistory || Math.abs(totals.balance) > 0.000001) {
    notify("لا يمكن حذف مورد لديه فواتير أو حركات مالية. احتفظ بسجله.", true);
    return;
  }

  if (!confirm("هل تريد حذف هذا المورد؟")) return;

  delete suppliersDB[id];

  saveSuppliers();

  refreshPage();

  notify("تم حذف المورد");

}

// ======================================
// عرض الموردين
// ======================================

function renderSuppliers(search = "") {

  const tbody = document.getElementById("suppliersTable");

  tbody.innerHTML = "";

  Object.values(suppliersDB).forEach(supplier => {

    const text = (
      supplier.name + " " + (supplier.phone || "")
    ).toLowerCase();

    if (!text.includes(search.toLowerCase())) return;

    const totals = getSupplierTotals(supplier.id);

    const tr = document.createElement("tr");

    const values = [
      supplier.name,
      supplier.phone || "-",
      money(totals.purchases),
      money(totals.paid),
      money(totals.balance)
    ];

    values.forEach(value => {

      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);

    });

    const actions = document.createElement("td");

    const edit = document.createElement("button");

    edit.className = "action-btn edit-btn";
    edit.textContent = "تعديل";

    edit.addEventListener("click", () => {
      editSupplier(supplier.id);
    });

    const account = document.createElement("button");

    account.className = "action-btn account-btn";
    account.textContent = "الحساب";

    account.addEventListener("click", () => {
      document.getElementById("accountSupplier").value =
        supplier.id;

      showSection("accounts");
      renderAccount(supplier.id);
    });

    const del = document.createElement("button");

    del.className = "action-btn delete-btn";
    del.textContent = "حذف";

    del.addEventListener("click", () => {
      deleteSupplier(supplier.id);
    });

    actions.append(edit, account, del);

    tr.appendChild(actions);

    tbody.appendChild(tr);

  });

  if (!tbody.innerHTML) {
    tbody.innerHTML =
      '<tr><td colspan="6">لا يوجد موردون</td></tr>';
  }

}

// ======================================
// تحديث قوائم الاختيار
// ======================================

function fillSupplierSelects() {

  const ids = [
    "purchaseSupplier",
    "paymentSupplier",
    "accountSupplier"
  ];

  ids.forEach(id => {

    const select = document.getElementById(id);

    const previous = select.value;

    select.innerHTML = '<option value="">اختر المورد</option>';

    Object.values(suppliersDB).forEach(supplier => {

      const option = document.createElement("option");

      option.value = supplier.id;
      option.textContent = supplier.name;

      select.appendChild(option);

    });

    if (suppliersDB[previous]) {
      select.value = previous;
    }

  });

}

function fillProductSelect() {

  const select = document.getElementById("purchaseProduct");

  const previous = select.value;

  select.innerHTML = '<option value="">اختر المنتج</option>';

  Object.entries(productsDB).forEach(([code, product]) => {

    const option = document.createElement("option");

    option.value = code;
    option.textContent = product.name + " - " + code;

    select.appendChild(option);

  });

  if (productsDB[previous]) {
    select.value = previous;
  }

}

// ======================================
// اختيار المنتج في فاتورة الشراء
// ======================================

document.getElementById("purchaseProduct").addEventListener("change", function() {

  const code = this.value;

  if (!code || !productsDB[code]) return;

  document.getElementById("purchasePrice").value =
    productsDB[code].purchasePrice ?? "";

});

// ======================================
// إضافة منتج إلى فاتورة الشراء
// ======================================

document.getElementById("addPurchaseItem").addEventListener("click", () => {

  const code = document.getElementById("purchaseProduct").value;

  const qtyValue = document.getElementById("purchaseQty").value;
  const priceValue = document.getElementById("purchasePrice").value;

  const qty = Number(qtyValue);
  const price = Number(priceValue);

  if (!code || !productsDB[code]) {
    notify("اختر المنتج", true);
    return;
  }

  if (
    qtyValue.trim() === "" ||
    !Number.isFinite(qty) ||
    qty <= 0
  ) {
    notify("أدخل كمية صحيحة", true);
    return;
  }

  if (
    priceValue.trim() === "" ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    notify("أدخل سعر شراء صحيح", true);
    return;
  }

  const existing = purchaseCart.find(item => item.code === code);

  if (existing) {

    existing.qty += qty;
    existing.price = price;

  } else {

    purchaseCart.push({
      code,
      name: productsDB[code].name,
      qty,
      price
    });

  }

  document.getElementById("purchaseQty").value = "";
  document.getElementById("purchasePrice").value = "";

  renderPurchaseCart();

});

// ======================================
// عرض فاتورة الشراء المؤقتة
// ======================================

function renderPurchaseCart() {

  const tbody = document.getElementById("purchaseItems");

  tbody.innerHTML = "";

  purchaseCart.forEach((item, index) => {

    const tr = document.createElement("tr");

    const values = [
      item.name,
      item.qty,
      money(item.price),
      money(item.qty * item.price)
    ];

    values.forEach(value => {

      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);

    });

    const td = document.createElement("td");

    const button = document.createElement("button");

    button.className = "action-btn delete-btn";
    button.textContent = "حذف";

    button.addEventListener("click", () => {

      purchaseCart.splice(index, 1);
      renderPurchaseCart();

    });

    td.appendChild(button);
    tr.appendChild(td);

    tbody.appendChild(tr);

  });

  if (!purchaseCart.length) {
    tbody.innerHTML =
      '<tr><td colspan="5">لم تتم إضافة منتجات</td></tr>';
  }

  const total = getPurchaseTotal();

  document.getElementById("purchaseTotal").textContent =
    money(total);

  updatePurchaseRemaining();

}

function getPurchaseTotal() {

  return purchaseCart.reduce(
    (sum, item) => sum + item.qty * item.price,
    0
  );

}

function updatePurchaseRemaining() {

  const total = getPurchaseTotal();

  const paidValue = document.getElementById("purchasePaid").value;
  const paid = Number(paidValue) || 0;

  document.getElementById("purchaseRemaining").textContent =
    money(total - paid);

}

document.getElementById("purchasePaid").addEventListener(
  "input",
  updatePurchaseRemaining
);

// ======================================
// حفظ فاتورة شراء
// ======================================

document.getElementById("savePurchase").addEventListener("click", () => {

  const supplierId =
    document.getElementById("purchaseSupplier").value;

  const reference =
    document.getElementById("purchaseReference").value.trim();

  const paidValue =
    document.getElementById("purchasePaid").value;

  const paid = Number(paidValue);

  if (!suppliersDB[supplierId]) {
    notify("اختر المورد أولاً", true);
    return;
  }

  if (!purchaseCart.length) {
    notify("أضف منتجاً واحداً على الأقل", true);
    return;
  }

  const total = getPurchaseTotal();

  if (
    paidValue.trim() === "" ||
    !Number.isFinite(paid) ||
    paid < 0 ||
    paid > total + 0.000001
  ) {
    notify("المبلغ المدفوع غير صحيح", true);
    return;
  }

  // التأكد من وجود قاعدة المخزون
  let inventoryDB = JSON.parse(
    localStorage.getItem("inventoryDB") || "{}"
  );

  let inventoryMovements = JSON.parse(
    localStorage.getItem("inventoryMovements") || "[]"
  );

  // تجهيز فاتورة الشراء
  const purchaseId = "PUR-" + Date.now();

  const items = purchaseCart.map(item => ({
    ...item
  }));

  const purchase = {
    id: purchaseId,
    supplierId,
    reference,
    items,
    total,
    paid,
    remaining: total - paid,
    date: new Date().toLocaleString("ar-EG")
  };

  // زيادة المخزون وتسجيل حركة الوارد
  items.forEach(item => {

    if (!inventoryDB[item.code]) {
      inventoryDB[item.code] = {
        qty: 0,
        min: 5
      };
    }

    inventoryDB[item.code].qty += item.qty;

    inventoryMovements.unshift({
      code: item.code,
      name: item.name,
      type: "وارد",
      qty: item.qty,
      date: purchase.date,
      note: "فاتورة شراء " + purchaseId
    });

    // حفظ آخر سعر شراء للمنتج
    productsDB[item.code].purchasePrice = item.price;

  });

  // تسجيل الفاتورة
  supplierPurchases.unshift(purchase);

  supplierMovements.unshift({
    id: purchaseId,
    supplierId,
    type: "purchase",
    amount: total,
    date: purchase.date,
    note: reference
      ? "فاتورة المورد رقم " + reference
      : "فاتورة شراء " + purchaseId
  });

  // تسجيل المبلغ المدفوع إن وجد
  if (paid > 0) {

    supplierMovements.unshift({
      id: "PAY-" + Date.now(),
      supplierId,
      type: "payment",
      amount: paid,
      date: purchase.date,
      note: "دفعة مع فاتورة شراء " + purchaseId
    });

  }

  // حفظ كل البيانات
  localStorage.setItem(
    "inventoryDB",
    JSON.stringify(inventoryDB)
  );

  localStorage.setItem(
    "inventoryMovements",
    JSON.stringify(inventoryMovements)
  );

  localStorage.setItem(
    "productsDB",
    JSON.stringify(productsDB)
  );

  savePurchases();
  saveSupplierMovements();

  // تنظيف الفاتورة
  purchaseCart = [];

  document.getElementById("purchaseReference").value = "";
  document.getElementById("purchasePaid").value = "0";

  renderPurchaseCart();

  refreshPage();

  notify("تم حفظ فاتورة الشراء وزيادة المخزون بنجاح");

});

// ======================================
// عرض المستحقات عند اختيار المورد
// ======================================

function updatePaymentBalance() {

  const id = document.getElementById("paymentSupplier").value;

  const balance = id
    ? getSupplierBalance(id)
    : 0;

  document.getElementById("supplierBalance").textContent =
    money(balance);

}

document.getElementById("paymentSupplier").addEventListener(
  "change",
  updatePaymentBalance
);

// ======================================
// تسجيل سداد المورد
// ======================================

document.getElementById("savePayment").addEventListener("click", () => {

  const supplierId =
    document.getElementById("paymentSupplier").value;

  const amountValue =
    document.getElementById("paymentAmount").value;

  const amount = Number(amountValue);

  const method =
    document.getElementById("paymentMethod").value;

  const note =
    document.getElementById("paymentNote").value.trim();

  if (!suppliersDB[supplierId]) {
    notify("اختر المورد", true);
    return;
  }

  if (
    amountValue.trim() === "" ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    notify("أدخل مبلغ سداد صحيح", true);
    return;
  }

  const balance = getSupplierBalance(supplierId);

  if (amount > balance + 0.000001) {
    notify("مبلغ السداد أكبر من المستحق على المورد", true);
    return;
  }

  supplierMovements.unshift({

    id: "PAY-" + Date.now(),
    supplierId,
    type: "payment",
    amount,
    method,
    date: new Date().toLocaleString("ar-EG"),
    note

  });

  saveSupplierMovements();

  document.getElementById("paymentAmount").value = "";
  document.getElementById("paymentNote").value = "";

  updatePaymentBalance();
  refreshPage();

  notify("تم تسجيل السداد بنجاح");

});

// ======================================
// كشف حساب المورد
// ======================================

function renderAccount(supplierId) {

  const tbody = document.getElementById("accountTable");

  tbody.innerHTML = "";

  if (!suppliersDB[supplierId]) {

    document.getElementById("accountPurchases").textContent = "0.00";
    document.getElementById("accountPaid").textContent = "0.00";
    document.getElementById("accountBalance").textContent = "0.00";

    tbody.innerHTML =
      '<tr><td colspan="5">اختر المورد لعرض كشف الحساب</td></tr>';

    return;

  }

  const totals = getSupplierTotals(supplierId);

  document.getElementById("accountPurchases").textContent =
    money(totals.purchases);

  document.getElementById("accountPaid").textContent =
    money(totals.paid);

  document.getElementById("accountBalance").textContent =
    money(totals.balance);

  const entries = supplierMovements
    .filter(move => move.supplierId === supplierId)
    .slice()
    .reverse();

  entries.forEach(move => {

    const tr = document.createElement("tr");

    const isPurchase = move.type === "purchase";

    const values = [
      move.date,
      isPurchase ? "فاتورة شراء" : "سداد",
      move.note || "-",
      isPurchase ? money(move.amount) : "0.00",
      isPurchase ? "0.00" : money(move.amount)
    ];

    values.forEach(value => {

      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);

    });

    tbody.appendChild(tr);

  });

  if (!entries.length) {
    tbody.innerHTML =
      '<tr><td colspan="5">لا توجد حركات مالية لهذا المورد</td></tr>';
  }

}

document.getElementById("accountSupplier").addEventListener(
  "change",
  function() {
    renderAccount(this.value);
  }
);

// ======================================
// تغيير القسم من زر كشف الحساب
// ======================================

function showSection(id) {

  document.querySelectorAll(".nav-btn").forEach(btn => {

    btn.classList.toggle(
      "active",
      btn.dataset.section === id
    );

  });

  document.querySelectorAll(".page-section").forEach(section => {

    section.classList.toggle(
      "active",
      section.id === id
    );

  });

}

// ======================================
// البحث عن المورد
// ======================================

document.getElementById("searchSupplier").addEventListener(
  "input",
  function() {
    renderSuppliers(this.value.trim());
  }
);

// ======================================
// تحديث الصفحة
// ======================================

function refreshPage() {

  // تحديث المنتجات من قاعدة الكاشير
  productsDB = JSON.parse(
    localStorage.getItem("productsDB") || "{}"
  );

  renderDashboard();

  renderSuppliers(
    document.getElementById("searchSupplier").value.trim()
  );

  fillSupplierSelects();
  fillProductSelect();

  renderPurchaseCart();

  updatePaymentBalance();

  const accountId =
    document.getElementById("accountSupplier").value;

  renderAccount(accountId);

}

// ======================================
// تشغيل الصفحة
// ======================================

refreshPage();
