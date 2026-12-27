
// ======================================
// قاعدة بيانات المخزون
// ======================================

const STOCK_KEY = "inventoryDB";
const MOVEMENTS_KEY = "inventoryMovements";

let productsDB = JSON.parse(
  localStorage.getItem("productsDB") || "{}"
);

let inventoryDB = JSON.parse(
  localStorage.getItem(STOCK_KEY) || "{}"
);

let movements = JSON.parse(
  localStorage.getItem(MOVEMENTS_KEY) || "[]"
);

// إضافة المنتجات القديمة للمخزون تلقائيا
// الكمية الابتدائية = صفر حتى يتم إدخال الكمية الفعلية
Object.keys(productsDB).forEach(code => {
  if (!inventoryDB[code]) {
    inventoryDB[code] = {
      qty: 0,
      min: 5
    };
  }
});

function saveInventory() {
  localStorage.setItem(
    STOCK_KEY,
    JSON.stringify(inventoryDB)
  );
}

function saveMovements() {
  localStorage.setItem(
    MOVEMENTS_KEY,
    JSON.stringify(movements)
  );
}

saveInventory();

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
  }, 2500);
}

// ======================================
// التنقل بين الأقسام
// ======================================

document.querySelectorAll(".nav-btn").forEach(button => {

  button.addEventListener("click", () => {

    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.classList.remove("active");
    });

    document.querySelectorAll(".inventory-section").forEach(section => {
      section.classList.remove("active");
    });

    button.classList.add("active");

    document.getElementById(
      button.dataset.section
    ).classList.add("active");

    refreshInventory();

  });

});

// ======================================
// تحديد حالة المخزون
// ======================================

function getStockStatus(code) {

  const stock = inventoryDB[code] || {
    qty: 0,
    min: 5
  };

  if (stock.qty <= 0) {
    return {
      text: "نفد المخزون",
      className: "empty"
    };
  }

  if (stock.qty <= stock.min) {
    return {
      text: "مخزون منخفض",
      className: "low"
    };
  }

  return {
    text: "متوفر",
    className: "ok"
  };

}

// ======================================
// تحديث الإحصائيات
// ======================================

function renderDashboard() {

  const codes = Object.keys(productsDB);

  let totalQty = 0;
  let lowCount = 0;

  codes.forEach(code => {

    const stock = inventoryDB[code] || {
      qty: 0,
      min: 5
    };

    totalQty += Number(stock.qty) || 0;

    if (stock.qty <= stock.min) {
      lowCount++;
    }

  });

  document.getElementById("totalProducts").textContent =
    codes.length;

  document.getElementById("totalQty").textContent =
    totalQty.toLocaleString("en-US");

  document.getElementById("lowCount").textContent =
    lowCount;

  document.getElementById("movementCount").textContent =
    movements.length;

  const recent = document.getElementById("recentMovements");

  recent.innerHTML = "";

  movements.slice(0, 8).forEach(move => {

    const tr = document.createElement("tr");

    [
      move.date,
      move.name,
      move.type,
      move.qty
    ].forEach(value => {

      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);

    });

    recent.appendChild(tr);

  });

  if (movements.length === 0) {
    recent.innerHTML =
      '<tr><td colspan="4">لا توجد حركات حتى الآن</td></tr>';
  }

}

// ======================================
// عرض جدول المخزون
// ======================================

function renderStock(search = "") {

  const tbody = document.getElementById("stockTable");

  tbody.innerHTML = "";

  Object.entries(productsDB).forEach(([code, product]) => {

    const matches =
      code.includes(search) ||
      product.name.toLowerCase().includes(search.toLowerCase());

    if (!matches) return;

    const stock = inventoryDB[code] || {
      qty: 0,
      min: 5
    };

    const status = getStockStatus(code);

    const tr = document.createElement("tr");

    const values = [
      code,
      product.name,
      Number(product.price).toFixed(2),
      stock.qty,
      stock.min
    ];

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });

    const statusTd = document.createElement("td");

    const badge = document.createElement("span");
    badge.className = "status " + status.className;
    badge.textContent = status.text;

    statusTd.appendChild(badge);
    tr.appendChild(statusTd);

    const actionTd = document.createElement("td");

    const button = document.createElement("button");

    button.className = "small-btn stock-btn";
    button.textContent = "تعديل المخزون";

    button.addEventListener("click", () => {
      openStockModal(code);
    });

    actionTd.appendChild(button);
    tr.appendChild(actionTd);

    tbody.appendChild(tr);

  });

  if (tbody.innerHTML === "") {
    tbody.innerHTML =
      '<tr><td colspan="7">لا توجد منتجات</td></tr>';
  }

}

