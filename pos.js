// قاعدة بيانات تجريبية للمنتجات بالباركود
// قاعدة بيانات المنتجات
// قاعدة البيانات الافتراضية للمنتجات
const defaultProductsDB = {

  // المنتجات العادية
  "622100000001": {
    name: "حليب كامل الدسم 1 لتر",
    price: 42.00,
    type: "piece"
  },

  "622100000002": {
    name: "أرز أبيض 1 كجم",
    price: 35.00,
    type: "piece"
  },

  "622100000003": {
    name: "زيت طهي 800 مل",
    price: 65.00,
    type: "piece"
  },

  "622100000004": {
    name: "سكر أبيض 1 كجم",
    price: 32.00,
    type: "piece"
  },

  "111": {
    name: "منتج تجريبي 1",
    price: 10.00,
    type: "piece"
  },

  "222": {
    name: "منتج تجريبي 2",
    price: 25.50,
    type: "piece"
  },

  // المنتجات الموزونة
  "00001": {
    name: "جبنة رومي",
    price: 300.00,
    type: "weight",
    unit: "kg"
  },

  "00002": {
    name: "لحمة",
    price: 450.00,
    type: "weight",
    unit: "kg"
  }

};


// استرجاع المنتجات المحفوظة
let productsDB;

const savedProducts = localStorage.getItem("productsDB");

if (savedProducts) {
  productsDB = JSON.parse(savedProducts);
} else {
  productsDB = { ...defaultProductsDB };

  localStorage.setItem(
    "productsDB",
    JSON.stringify(productsDB)
  );
}


// دالة حفظ المنتجات
function saveProducts() {
  localStorage.setItem(
    "productsDB",
    JSON.stringify(productsDB)
  );
}
let cart = JSON.parse(
  localStorage.getItem("currentCart")
) || [];

function saveCart() {
  localStorage.setItem(
    "currentCart",
    JSON.stringify(cart)
  );
}

// استرجاع رقم الفاتورة المحفوظ
let invoiceNumber = Number(
  localStorage.getItem("invoiceNumber")
) || 1001;
const barcodeInput = document.getElementById("barcodeInput");
const statusMsg = document.getElementById("statusMsg");

// إبقاء التركيز دائمًا على خانة السكانر
document.addEventListener("click", (e) => {
  if (e.target.id !== "paidInput" && e.target.tagName !== "BUTTON") {
    barcodeInput.focus();
  }
});

// استقبال القراءة من السكانر عند ضغط Enter التلقائي
barcodeInput.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    const code = barcodeInput.value.trim();
    if (code) {
      scanProduct(code);
      barcodeInput.value = "";
    }
  }
});

// اختصار لوحة المفاتيح F9 للطباعة السريعة
document.addEventListener("keydown", function (e) {
  if (e.key === "F9") {
    e.preventDefault();
    printAndSave();
  }
});

function scanProduct(code) {
  const product = productsDB[code];
  if (!product) {
    statusMsg.textContent = `الباركود (${code}) غير مسجل في النظام!`;
    statusMsg.className = "status-msg status-err";
    return;
  }

  const existing = cart.find(item => item.code === code);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ code, name: product.name, price: product.price, qty: 1 });
  }

  statusMsg.textContent = `تمت إضافة: ${product.name}`;
  statusMsg.className = "status-msg status-ok";
  saveCart();
  renderCart();
}

function changeQty(code, delta) {
  const item = cart.find(i => i.code === code);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.code !== code);
  }
  saveCart();
  renderCart();
  barcodeInput.focus();
}

function removeItem(code) {
  cart = cart.filter(i => i.code !== code);
  saveCart();
  renderCart();
  barcodeInput.focus();
}

