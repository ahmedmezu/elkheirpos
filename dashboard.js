
// بيانات مبيعات تجريبية

const sales = [
    {
        id: "INV-001",
        date: "2026-12-26",
        total: "350 ج.م",
        status: "مكتملة"
    },
    {
        id: "INV-002",
        date: "2026-12-26",
        total: "520 ج.م",
        status: "مكتملة"
    },
    {
        id: "INV-003",
        date: "2026-12-26",
        total: "180 ج.م",
        status: "مكتملة"
    }
];

const table = document.getElementById("salesTable");

sales.forEach(sale => {

    const row = document.createElement("tr");

    [sale.id, sale.date, sale.total, sale.status]
        .forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

    table.appendChild(row);
});

// التنقل بين الصفحات

function goTo(page) {
    window.location.href = page;
}

// تسجيل الخروج

document.getElementById("logoutBtn").addEventListener("click", () => {

    if (confirm("هل تريد تسجيل الخروج؟")) {
        window.location.href = "index.html";
    }

});
