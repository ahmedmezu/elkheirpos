<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';

function respond($data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}
function inputData(): array {
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}

$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        $stmt = $pdo->query("SELECT id, barcode, name, purchase_price, expiry_date, selling_price, quantity, category, type FROM products ORDER BY name");
        respond(['products' => $stmt->fetchAll()]);
    }

    if ($method === 'POST' || $method === 'PUT') {
        $data = inputData();
        $barcode = trim((string)($data['barcode'] ?? ''));
        $name = trim((string)($data['name'] ?? ''));
        $purchase = filter_var($data['purchase_price'] ?? 0, FILTER_VALIDATE_FLOAT);
        $selling = filter_var($data['selling_price'] ?? null, FILTER_VALIDATE_FLOAT);
        $quantity = filter_var($data['quantity'] ?? 0, FILTER_VALIDATE_FLOAT);
        $expiry = trim((string)($data['expiry_date'] ?? ''));
        $category = trim((string)($data['category'] ?? ''));
        $type = ($data['type'] ?? 'piece') === 'weight' ? 'weight' : 'piece';

        if ($barcode === '' || $name === '' || $selling === false || $selling < 0 || $purchase === false || $purchase < 0 || $quantity === false || $quantity < 0) {
            respond(['message' => 'راجع الباركود والاسم والأسعار والكمية.'], 422);
        }
        if ($expiry !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $expiry)) {
            respond(['message' => 'تاريخ الانتهاء غير صحيح.'], 422);
        }
        $expiry = $expiry === '' ? null : $expiry;
        $category = $category === '' ? null : $category;

        if ($method === 'POST') {
            $stmt = $pdo->prepare("INSERT INTO products (barcode,name,purchase_price,expiry_date,selling_price,quantity,category,type) VALUES (?,?,?,?,?,?,?,?)");
            $stmt->execute([$barcode,$name,$purchase,$expiry,$selling,$quantity,$category,$type]);
            respond(['message' => 'تم حفظ المنتج.', 'id' => (int)$pdo->lastInsertId()], 201);
        }

        $id = (int)($data['id'] ?? 0);
        if ($id <= 0) respond(['message' => 'معرّف المنتج مطلوب للتعديل.'], 422);
        $stmt = $pdo->prepare("UPDATE products SET barcode=?, name=?, purchase_price=?, expiry_date=?, selling_price=?, quantity=?, category=?, type=? WHERE id=?");
        $stmt->execute([$barcode,$name,$purchase,$expiry,$selling,$quantity,$category,$type,$id]);
        respond(['message' => 'تم تحديث المنتج.']);
    }

    if ($method === 'DELETE') {
        $data = inputData();
        $id = (int)($data['id'] ?? 0);
        if ($id <= 0) respond(['message' => 'معرّف المنتج مطلوب.'], 422);
        $stmt = $pdo->prepare("DELETE FROM products WHERE id=?");
        $stmt->execute([$id]);
        respond(['message' => 'تم حذف المنتج.']);
    }

    header('Allow: GET, POST, PUT, DELETE');
    respond(['message' => 'طريقة الطلب غير مدعومة.'], 405);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') respond(['message' => 'الباركود مسجل بالفعل أو المنتج مرتبط ببيانات بيع.'], 409);
    respond(['message' => 'حدث خطأ أثناء التعامل مع المنتجات.'], 500);
}