function renderCart() {
  const tbody = document.getElementById("cartBody");
  tbody.innerHTML = "";
  let total = 0;
  let count = 0;

  cart.forEach(item => {
    const rowTotal = item.price * item.qty;
    total += rowTotal;
    count += item.qty;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${item.code}</td>
      <td>${item.name}</td>
      <td>${item.price.toFixed(2)}</td>
      <td>
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty('${item.code}', 1)">+</button>
          <span>${item.qty}</span>
          <button class="qty-btn" onclick="changeQty('${item.code}', -1)">-</button>
        </div>
      </td>
      <td>${rowTotal.toFixed(2)}</td>
      <td><button class="del-btn" onclick="removeItem('${item.code}')">حذف</button></td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById("totalQty").textContent = count;
  document.getElementById("subTotal").textContent = total.toFixed(2);
  document.getElementById("grandTotal").textContent = total.toFixed(2);
  calcChange();
  updatePrintButton();
}

function calcChange() {

  const paidInput = document.getElementById("paidInput");

  // لو مفيش منتجات في الفاتورة
  if (cart.length === 0) {

    paidInput.value = "0";

    document.getElementById("changeAmount").textContent = "0.00";

    return;
  }

  const total = parseFloat(
    document.getElementById("grandTotal").textContent
  ) || 0;

  const paid = parseFloat(paidInput.value) || 0;

  const change = paid > total ? paid - total : 0;

  document.getElementById("changeAmount").textContent =
    change.toFixed(2);
}

function printAndSave() {

  const total = parseFloat(
    document.getElementById("grandTotal").textContent
  ) || 0;

  const paidValue = document.getElementById("paidInput").value.trim();
  const paid = Number(paidValue);

  // التحقق قبل الطباعة
  if (cart.length === 0 || paidValue === "" || !Number.isFinite(paid) || paid < total) {
    alert("يجب إدخال مبلغ مدفوع كافٍ قبل الطباعة!");
    return;
  }

  const change = paid - total;

  document.getElementById("recInvNum").textContent = invoiceNumber;

  document.getElementById("recDate").textContent =
    new Date().toLocaleString("ar-EG");

  document.getElementById("recTotal").textContent =
    total.toFixed(2);

  document.getElementById("recPaid").textContent =
    paid.toFixed(2);

  document.getElementById("recChange").textContent =
    change.toFixed(2);

  const recItems = document.getElementById("recItems");
  recItems.innerHTML = "";

  cart.forEach(item => {
    recItems.innerHTML += `
      <tr>
        <td>${item.name}</td>
        <td>${item.qty}</td>
        <td>${item.price.toFixed(2)}</td>
        <td>${(item.price * item.qty).toFixed(2)}</td>
      </tr>
    `;
  });

  // الطباعة
  window.print();

  // الانتقال لرقم الفاتورة التالي وحفظه
}

function resetInvoice() {

  if (cart.length > 0) {
    const confirmReset = confirm(
      "هل أنت متأكد من إنهاء الفاتورة وبدء فاتورة جديدة؟"
    );

    if (!confirmReset) {
      return;
    }
  }

  // الانتقال لرقم الفاتورة التالي
  invoiceNumber++;

  localStorage.setItem("invoiceNumber", invoiceNumber);

  document.getElementById("invNumber").textContent =
    invoiceNumber;

  // مسح الفاتورة الحالية
  cart = [];
  saveCart();

  document.getElementById("paidInput").value = "0";

  statusMsg.textContent = "";

  renderCart();

  barcodeInput.focus();
}
/////////////////////////////// Ahmed edit
function updatePrintButton() {
  const total = parseFloat(
    document.getElementById("grandTotal").textContent
  ) || 0;

  const paidInput = document.getElementById("paidInput");
  const paidValue = paidInput.value.trim();
  const paid = parseFloat(paidValue);

  const printBtn = document.getElementById("btn-print");

  // شروط تفعيل زر الطباعة
  const canPrint =
    cart.length > 0 &&
    paidValue !== "" &&
    Number.isFinite(paid) &&
    paid >= total;

  printBtn.disabled = !canPrint;
}

document.getElementById("paidInput").addEventListener("input", function () {
  calcChange();
  updatePrintButton();
});

document.getElementById("invNumber").textContent = invoiceNumber;

renderCart();
barcodeInput.focus();

function saveCart() {
  localStorage.setItem(
    "currentCart",
    JSON.stringify(cart)
  );
}
