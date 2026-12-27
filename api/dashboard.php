<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';
try {
    $today = $pdo->query("SELECT COALESCE(SUM(total),0) AS total_sales, COUNT(*) AS invoices FROM sales WHERE DATE(created_at)=CURDATE()")->fetch();
    $products = $pdo->query("SELECT COUNT(*) AS total_products, COALESCE(SUM(quantity),0) AS total_quantity, SUM(CASE WHEN quantity<=5 THEN 1 ELSE 0 END) AS low_stock FROM products")->fetch();
    $recent = $pdo->query("SELECT invoice_number, created_at, total FROM sales ORDER BY id DESC LIMIT 8")->fetchAll();
    echo json_encode(['today'=>$today,'products'=>$products,'recent_sales'=>$recent], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['message'=>'تعذر تحميل بيانات لوحة التحكم.'], JSON_UNESCAPED_UNICODE);
}
