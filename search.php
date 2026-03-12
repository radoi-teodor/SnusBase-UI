<?php

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'ok' => false,
        'message' => 'Method Not Allowed'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'message' => 'Invalid payload'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$terms = isset($data['terms']) && is_array($data['terms']) ? $data['terms'] : [];
$types = isset($data['types']) && is_array($data['types']) ? $data['types'] : [];

$terms = array_values(array_filter(array_map('trim', $terms), function ($value) {
    return $value !== '';
}));

$allowedTypes = ['email', 'username', 'lastip', 'password', 'hash', 'name', '_domain'];
$types = array_values(array_filter(array_map('trim', $types), function ($value) use ($allowedTypes) {
    return in_array($value, $allowedTypes, true);
}));

if (count($terms) === 0) {
    http_response_code(422);
    echo json_encode([
        'ok' => false,
        'message' => 'At least one search term is required'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (count($types) === 0) {
    http_response_code(422);
    echo json_encode([
        'ok' => false,
        'message' => 'At least one type must be selected'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$config = load_env(__DIR__ . '/.env');
$apiHost = isset($config['API_HOST']) ? rtrim($config['API_HOST'], '/') : '';
$apiKey = isset($config['API_KEY']) ? trim($config['API_KEY']) : '';

if ($apiHost === '' || $apiKey === '') {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'message' => 'Missing API configuration in .env'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$endpoint = $apiHost . '/data/search';
$payload = json_encode([
    'terms' => $terms,
    'types' => $types
], JSON_UNESCAPED_UNICODE);

$ch = curl_init($endpoint);

curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Auth: ' . $apiKey
    ],
    CURLOPT_TIMEOUT => 60,
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_SSL_VERIFYPEER => false,
    CURLOPT_SSL_VERIFYHOST => false
]);

$responseBody = curl_exec($ch);
$curlError = curl_error($ch);
$httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($responseBody === false) {
    http_response_code(502);
    echo json_encode([
        'ok' => false,
        'message' => 'Failed to connect to the internal API',
        'error' => $curlError
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$decoded = json_decode($responseBody, true);

echo json_encode([
    'ok' => $httpCode >= 200 && $httpCode < 300,
    'status' => $httpCode,
    'request' => [
        'terms' => $terms,
        'types' => $types
    ],
    'data' => $decoded !== null ? $decoded : $responseBody
], JSON_UNESCAPED_UNICODE);