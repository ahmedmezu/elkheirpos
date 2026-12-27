async function loadDashboard(){
 const message=document.getElementById('dashboardMessage');
 try{
  const response=await fetch('api/dashboard.php');
  const data=await response.json();
  if(!response.ok) throw new Error(data.message||'تعذر تحميل البيانات');
  document.getElementById('todaySales').textContent=Number(data.today.total_sales||0).toFixed(2)+' ج.م';
  document.getElementById('todayInvoices').textContent=data.today.invoices||0;
  document.getElementById('totalProducts').textContent=data.products.total_products||0;
  document.getElementById('lowStock').textContent=data.products.low_stock||0;
  const tbody=document.getElementById('salesTable');tbody.replaceChildren();
  if(!data.recent_sales.length){tbody.innerHTML='<tr><td colspan="3">لا توجد مبيعات محفوظة</td></tr>';return;}
  data.recent_sales.forEach(sale=>{const tr=document.createElement('tr');[sale.invoice_number,new Date(sale.created_at).toLocaleString('ar-EG'),Number(sale.total).toFixed(2)+' ج.م'].forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.appendChild(td);});tbody.appendChild(tr);});
 }catch(error){message.textContent=error.message+' — تأكد من تشغيل XAMPP واستيراد database.sql.';}
}
function goTo(page){window.location.href=page;}
document.getElementById('logoutBtn').addEventListener('click',()=>{if(confirm('هل تريد تسجيل الخروج؟'))window.location.href='index.html';});
loadDashboard();