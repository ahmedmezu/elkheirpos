<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';

function respond($data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(['message' => 'طريقة الطلب غير مدعومة.'], 405);
$data = json_decode(file_get_contents('php://input'), true);
$items = $data['items'] ?? [];
$paid = filter_var($data['paid'] ?? 0, FILTER_VALIDATE_FLOAT);
if (!is_array($items) || count($items) === 0 || $paid === false || $paid < 0) respond(['message' => 'بيانات الفاتورة غير صحيحة.'], 422);

try {
    $pdo->beginTransaction();
    $total = 0;
    $prepared = [];
    $find = $pdo->prepare("SELECT id, barcode, name, selling_price, quantity FROM products WHERE barcode=? FOR UPDATE");
    foreach ($items as $item) {
        $barcode = trim((string)($item['barcode'] ?? ''));
        $qty = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_FLOAT);
        if ($barcode === '' || $qty === false || $qty <= 0) throw new RuntimeException('يوجد صنف أو كمية غير صحيحة في الفاتورة.');
        $find->execute([$barcode]);
        $product = $find->fetch();
        if (!$product) throw new RuntimeException("المنتج ذو الباركود {$barcode} غير موجود.");
        if ((float)$product['quantity'] < $qty) throw new RuntimeException("الكمية المتاحة من {$product['name']} غير كافية.");
        $unitPrice = (float)$product['selling_price'];
        $lineTotal = round($unitPrice * $qty, 2);
        $total += $lineTotal;
        $prepared[] = ['product'=>$product, 'qty'=>$qty, 'price'=>$unitPrice, 'line_total'=>$lineTotal];
    }
    $total = round($total, 2);
    if ($paid < $total) throw new RuntimeException('المبلغ المدفوع أقل من إجمالي الفاتورة.');

    $invoice = 'KH-' . date('Ymd-His') . '-' . random_int(100,999);
    $insertSale = $pdo->prepare("INSERT INTO sales (invoice_number,total,paid,change_amount) VALUES (?,?,?,?)");
    $insertSale->execute([$invoice,$total,$paid,round($paid-$total,2)]);
    $saleId = (int)$pdo->lastInsertId();

    $insertItem = $pdo->prepare("INSERT INTO sale_items (sale_id,product_id,barcode,product_name,quantity,unit_price,line_total) VALUES (?,?,?,?,?,?,?)");
    $updateStock = $pdo->prepare("UPDATE products SET quantity=quantity-? WHERE id=?");
    foreach ($prepared as $line) {
        $p = $line['product'];
        $insertItem->execute([$saleId,$p['id'],$p['barcode'],$p['name'],$line['qty'],$line['price'],$line['line_total']]);
        $updateStock->execute([$line['qty'],$p['id']]);
    }
    $pdo->commit();
    respond(['message'=>'تم حفظ الفاتورة بنجاح.','sale_id'=>$saleId,'invoice_number'=>$invoice,'total'=>$total,'paid'=>$paid,'change'=>round($paid-$total,2)]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    $status = $e instanceof RuntimeException ? 422 : 500;
    respond(['message'=>$e->getMessage()], $status);
}