// ======================================
// عرض المنتجات الناقصة
// ======================================

function renderLowStock() {

  const tbody = document.getElementById("lowStockTable");

  tbody.innerHTML = "";

  Object.entries(productsDB).forEach(([code, product]) => {

    const stock = inventoryDB[code] || {
      qty: 0,
      min: 5
    };

    if (stock.qty > stock.min) return;

    const tr = document.createElement("tr");

    const values = [
      code,
      product.name,
      stock.qty,
      stock.min
    ];

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });

    const td = document.createElement("td");

    const button = document.createElement("button");

    button.className = "small-btn stock-btn";
    button.textContent = "إضافة كمية";

    button.addEventListener("click", () => {
      openStockModal(code);
    });

    td.appendChild(button);
    tr.appendChild(td);

    tbody.appendChild(tr);

  });

  if (tbody.innerHTML === "") {
    tbody.innerHTML =
      '<tr><td colspan="5">لا توجد منتجات ناقصة 🎉</td></tr>';
  }

}

// ======================================
// فتح نافذة تعديل المخزون
// ======================================

function openStockModal(code = "") {

  const select = document.getElementById("stockProduct");

  select.innerHTML = "";

  Object.entries(productsDB).forEach(([productCode, product]) => {

    const option = document.createElement("option");

    option.value = productCode;
    option.textContent = product.name + " - " + productCode;

    select.appendChild(option);

  });

  if (code && productsDB[code]) {
    select.value = code;
  }

  const stock = inventoryDB[select.value] || {
    qty: 0,
    min: 5
  };

  document.getElementById("movementType").value = "in";
  document.getElementById("movementQty").value = "";
  document.getElementById("minStock").value = stock.min;
  document.getElementById("movementNote").value = "";

  document.getElementById("modalTitle").textContent =
    "إضافة أو صرف مخزون";

  document.getElementById("stockModal").classList.add("show");

}

// ======================================
// تحديث حد التنبيه عند تغيير المنتج
// ======================================

document.getElementById("stockProduct").addEventListener("change", function() {

  const stock = inventoryDB[this.value] || {
    qty: 0,
    min: 5
  };

  document.getElementById("minStock").value = stock.min;

});

// ======================================
// إغلاق النافذة
// ======================================

function closeStockModal() {
  document.getElementById("stockModal").classList.remove("show");
}

document.getElementById("closeModal").addEventListener(
  "click",
  closeStockModal
);

document.getElementById("addStockBtn").addEventListener(
  "click",
  () => openStockModal()
);

// ======================================
// حفظ حركة المخزون
// ======================================

document.getElementById("saveMovement").addEventListener("click", () => {

  const code = document.getElementById("stockProduct").value;

  const type = document.getElementById("movementType").value;

  const qtyValue = document.getElementById("movementQty").value;
  const qty = Number(qtyValue);

  const minValue = document.getElementById("minStock").value;
  const min = Number(minValue);

  const note = document.getElementById("movementNote").value.trim();

  if (!productsDB[code]) {
    notify("المنتج غير موجود", true);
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
    minValue.trim() === "" ||
    !Number.isFinite(min) ||
    min < 0
  ) {
    notify("حد التنبيه غير صحيح", true);
    return;
  }

  if (!inventoryDB[code]) {
    inventoryDB[code] = {
      qty: 0,
      min: 5
    };
  }

  const stock = inventoryDB[code];

  if (type === "out" && qty > stock.qty) {
    notify("الكمية المطلوبة أكبر من المخزون المتاح", true);
    return;
  }

  if (type === "in") {
    stock.qty += qty;
  } else {
    stock.qty -= qty;
  }

  stock.min = min;

  movements.unshift({

    code,
    name: productsDB[code].name,
    type: type === "in" ? "وارد" : "صرف",
    qty,
    date: new Date().toLocaleString("ar-EG"),
    note

  });

  saveInventory();
  saveMovements();

  closeStockModal();
  refreshInventory();

  notify("تم تسجيل حركة المخزون بنجاح");

});

