<?php
/** Sacred Energy: newsletter box. Sends each sign-up to the owner's inbox (connect Mailchimp/Brevo later if wanted). */
declare(strict_types=1);
header('X-Robots-Tag: noindex');
$cfg = require __DIR__ . '/config.php';
$wantsJson = (isset($_SERVER['HTTP_ACCEPT']) && strpos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false);
function out(bool $ok, string $msg, bool $json, int $status = 200): void {
    if ($json) { http_response_code($status); header('Content-Type: application/json; charset=utf-8'); echo json_encode(['ok' => $ok, 'message' => $msg]); }
    else { header('Location: /?newsletter=' . ($ok ? 'sent' : 'error') . '#top'); }
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(false, 'Please use the sign-up box.', $wantsJson, 405);
if (empty($cfg['ENABLED'])) out(false, 'Sign-up is not connected yet.', $wantsJson, 503);
if (!empty($_POST['website'])) out(true, 'Thank you.', $wantsJson);
$email = trim((string)($_POST['email'] ?? ''));
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 160) out(false, 'Please enter a valid email address.', $wantsJson, 422);
$dir = __DIR__ . '/private-data'; if (!is_dir($dir)) @mkdir($dir, 0750, true);
$rf = $dir . '/news-' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? 'x') . date('YmdH')) . '.cnt';
$count = is_file($rf) ? (int)@file_get_contents($rf) : 0;
if ($count >= 5) out(false, 'Too many attempts. Please try again later.', $wantsJson, 429);
$hdr = 'From: ' . $cfg['FROM_NAME'] . ' <' . $cfg['FROM_EMAIL'] . ">\r\nReply-To: $email\r\nContent-Type: text/plain; charset=UTF-8\r\n";
$ok = @mail($cfg['TO_EMAIL'], 'New Soul Letter subscriber', "Please add this email to the Soul Letter list:\n\n$email\n\nSent: " . date('c') . "\n", $hdr, '-f' . $cfg['FROM_EMAIL']);
@file_put_contents($dir . '/subscribers.log', json_encode(['at' => date('c'), 'email' => $email, 'delivered' => $ok]) . "\n", FILE_APPEND | LOCK_EX);
if ($ok) { @file_put_contents($rf, (string)($count + 1)); out(true, 'Thank you. You are on the list.', $wantsJson); }
out(false, 'We could not save your sign-up just now. Please email us instead.', $wantsJson, 502);
