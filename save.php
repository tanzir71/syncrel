<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
  header('Access-Control-Allow-Headers: Content-Type');
  exit;
}

$room = isset($_GET['room']) ? trim((string)$_GET['room']) : '';
if ($room === '' || !preg_match('/^[a-zA-Z0-9_-]{1,64}$/', $room)) {
  json_response(['ok' => false, 'error' => 'Invalid room'], 400);
}

$dir = __DIR__ . DIRECTORY_SEPARATOR . 'rooms';
if (!is_dir($dir)) {
  @mkdir($dir, 0755, true);
}
ensure_room_directory_is_private($dir);

$filePath = $dir . DIRECTORY_SEPARATOR . $room . '.json';
$now = (int)round(microtime(true) * 1000);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $record = read_record($filePath);
  if ($record === null) json_response(['ok' => false, 'error' => 'not_found', 'room' => $room], 404);

  $access = access_mode(isset($_GET['access']) ? (string)$_GET['access'] : 'view');
  $share = isset($_GET['share']) ? (string)$_GET['share'] : '';
  if (!validate_access($record, $access, $share)) {
    json_response(['ok' => false, 'error' => 'forbidden', 'room' => $room], 403);
  }

  json_response(public_record($record, $access));
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $mode = isset($_GET['mode']) ? (string)$_GET['mode'] : 'snapshot';
  $payload = read_json_body();

  if ($mode === 'snapshot') {
    handle_snapshot_save($filePath, $room, $payload, $now);
  }

  if ($mode === 'vote') {
    handle_vote_save($filePath, $room, $payload, $now);
  }

  json_response(['ok' => false, 'error' => 'Unsupported mode'], 400);
}

json_response(['ok' => false, 'error' => 'Method not allowed'], 405);

function handle_snapshot_save(string $filePath, string $room, array $payload, int $now): void {
  $share = isset($payload['share']) ? trim((string)$payload['share']) : '';
  $state = isset($payload['state']) && is_array($payload['state']) ? $payload['state'] : null;
  if (($payload['access'] ?? '') !== 'edit' || $share === '' || $state === null) {
    json_response(['ok' => false, 'error' => 'Edit access and state are required'], 400);
  }
  if (($state['workspace']['room'] ?? '') !== $room) {
    json_response(['ok' => false, 'error' => 'Room mismatch'], 400);
  }

  with_locked_record($filePath, function ($previous, $fp) use ($room, $state, $share, $now) {
    if ($previous !== null) {
      if (!validate_access($previous, 'edit', $share)) {
        json_response(['ok' => false, 'error' => 'forbidden', 'room' => $room], 403);
      }
    } elseif (($state['workspace']['share']['editKey'] ?? '') !== $share) {
      json_response(['ok' => false, 'error' => 'Initial room save requires the edit key'], 403);
    }

    write_locked_record($fp, room_record_from_state($state, $now, $previous));
    json_response(['ok' => true], 200);
  });
}

function handle_vote_save(string $filePath, string $room, array $payload, int $now): void {
  $share = isset($payload['share']) ? trim((string)$payload['share']) : '';
  $access = access_mode(isset($payload['access']) ? (string)$payload['access'] : 'view');
  $vote = isset($payload['vote']) && is_array($payload['vote']) ? $payload['vote'] : null;
  if (!is_vote_input($vote)) {
    json_response(['ok' => false, 'error' => 'Vote payload is required'], 400);
  }

  with_locked_record($filePath, function ($record, $fp) use ($room, $access, $share, $vote, $now) {
    if ($record === null) json_response(['ok' => false, 'error' => 'not_found', 'room' => $room], 404);
    if (!validate_access($record, $access, $share)) {
      json_response(['ok' => false, 'error' => 'forbidden', 'room' => $room], 403);
    }

    write_locked_record($fp, apply_vote($record, $vote, $now));
    json_response(['ok' => true], 200);
  });
}

function with_locked_record(string $filePath, callable $callback): void {
  $fp = @fopen($filePath, 'c+');
  if ($fp === false) json_response(['ok' => false, 'error' => 'Failed to open file'], 500);
  if (!flock($fp, LOCK_EX)) {
    fclose($fp);
    json_response(['ok' => false, 'error' => 'Failed to lock file'], 500);
  }

  $raw = stream_get_contents($fp);
  $record = null;
  if (is_string($raw) && trim($raw) !== '') {
    $decoded = json_decode($raw, true);
    if (is_array($decoded)) $record = $decoded;
  }

  $callback($record, $fp);

  flock($fp, LOCK_UN);
  fclose($fp);
}

function write_locked_record($fp, array $record): void {
  $json = json_encode($record, JSON_UNESCAPED_SLASHES);
  if ($json === false) json_response(['ok' => false, 'error' => 'Failed to encode JSON'], 500);
  ftruncate($fp, 0);
  rewind($fp);
  fwrite($fp, $json);
  fflush($fp);
}

function read_record(string $filePath): ?array {
  if (!is_file($filePath)) return null;
  $raw = @file_get_contents($filePath);
  if ($raw === false || trim($raw) === '') return null;
  $decoded = json_decode($raw, true);
  return is_array($decoded) ? $decoded : null;
}