// ======================================
// سجل الحركات
// ======================================

function renderMovements(search = "") {

  const tbody = document.getElementById("movementTable");

  tbody.innerHTML = "";

  movements.forEach(move => {

    const text = (
      move.code + " " +
      move.name + " " +
      move.type + " " +
      move.note
    ).toLowerCase();

    if (!text.includes(search.toLowerCase())) return;

    const tr = document.createElement("tr");

    [
      move.date,
      move.code,
      move.name,
      move.type,
      move.qty,
      move.note || "-"
    ].forEach(value => {

      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);

    });

    tbody.appendChild(tr);

  });

  if (tbody.innerHTML === "") {
    tbody.innerHTML =
      '<tr><td colspan="6">لا توجد حركات</td></tr>';
  }

}

// ======================================
// البحث
// ======================================

document.getElementById("searchStock").addEventListener("input", function() {
  renderStock(this.value.trim());
});

document.getElementById("searchMovement").addEventListener("input", function() {
  renderMovements(this.value.trim());
});

// ======================================
// تحديث جميع الأقسام
// ======================================

function refreshInventory() {

  renderDashboard();
  renderStock(document.getElementById("searchStock").value.trim());
  renderMovements(document.getElementById("searchMovement").value.trim());
  renderLowStock();

}

// ======================================
// ربط المخزون بالمبيعات
// ======================================

// تستدعى مرة واحدة عند إتمام بيع الفاتورة.
// ترجع false إذا لم تتوفر كمية كافية.

function deductSaleFromInventory(cart, invoiceId) {

  let processed = JSON.parse(
    localStorage.getItem("processedStockInvoices") || "[]"
  );

  if (processed.includes(String(invoiceId))) {
    return true;
  }

  // التحقق من توفر جميع الكميات قبل الخصم
  for (const item of cart) {

    const stock = inventoryDB[item.code];

    if (!stock || stock.qty < item.qty) {
      notify("المخزون غير كافٍ للمنتج: " + item.name, true);
      return false;
    }

  }

  // خصم الكميات
  cart.forEach(item => {

    inventoryDB[item.code].qty -= item.qty;

    movements.unshift({
      code: item.code,
      name: item.name,
      type: "بيع",
      qty: item.qty,
      date: new Date().toLocaleString("ar-EG"),
      note: "فاتورة رقم " + invoiceId
    });

  });

  processed.push(String(invoiceId));

  localStorage.setItem(
    "processedStockInvoices",
    JSON.stringify(processed)
  );

  saveInventory();
  saveMovements();

  return true;

}

// ======================================
// إعادة الكميات عند إلغاء فاتورة مخصومة
// ======================================

function restoreSaleToInventory(cart, invoiceId) {

  const processed = JSON.parse(
    localStorage.getItem("processedStockInvoices") || "[]"
  );

  const id = String(invoiceId);

  if (!processed.includes(id)) {
    return false;
  }

  cart.forEach(item => {

    if (!inventoryDB[item.code]) {
      inventoryDB[item.code] = {
        qty: 0,
        min: 5
      };
    }

    inventoryDB[item.code].qty += item.qty;

    movements.unshift({
      code: item.code,
      name: item.name,
      type: "مرتجع",
      qty: item.qty,
      date: new Date().toLocaleString("ar-EG"),
      note: "إلغاء فاتورة رقم " + invoiceId
    });

  });

  localStorage.setItem(
    "processedStockInvoices",
    JSON.stringify(processed.filter(x => x !== id))
  );

  saveInventory();
  saveMovements();

  return true;

}

// ======================================
// تشغيل الصفحة
// ======================================

refreshInventory();
