<?php
/** Sacred Energy: enquiry form handler. Returns JSON for the site's JavaScript, or redirects for plain form posts. */
declare(strict_types=1);
header('X-Robots-Tag: noindex');
$cfg = require __DIR__ . '/config.php';
$wantsJson = (isset($_SERVER['HTTP_ACCEPT']) && strpos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false);

function respond(bool $ok, array $data, bool $json, int $status = 200): void {
    if ($json) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok] + $data);
    } else {
        $q = $ok ? 'sent' : (isset($data['code']) ? $data['code'] : 'error');
        header('Location: /begin-your-journey?status=' . rawurlencode($q) . '#begin');
    }
    exit;
}
function clean(string $v, int $max): string {
    $v = trim(str_replace(["\r", "\0"], '', $v));
    return mb_substr($v, 0, $max);
}
function oneline(string $v): string { return trim(preg_replace('/[\r\n]+/', ' ', $v)); }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') respond(false, ['code' => 'error', 'message' => 'Please use the enquiry form.'], $wantsJson, 405);
if (empty($cfg['ENABLED'])) respond(false, ['code' => 'not_connected', 'message' => 'The form is not connected yet.'], $wantsJson, 503);

// Same-site check
$host = $_SERVER['HTTP_HOST'] ?? '';
$origin = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
if ($origin !== '') {
    $oh = parse_url($origin, PHP_URL_HOST) ?: '';
    if ($oh !== '' && strcasecmp($oh, preg_replace('/:\d+$/', '', $host)) !== 0 && !in_array($oh, $cfg['ALLOWED_HOSTS'] ?? [], true)) {
        respond(false, ['code' => 'error', 'message' => 'Request not allowed.'], $wantsJson, 403);
    }
}
// Honeypot + minimum fill time (bots)
if (!empty($_POST['website'])) respond(true, [], $wantsJson);          // pretend success, deliver nothing
$ts = (int)($_POST['ts'] ?? 0);
if ($ts > 0 && (time() - intdiv($ts, 1000)) < 3) respond(false, ['code' => 'error', 'message' => 'Please take a moment and try again.'], $wantsJson, 429);

// Rate limit (file based, per IP)
$dir = __DIR__ . '/private-data';
if (!is_dir($dir)) @mkdir($dir, 0750, true);
$rf = $dir . '/rate-' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? 'x') . date('YmdH')) . '.cnt';
$count = is_file($rf) ? (int)@file_get_contents($rf) : 0;
if ($count >= (int)($cfg['RATE_LIMIT_PER_HOUR'] ?? 6)) respond(false, ['code' => 'error', 'message' => 'Too many messages. Please try again later or WhatsApp us.'], $wantsJson, 429);

// Fields
$f = [
  'name' => clean((string)($_POST['name'] ?? ''), 120), 'email' => clean((string)($_POST['email'] ?? ''), 160),
  'phone' => clean((string)($_POST['phone'] ?? ''), 40), 'location' => clean((string)($_POST['location'] ?? ''), 120),
  'journey' => clean((string)($_POST['journey'] ?? ''), 60), 'service' => clean((string)($_POST['service'] ?? ''), 60),
  'mode' => clean((string)($_POST['mode'] ?? ''), 30), 'time' => clean((string)($_POST['time'] ?? ''), 30),
  'message' => clean((string)($_POST['message'] ?? ''), 4000),
];
$journeys = ['remember-myself','heal-my-relationships','feel-alive-again','heal-my-money-story','find-clarity','not-sure-yet'];
$modes = ['online','in person','either'];  $times = ['morning','afternoon','evening'];
$services = ['', 'reiki-healing','spiritual-money-reiki','pyramid-protection','money-magnet','dowsing','akashic-records','life-coaching','not-sure'];
$errors = [];
if (mb_strlen($f['name']) < 2) $errors['name'] = 'Please share your name.';
if (!filter_var($f['email'], FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email address.';
if (!preg_match('/^[0-9+()\-\s]{7,20}$/', $f['phone'])) $errors['phone'] = 'Please enter a valid phone or WhatsApp number.';
if (!in_array($f['journey'], $journeys, true)) $errors['journey'] = 'Please choose what brings you here.';
if (!in_array($f['service'], $services, true)) $f['service'] = '';
if ($f['mode'] !== '' && !in_array(strtolower($f['mode']), $modes, true)) $errors['mode'] = 'Please choose how you would like to connect.';
if ($f['time'] !== '' && !in_array(strtolower($f['time']), $times, true)) $errors['time'] = 'Please choose a preferred time.';
if (empty($_POST['consent'])) $errors['consent'] = 'Please confirm you agree to the Privacy Policy.';
if ($errors) respond(false, ['code' => 'validation', 'errors' => $errors], $wantsJson, 422);

$labels = ['remember-myself'=>'Remember Myself','heal-my-relationships'=>'Heal My Relationships','feel-alive-again'=>'Feel Alive Again','heal-my-money-story'=>'Heal My Money Story','find-clarity'=>'Find Clarity','not-sure-yet'=>"I'm Not Sure Yet"];
$subject = 'New Sacred Energy enquiry: ' . $labels[$f['journey']] . ' (' . oneline($f['name']) . ')';
$body = "A new enquiry arrived through sacredenergy.in\n\n"
  . "Name: {$f['name']}\nEmail: {$f['email']}\nPhone / WhatsApp: {$f['phone']}\nCity & country: " . ($f['location'] ?: '-') . "\n"
  . "Brings them here: " . $labels[$f['journey']] . "\nExperience of interest: " . ($f['service'] ?: '-') . "\n"
  . "Connect: " . ($f['mode'] ?: '-') . "\nPreferred time: " . ($f['time'] ?: '-') . "\n\nMessage:\n" . ($f['message'] ?: '-') . "\n\n"
  . "Sent: " . date('c') . "\n";
$headers = [
  'From' => oneline($cfg['FROM_NAME']) . ' <' . oneline($cfg['FROM_EMAIL']) . '>',
  'Reply-To' => oneline($f['name']) . ' <' . oneline($f['email']) . '>',
  'MIME-Version' => '1.0', 'Content-Type' => 'text/plain; charset=UTF-8', 'X-Mailer' => 'SacredEnergyForm',
];
$hdr = ''; foreach ($headers as $k => $v) $hdr .= $k . ': ' . $v . "\r\n";
$delivered = @mail($cfg['TO_EMAIL'], '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $hdr, '-f' . $cfg['FROM_EMAIL']);

// Keep a private copy so an enquiry is never lost (folder is blocked from the web by .htaccess)
@file_put_contents($dir . '/enquiries.log', json_encode(['at' => date('c'), 'delivered' => $delivered] + $f, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);

if ($delivered) {
    @file_put_contents($rf, (string)($count + 1));
    respond(true, [], $wantsJson);
}
respond(false, ['code' => 'delivery', 'message' => 'We could not send your message just now. Please WhatsApp or email us instead.'], $wantsJson, 502);