function room_record_from_state(array $state, int $now, ?array $previous): array {
  $share = $state['workspace']['share'] ?? null;
  if (!is_array($share) || empty($share['editKey']) || empty($share['viewKey'])) {
    json_response(['ok' => false, 'error' => 'Remote room records require edit and view share keys'], 400);
  }

  $editHash = hash_token((string)$share['editKey']);
  $viewHash = hash_token((string)$share['viewKey']);
  $previousAccess = is_array($previous['access'] ?? null) ? $previous['access'] : [];

  return [
    'roomId' => (string)$state['workspace']['room'],
    'name' => (string)$state['workspace']['name'],
    'createdAt' => isset($previous['createdAt']) ? (int)$previous['createdAt'] : $now,
    'updatedAt' => $now,
    'schemaVersion' => 1,
    'snapshot' => compact_snapshot($state),
    'access' => [
      'editKeyHash' => $editHash,
      'viewKeyHash' => $viewHash,
      'editKeyHashes' => append_unique(access_hashes($previousAccess, 'edit'), $editHash),
      'viewKeyHashes' => append_unique(access_hashes($previousAccess, 'view'), $viewHash),
    ],
  ];
}

function public_record(array $record, string $access): array {
  return [
    'roomId' => $record['roomId'] ?? '',
    'name' => $record['name'] ?? '',
    'updatedAt' => $record['updatedAt'] ?? 0,
    'schemaVersion' => 1,
    'access' => $access,
    'snapshot' => $record['snapshot'] ?? null,
  ];
}

function compact_snapshot(array $state): array {
  if (isset($state['workspace']) && is_array($state['workspace'])) {
    unset($state['workspace']['share']);
  }
  return $state;
}

function validate_access(array $record, string $mode, string $share): bool {
  $share = trim($share);
  if ($share === '') return false;
  $hash = hash_token($share);
  $access = is_array($record['access'] ?? null) ? $record['access'] : [];
  $editHashes = access_hashes($access, 'edit');
  $viewHashes = access_hashes($access, 'view');
  if ($mode === 'edit') return in_array($hash, $editHashes, true);
  return in_array($hash, $viewHashes, true) || in_array($hash, $editHashes, true);
}

function access_hashes(array $access, string $mode): array {
  $listKey = $mode === 'edit' ? 'editKeyHashes' : 'viewKeyHashes';
  $singleKey = $mode === 'edit' ? 'editKeyHash' : 'viewKeyHash';
  $values = [];
  if (isset($access[$listKey]) && is_array($access[$listKey])) {
    foreach ($access[$listKey] as $value) if (is_string($value) && $value !== '') $values[] = $value;
  }
  if (isset($access[$singleKey]) && is_string($access[$singleKey]) && $access[$singleKey] !== '') {
    $values[] = $access[$singleKey];
  }
  return array_values(array_unique($values));
}

function apply_vote(array $record, array $vote, int $now): array {
  $snapshot = is_array($record['snapshot'] ?? null) ? $record['snapshot'] : [];
  $entities = is_array($snapshot['entities'] ?? null) ? $snapshot['entities'] : [];
  $changed = false;

  foreach ($entities as &$entity) {
    if (($entity['id'] ?? '') !== $vote['entityId']) continue;
    $polls = is_array($entity['polls'] ?? null) ? $entity['polls'] : [];
    foreach ($polls as &$poll) {
      if (($poll['id'] ?? '') !== $vote['pollId']) continue;
      $options = is_array($poll['options'] ?? null) ? $poll['options'] : [];
      $optionExists = false;
      foreach ($options as $option) {
        if (($option['id'] ?? '') === $vote['optionId']) $optionExists = true;
      }
      if (!$optionExists) continue;
      $votes = is_array($poll['votes'] ?? null) ? $poll['votes'] : [];
      $nextVotes = [];
      foreach ($votes as $existingVote) {
        if (($existingVote['viewerId'] ?? '') !== $vote['viewerId']) $nextVotes[] = $existingVote;
      }
      $nextVotes[] = [
        'viewerId' => $vote['viewerId'],
        'optionId' => $vote['optionId'],
        'votedAt' => $now,
      ];
      $poll['votes'] = $nextVotes;
      $poll['updatedAt'] = $now;
      $entity['polls'] = $polls;
      $entity['updatedAt'] = $now;
      $changed = true;
    }
    unset($poll);
  }
  unset($entity);

  if ($changed) {
    $snapshot['entities'] = $entities;
    if (isset($snapshot['workspace']) && is_array($snapshot['workspace'])) {
      $snapshot['workspace']['updatedAt'] = $now;
    }
    $record['snapshot'] = compact_snapshot($snapshot);
    $record['updatedAt'] = $now;
  }
  return $record;
}

function is_vote_input($vote): bool {
  return is_array($vote) &&
    isset($vote['entityId'], $vote['pollId'], $vote['optionId'], $vote['viewerId']) &&
    is_string($vote['entityId']) &&
    is_string($vote['pollId']) &&
    is_string($vote['optionId']) &&
    is_string($vote['viewerId']) &&
    trim($vote['viewerId']) !== '';
}

function append_unique(array $values, string $value): array {
  $values[] = $value;
  return array_values(array_unique(array_filter($values, 'strlen')));
}

function hash_token(string $token): string {
  return hash('sha256', trim($token));
}

function access_mode(string $value): string {
  return $value === 'edit' ? 'edit' : 'view';
}

function read_json_body(): array {
  $raw = file_get_contents('php://input');
  if ($raw === false) $raw = '';
  $decoded = json_decode($raw, true);
  if (!is_array($decoded)) json_response(['ok' => false, 'error' => 'Invalid JSON'], 400);
  return $decoded;
}

function ensure_room_directory_is_private(string $dir): void {
  $path = $dir . DIRECTORY_SEPARATOR . '.htaccess';
  if (!is_file($path)) {
    @file_put_contents($path, "Require all denied\nDeny from all\n");
  }
}

function json_response(array $payload, int $status = 200): void {
  http_response_code($status);
  echo json_encode($payload, JSON_UNESCAPED_SLASHES);
  exit;
}
