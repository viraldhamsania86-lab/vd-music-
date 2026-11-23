// ═══════════════════════════════════════════════════════════════════════════
// V Music by VD — Serverless Liked Songs Persistence Endpoint (GET & POST)
// ═══════════════════════════════════════════════════════════════════════════

const fs = require('fs');
const path = require('path');
const { sendJson } = require('./catalog');

let memoryLiked = [101, 102, 201, 301];

// Find a writable file path (local project or /tmp in serverless)
function getLikedFilePath() {
  const localDir = path.join(process.cwd(), 'data');
  const localFile = path.join(localDir, 'liked.json');
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return localFile;
  } catch (e) {
    return path.join('/tmp', 'vmusic_liked.json');
  }
}

function loadLiked() {
  try {
    const file = getLikedFilePath();
    if (fs.existsSync(file)) {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (Array.isArray(data)) {
        memoryLiked = data;
        return memoryLiked;
      }
    }
  } catch (e) {}
  return memoryLiked;
}

function saveLiked(list) {
  memoryLiked = Array.from(new Set(list));
  try {
    const file = getLikedFilePath();
    fs.writeFileSync(file, JSON.stringify(memoryLiked, null, 2), 'utf8');
  } catch (e) {}
  return memoryLiked;
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
    if (typeof res.status === 'function') return res.status(204).end();
    res.writeHead(204);
    return res.end();
  }

  // GET: Fetch liked songs
  if (req.method === 'GET') {
    const liked = loadLiked();
    return sendJson(res, 200, { success: true, count: liked.length, liked });
  }

  // POST: Update liked songs
  if (req.method === 'POST') {
    let body = req.body;

    if (!body) {
      // Buffer raw body stream if not pre-parsed by framework
      body = await new Promise((resolve) => {
        let raw = '';
        req.on('data', chunk => raw += chunk);
        req.on('end', () => {
          try {
            resolve(JSON.parse(raw));
          } catch (e) {
            resolve(null);
          }
        });
      });
    }

    let current = loadLiked();

    if (body) {
      if (Array.isArray(body)) {
        current = saveLiked(body);
      } else if (Array.isArray(body.liked)) {
        current = saveLiked(body.liked);
      } else if (body.id !== undefined) {
        const id = body.id;
        if (body.action === 'remove' || body.liked === false) {
          current = current.filter(x => String(x) !== String(id));
        } else {
          if (!current.some(x => String(x) === String(id))) {
            current.push(id);
          }
        }
        current = saveLiked(current);
      }
    }

    return sendJson(res, 200, {
      success: true,
      message: 'Liked tracks updated',
      count: current.length,
      liked: current
    });
  }

  return sendJson(res, 405, { error: 'Method not allowed' });
};
