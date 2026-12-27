const API_PRODUCTS='api/products.php';
const API_SALES='api/sales.php';
let productsDB=[];
let cart=JSON.parse(localStorage.getItem('currentCart')||'[]');
let invoiceNumber=Number(localStorage.getItem('invoiceNumber'))||1001;
const barcodeInput=document.getElementById('barcodeInput');
const statusMsg=document.getElementById('statusMsg');
const money=n=>Number(n||0).toFixed(2);
async function api(url, options={}) {
 const response=await fetch(url,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});
 const data=await response.json().catch(()=>({}));
 if(!response.ok) throw new Error(data.message||'تعذر الاتصال بالسيرفر المحلي.');
 return data;
}
async function loadProducts() {
 try { const data=await api(API_PRODUCTS); productsDB=data.products||[]; statusMsg.textContent='تم تحميل المنتجات من قاعدة البيانات.'; statusMsg.className='status-msg status-ok'; }
 catch(e) { statusMsg.textContent=e.message; statusMsg.className='status-msg status-err'; }
}
function saveCart(){localStorage.setItem('currentCart',JSON.stringify(cart));}
function findProduct(term){term=term.trim().toLowerCase();return productsDB.find(p=>String(p.barcode).toLowerCase()===term)||productsDB.find(p=>p.name.toLowerCase().includes(term));}
function scanProduct(code){
 const p=findProduct(code);
 if(!p){statusMsg.textContent='المنتج غير موجود في قاعدة البيانات.';statusMsg.className='status-msg status-err';return;}
 const existing=cart.find(i=>String(i.code)===String(p.barcode));
 if(existing) existing.qty+=1;
 else cart.push({code:p.barcode,name:p.name,price:Number(p.selling_price),qty:1});
 statusMsg.textContent='تمت إضافة: '+p.name;statusMsg.className='status-msg status-ok';saveCart();renderCart();
}
barcodeInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const value=barcodeInput.value.trim();if(value){scanProduct(value);barcodeInput.value='';}}});
document.getElementById('productSearch').addEventListener('input',e=>renderSearch(e.target.value));
function renderSearch(term){
 const results=document.getElementById('productResults');results.replaceChildren();
 if(!term.trim()) return;
 const matches=productsDB.filter(p=>p.name.toLowerCase().includes(term.toLowerCase())||String(p.barcode).includes(term)).slice(0,12);
 matches.forEach(p=>{const b=document.createElement('button');b.type='button';b.className='search-result';b.textContent=p.name+' — '+p.barcode+' — '+money(p.selling_price)+' ج.م';b.onclick=()=>{scanProduct(p.barcode);document.getElementById('productSearch').value='';results.replaceChildren();barcodeInput.focus();};results.appendChild(b);});
}
function changeQty(code,delta){const item=cart.find(i=>String(i.code)===String(code));if(!item)return;item.qty+=delta;if(item.qty<=0)cart=cart.filter(i=>String(i.code)!==String(code));saveCart();renderCart();}
function removeItem(code){cart=cart.filter(i=>String(i.code)!==String(code));saveCart();renderCart();}
function renderCart(){
 const tbody=document.getElementById('cartBody');tbody.replaceChildren();let total=0,count=0;
 cart.forEach(item=>{
  const line=Number(item.price)*Number(item.qty);total+=line;count+=Number(item.qty);
  const tr=document.createElement('tr');
  [item.code,item.name,money(item.price)].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.appendChild(td);});
  const qty=document.createElement('td');const plus=document.createElement('button');plus.textContent='+';plus.onclick=()=>changeQty(item.code,1);const val=document.createElement('span');val.textContent=item.qty;const minus=document.createElement('button');minus.textContent='-';minus.onclick=()=>changeQty(item.code,-1);qty.append(plus,val,minus);tr.appendChild(qty);
  const lineTd=document.createElement('td');lineTd.textContent=money(line);tr.appendChild(lineTd);
  const delTd=document.createElement('td');const del=document.createElement('button');del.textContent='حذف';del.onclick=()=>removeItem(item.code);delTd.appendChild(del);tr.appendChild(delTd);tbody.appendChild(tr);
 });
 document.getElementById('totalQty').textContent=count;document.getElementById('subTotal').textContent=money(total);document.getElementById('grandTotal').textContent=money(total);calcChange();updatePrintButton();
}
function calcChange(){
 const paidInput=document.getElementById('paidInput');const total=Number(document.getElementById('grandTotal').textContent)||0;const paid=Number(paidInput.value)||0;
 document.getElementById('changeAmount').textContent=money(Math.max(0,paid-total));updatePrintButton();
}
function updatePrintButton(){const total=Number(document.getElementById('grandTotal').textContent)||0;const paid=Number(document.getElementById('paidInput').value);document.getElementById('btn-print').disabled=cart.length===0||!Number.isFinite(paid)||paid<total;}
document.getElementById('paidInput').addEventListener('input',calcChange);
async function printAndSave(){
 const total=Number(document.getElementById('grandTotal').textContent)||0;const paid=Number(document.getElementById('paidInput').value);
 if(!cart.length||!Number.isFinite(paid)||paid<total){alert('أدخل مبلغًا مدفوعًا كافيًا.');return;}
 const btn=document.getElementById('btn-print');btn.disabled=true;
 try{
  const result=await api(API_SALES,{method:'POST',body:JSON.stringify({paid,items:cart.map(i=>({barcode:i.code,quantity:i.qty}))})});
  document.getElementById('recInvNum').textContent=result.invoice_number;
  document.getElementById('recDate').textContent=new Date().toLocaleString('ar-EG');
  document.getElementById('recTotal').textContent=money(result.total);
  document.getElementById('recPaid').textContent=money(result.paid);
  document.getElementById('recChange').textContent=money(result.change);
  const rec=document.getElementById('recItems');rec.replaceChildren();
  cart.forEach(i=>{const tr=document.createElement('tr');[i.name,i.qty,money(i.price),money(i.price*i.qty)].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.appendChild(td);});rec.appendChild(tr);});
  statusMsg.textContent='تم حفظ الفاتورة في قاعدة البيانات. افتح نافذة الطباعة.';statusMsg.className='status-msg status-ok';
  window.print();
  cart=[];saveCart();invoiceNumber++;localStorage.setItem('invoiceNumber',invoiceNumber);document.getElementById('invNumber').textContent=invoiceNumber;document.getElementById('paidInput').value='0';renderCart();await loadProducts();
 }catch(error){alert(error.message);statusMsg.textContent='لم يتم حفظ الفاتورة؛ لم يتم مسح السلة.';statusMsg.className='status-msg status-err';}
 finally{updatePrintButton();}
}
function resetInvoice(){if(cart.length&&!confirm('هل تريد مسح الفاتورة الحالية دون حفظها؟'))return;cart=[];saveCart();document.getElementById('paidInput').value='0';renderCart();barcodeInput.focus();}
document.addEventListener('keydown',e=>{if(e.key==='F9'){e.preventDefault();printAndSave();}});
document.getElementById('invNumber').textContent=invoiceNumber;
renderCart();loadProducts();barcodeInput.focus();