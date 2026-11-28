/**
 * Verification Test Suite for V Music by VD:
 * 1. Official Record Label Scoring & "Originals Only" Ranking (js/song-filter.js)
 * 2. VDAI Recommendation Engine (api/ai.js)
 * 3. Serverless API Handlers (api/*.js: health, search, trending, lyrics, downloads, liked, ai, stream, index)
 * 4. Lyrics Container Scroll Math (scrollLyricsContainer)
 */

const assert = require('assert');
const path = require('path');
const fs = require('fs');

const SongFilter = require(path.join(__dirname, '../js/song-filter.js'));

let testsPassed = 0;
let testsFailed = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    testsPassed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(err);
    testsFailed++;
  }
}

async function runAsyncTest(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    testsPassed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(err);
    testsFailed++;
  }
}

// Helper: Mock Express / Vercel / Node.js HTTP Request & Response
function createMockReq({ method = 'GET', url = '/', headers = {}, body = null, query = {} } = {}) {
  const listeners = {};
  return {
    method,
    url,
    headers: { 'host': 'localhost:3000', ...headers },
    body,
    query,
    on(event, handler) {
      listeners[event] = handler;
      if (event === 'data' && body) {
        process.nextTick(() => {
          handler(typeof body === 'string' ? body : JSON.stringify(body));
        });
      }
      if (event === 'end') {
        process.nextTick(() => handler());
      }
      return this;
    }
  };
}

function createMockRes() {
  let statusCode = 200;
  const headers = {};
  let body = '';
  let ended = false;

  return {
    setHeader(key, value) {
      headers[key.toLowerCase()] = value;
    },
    getHeader(key) {
      return headers[key.toLowerCase()];
    },
    writeHead(code, h) {
      statusCode = code;
      if (h) Object.entries(h).forEach(([k, v]) => { headers[k.toLowerCase()] = v; });
    },
    status(code) {
      statusCode = code;
      return this;
    },
    write(chunk) {
      body += chunk;
      return true;
    },
    end(chunk) {
      if (chunk) body += chunk;
      ended = true;
      return this;
    },
    json(data) {
      statusCode = statusCode || 200;
      headers['content-type'] = 'application/json';
      body = JSON.stringify(data);
      ended = true;
      return this;
    },
    get statusCode() { return statusCode; },
    get body() { return body; },
    get headers() { return headers; },
    get ended() { return ended; },
    get jsonBody() {
      try {
        return JSON.parse(body);
      } catch (e) {
        return null;
      }
    }
  };
}

(async () => {
  console.log('\n========================================');
  console.log('🧪 Starting API, Ranking & VDAI Test Suite');
  console.log('========================================\n');

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. OFFICIAL SCORING & RANKING TESTS (js/song-filter.js)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- 1. Official Scoring & Ranking Tests ---');

  runTest('calculateOriginalScore: Official record labels receive high positive boost (+80 to +120)', () => {
    const tseriesTrack = {
      title: "Tum Ho",
      artist: "Mohit Chauhan",
      album: "Rockstar",
      channelTitle: "T-Series",
      label: "T-Series",
      durationSec: 318
    };
    const sonyTrack = {
      title: "Kesariya",
      artist: "Arijit Singh",
      album: "Brahmastra",
      channelTitle: "Sony Music India",
      durationSec: 268
    };
    const scoreTseries = SongFilter.calculateOriginalScore(tseriesTrack);
    const scoreSony = SongFilter.calculateOriginalScore(sonyTrack);

    assert.ok(scoreTseries >= 120, `T-Series track should score >= 120, got: ${scoreTseries}`);
    assert.ok(scoreSony >= 80, `Sony Music track should score >= 80, got: ${scoreSony}`);
  });

  runTest('calculateOriginalScore: Official media keywords boost score (+50)', () => {
    const ostTrack = {
      title: "Main Theme (Original Soundtrack)",
      artist: "Hans Zimmer",
      durationSec: 240
    };
    const officialVideoTrack = {
      title: "Blinding Lights [Official Music Video]",
      artist: "The Weeknd",
      channelTitle: "TheWeekndVEVO",
      durationSec: 200
    };
    const scoreOst = SongFilter.calculateOriginalScore(ostTrack);
    const scoreOfficial = SongFilter.calculateOriginalScore(officialVideoTrack);

    assert.ok(scoreOst >= 50, `OST track should score >= 50, got: ${scoreOst}`);
    assert.ok(scoreOfficial >= 90, `VEVO + Official video should score >= 90, got: ${scoreOfficial}`);
  });

  runTest('calculateOriginalScore: Unofficial uploads and fake edits receive severe penalties (-100 each)', () => {
    const penaltyItems = [
      { name: 'cover', title: 'Tum Ho (Cover by Singer)', artist: 'Random Guy', durationSec: 210 },
      { name: 'slowed', title: 'Tum Ho - Slowed & Reverb', artist: 'LoFi Beats', durationSec: 250 },
      { name: 'remix', title: 'Tum Ho Club Remix 2026', artist: 'DJ Unknown', durationSec: 190 },
      { name: 'mashup', title: 'Tum Ho x Phir Le Aya Dil Mashup', artist: 'Mixer', durationSec: 200 },
      { name: 'status', title: 'Tum Ho WhatsApp Status Video 30s', artist: 'Status Hub', durationSec: 30 },
      { name: 'ringtone', title: 'Tum Ho Flute Ringtone', artist: 'Ringtone Maker', durationSec: 25 },
      { name: 'nightcore', title: 'Tum Ho Nightcore Sped Up', artist: 'Anime Edits', durationSec: 180 },
      { name: '8d audio', title: 'Tum Ho (8D Audio Headphones)', artist: '8D Studio', durationSec: 310 }
    ];

    penaltyItems.forEach(({ name, ...item }) => {
      const score = SongFilter.calculateOriginalScore(item);
      assert.ok(score < 0, `Expected penalty for "${name}", got score: ${score}`);
    });
  });

  runTest('calculateOriginalScore: "Tum Ho" by T-Series scores significantly higher than covers / fake edits', () => {
    const originalTumHo = {
      id: "orig-1",
      title: "Tum Ho",
      artist: "Mohit Chauhan • A.R. Rahman",
      album: "Rockstar",
      channelTitle: "T-Series",
      durationSec: 318
    };
    const coverTumHo = {
      id: "cov-1",
      title: "Tum Ho (Acoustic Cover)",
      artist: "Local Singer",
      channelTitle: "Acoustic Sessions",
      durationSec: 210
    };
    const slowedTumHo = {
      id: "slow-1",
      title: "Tum Ho (Slowed + Reverb)",
      artist: "Vibe Lab",
      durationSec: 350
    };

    const origScore = SongFilter.calculateOriginalScore(originalTumHo);
    const coverScore = SongFilter.calculateOriginalScore(coverTumHo);
    const slowScore = SongFilter.calculateOriginalScore(slowedTumHo);

    assert.ok(origScore > 100, `Original score must be high, got: ${origScore}`);
    assert.ok(coverScore < 0, `Cover score must be negative, got: ${coverScore}`);
    assert.ok(slowScore < 0, `Slowed score must be negative, got: ${slowScore}`);
    assert.ok(origScore > coverScore + 150, "Original score must vastly exceed cover score");
  });

  runTest('rankSearchResults: Guarantees official release is at index 0 when searching "Tum Ho"', () => {
    const searchResults = [
      { id: "c1", title: "Tum Ho Cover Song", artist: "Singer X", durationSec: 200 },
      { id: "s1", title: "Tum Ho Slowed LoFi", artist: "Chill Hub", durationSec: 280 },
      { id: "orig", title: "Tum Ho", artist: "Mohit Chauhan", album: "Rockstar", channelTitle: "T-Series", durationSec: 318 },
      { id: "m1", title: "Tum Ho Club Mashup", artist: "DJ Mix", durationSec: 220 }
    ];

    const ranked = SongFilter.rankSearchResults(searchResults, false);
    assert.strictEqual(ranked[0].id, "orig", "Official T-Series release must be ranked at index 0");
    assert.ok(ranked[0].originalScore > ranked[1].originalScore, "Index 0 must have highest score");
  });

  runTest('rankSearchResults: "Originals Only" mode strictly filters out covers and unofficial edits', () => {
    const mixedCatalog = [
      { id: "t1", title: "Kesariya", artist: "Arijit Singh", album: "Brahmastra", channelTitle: "Sony Music India", durationSec: 268 },
      { id: "c1", title: "Kesariya (Female Cover)", artist: "Amateur", durationSec: 240 },
      { id: "t2", title: "Tum Hi Ho", artist: "Arijit Singh", album: "Aashiqui 2", channelTitle: "T-Series", durationSec: 262 },
      { id: "s1", title: "Tum Hi Ho (Slowed + Reverb)", artist: "Lofi Vibes", durationSec: 300 },
      { id: "clip", title: "Kesariya 30s Status Clip", artist: "Reels", durationSec: 30 }
    ];

    const originalsOnly = SongFilter.rankSearchResults(mixedCatalog, true);

    // Only official originals must survive
    assert.strictEqual(originalsOnly.length, 2, `Expected 2 official tracks, got ${originalsOnly.length}`);
    assert.ok(originalsOnly.every(t => !t.title.toLowerCase().includes('cover') && !t.title.toLowerCase().includes('slowed') && !t.title.toLowerCase().includes('status')));
    assert.strictEqual(originalsOnly[0].id, "t1");
    assert.strictEqual(originalsOnly[1].id, "t2");
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. VDAI RECOMMENDATION LOGIC (api/ai.js)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 2. VDAI Recommendation Logic Tests ---');

  const aiHandler = require(path.join(__dirname, '../api/ai.js'));

  await runAsyncTest('VDAI Recommendations: Adapts to user listened genres and artists', async () => {
    // 1. User with Bollywood / Arijit Singh history
    const reqBollywood = createMockReq({
      method: 'POST',
      body: {
        history: [{ artist: 'Arijit Singh', genre: 'bollywood' }],
        liked: [201, 202],
        genres: ['bollywood']
      }
    });
    const resBollywood = createMockRes();
    await aiHandler(reqBollywood, resBollywood);

    assert.strictEqual(resBollywood.statusCode, 200);
    const bodyB = resBollywood.jsonBody;
    assert.strictEqual(bodyB.engine, "VDAI Neural Music Matcher");
    assert.ok(Array.isArray(bodyB.recommendations));
    assert.ok(bodyB.recommendations.length > 0);

    // Top recommendation should be Bollywood / Arijit Singh related with high match
    const topB = bodyB.recommendations[0];
    assert.ok(topB.genre === 'bollywood' || (topB.artist && topB.artist.includes('Arijit')), `Expected top recommendation to be bollywood/Arijit, got: ${topB.title} by ${topB.artist} (${topB.genre})`);
    assert.ok(topB.matchScore >= 90, `Top matchScore should be >= 90, got: ${topB.matchScore}`);
    assert.ok(topB.vdAiMatch.includes('% Match'), `vdAiMatch label should include percentage, got: ${topB.vdAiMatch}`);

    // 2. User with Sacred / Bhakti history
    const reqBhakti = createMockReq({
      method: 'POST',
      body: {
        history: [{ artist: 'Hariharan', genre: 'bhakti' }],
        genres: ['bhakti']
      }
    });
    const resBhakti = createMockRes();
    await aiHandler(reqBhakti, resBhakti);

    assert.strictEqual(resBhakti.statusCode, 200);
    const bodySacred = resBhakti.jsonBody;
    const topSacred = bodySacred.recommendations[0];
    assert.strictEqual(topSacred.genre, 'bhakti', `Expected top sacred recommendation to have genre bhakti, got: ${topSacred.genre}`);
    assert.ok(topSacred.matchScore >= 85);
  });

  await runAsyncTest('VDAI Recommendations: Fallback gracefully when user has no listening history', async () => {
    const reqEmpty = createMockReq({ method: 'GET', url: '/api/ai' });
    const resEmpty = createMockRes();
    await aiHandler(reqEmpty, resEmpty);

    assert.strictEqual(resEmpty.statusCode, 200);
    const body = resEmpty.jsonBody;
    assert.ok(Array.isArray(body.recommendations));
    assert.ok(body.recommendations.length > 0);
    assert.ok(body.tasteProfile.topGenres.length > 0);
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. SERVERLESS FUNCTION HANDLERS IN api/*.js
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 3. Serverless API Handlers Tests (api/*.js) ---');

  const healthHandler = require(path.join(__dirname, '../api/health.js'));
  const searchHandler = require(path.join(__dirname, '../api/search.js'));
  const trendingHandler = require(path.join(__dirname, '../api/trending.js'));
  const lyricsHandler = require(path.join(__dirname, '../api/lyrics.js'));
  const downloadsHandler = require(path.join(__dirname, '../api/downloads.js'));
  const likedHandler = require(path.join(__dirname, '../api/liked.js'));
  const streamHandler = require(path.join(__dirname, '../api/stream.js'));
  const indexHandler = require(path.join(__dirname, '../api/index.js'));

  await runAsyncTest('api/health.js: Returns HTTP 200 with online status, version 3.6.0, and Vercel platform', async () => {
    const req = createMockReq({ method: 'GET', url: '/api/health' });
    const res = createMockRes();
    await healthHandler(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.ok(res.headers['content-type'].includes('application/json'));
    const body = res.jsonBody;
    assert.strictEqual(body.status, 'online');
    assert.strictEqual(body.app, 'V Music by VD');
    assert.strictEqual(body.version, '3.6.0');
    assert.strictEqual(body.platform, 'Vercel Serverless');
    assert.ok(Array.isArray(body.features));
  });

  await runAsyncTest('api/search.js: Returns HTTP 200, handles query, ranks official track first', async () => {
    const req = createMockReq({ method: 'GET', url: '/api/search?q=Tum+Ho&originalOnly=true' });
    const res = createMockRes();
    await searchHandler(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.ok(res.headers['content-type'].includes('application/json'));
    const body = res.jsonBody;
    assert.strictEqual(body.query, 'Tum Ho');
    assert.strictEqual(body.originalOnly, true);
    assert.ok(Array.isArray(body.results));
    assert.ok(body.results.length > 0);
    assert.ok(body.results[0].channelTitle || body.results[0].artist);
    assert.ok(body.results.some(r => r.title.toLowerCase().includes('tum')));
  });

  await runAsyncTest('api/trending.js: Returns HTTP 200 with category tracks and all categories list', async () => {
    const req = createMockReq({ method: 'GET', url: '/api/trending?category=vocals' });
    const res = createMockRes();
    await trendingHandler(req, res);

    assert.strictEqual(res.statusCode, 200);
    const body = res.jsonBody;
    assert.strictEqual(body.category, 'vocals');
    assert.ok(Array.isArray(body.results));
    assert.ok(body.results.length > 0);
    assert.ok(Array.isArray(body.categories));
  });

  await runAsyncTest('api/lyrics.js: Returns HTTP 200 with synced/plain lyrics and LRCLIB integration', async () => {
    const req = createMockReq({ method: 'GET', url: '/api/lyrics?title=Kesariya&artist=Arijit+Singh' });
    const res = createMockRes();
    await lyricsHandler(req, res);

    assert.strictEqual(res.statusCode, 200);
    const body = res.jsonBody;
    assert.strictEqual(body.title, 'Kesariya');
    assert.ok(body.syncedLyrics || body.plainLyrics);
  });

  await runAsyncTest('api/downloads.js: Returns HTTP 200 with multi-platform download binaries info', async () => {
    const req = createMockReq({ method: 'GET', url: '/api/downloads' });
    const res = createMockRes();
    await downloadsHandler(req, res);

    assert.strictEqual(res.statusCode, 200);
    const body = res.jsonBody;
    assert.strictEqual(body.app, 'V Music by VD');
    assert.strictEqual(body.version, '3.6.0');
    assert.ok(body.platforms.android.filename === 'vmusicbyvd.apk');
    assert.ok(body.platforms.windows.filename === 'vmusicbyvd.exe');
    assert.ok(body.platforms.macos.filename === 'vmusicbyvd-mac.zip');
    assert.ok(body.platforms.ios.type === 'pwa');
    assert.ok(body.platforms.web.url === '/');
  });

  await runAsyncTest('api/liked.js: Handles GET liked list and POST toggle', async () => {
    // GET
    const reqGet = createMockReq({ method: 'GET', url: '/api/liked' });
    const resGet = createMockRes();
    await likedHandler(reqGet, resGet);

    assert.strictEqual(resGet.statusCode, 200);
    const bodyGet = resGet.jsonBody;
    assert.ok(Array.isArray(bodyGet.liked));

    // POST toggle
    const reqPost = createMockReq({
      method: 'POST',
      url: '/api/liked',
      body: { id: 999, liked: true }
    });
    const resPost = createMockRes();
    await likedHandler(reqPost, resPost);

    assert.strictEqual(resPost.statusCode, 200);
    const bodyPost = resPost.jsonBody;
    assert.ok(bodyPost.liked.includes(999) || bodyPost.liked.includes('999'));
  });

  await runAsyncTest('api/stream.js: Handles OPTIONS preflight and validates missing url', async () => {
    // OPTIONS
    const reqOpt = createMockReq({ method: 'OPTIONS', url: '/api/stream' });
    const resOpt = createMockRes();
    await streamHandler(reqOpt, resOpt);
    assert.ok(resOpt.statusCode === 204 || resOpt.statusCode === 200);

    // Missing URL parameter
    const reqBad = createMockReq({ method: 'GET', url: '/api/stream' });
    const resBad = createMockRes();
    await streamHandler(reqBad, resBad);
    assert.strictEqual(resBad.statusCode, 400);
    assert.ok(resBad.jsonBody.error.includes('Missing'));
  });

  await runAsyncTest('api/index.js: Dispatches routes correctly and serves API index', async () => {
    const reqIndex = createMockReq({ method: 'GET', url: '/api' });
    const resIndex = createMockRes();
    await indexHandler(reqIndex, resIndex);

    assert.strictEqual(resIndex.statusCode, 200);
    assert.strictEqual(resIndex.jsonBody.app, 'V Music by VD API');
    assert.ok(Object.keys(resIndex.jsonBody.endpoints).length >= 8);
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. LYRICS CONTAINER SCROLL MATH (scrollLyricsContainer)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 4. Lyrics Container Scroll Math Tests ---');

  runTest('scrollLyricsContainer math: Centers active line vertically in lyrics container', () => {
    // Formula from index.html:
    // targetTop = activeEl.offsetTop - (container.clientHeight / 2) + (activeEl.clientHeight / 2)
    // finalScroll = Math.max(0, targetTop)

    function computeScrollTop(activeOffsetTop, activeHeight, containerHeight) {
      const targetTop = activeOffsetTop - (containerHeight / 2) + (activeHeight / 2);
      return Math.max(0, targetTop);
    }

    // Case 1: First line near top (offsetTop = 20, activeHeight = 40, containerHeight = 400)
    // 20 - 200 + 20 = -160 -> clamped to 0
    assert.strictEqual(computeScrollTop(20, 40, 400), 0);

    // Case 2: Middle of song (offsetTop = 500, activeHeight = 40, containerHeight = 300)
    // 500 - 150 + 20 = 370
    assert.strictEqual(computeScrollTop(500, 40, 300), 370);

    // Case 3: Later in song (offsetTop = 1200, activeHeight = 50, containerHeight = 450)
    // 1200 - 225 + 25 = 1000
    assert.strictEqual(computeScrollTop(1200, 50, 450), 1000);

    // Verification: Active element center equals container viewport center
    const activeOffset = 800;
    const activeH = 46;
    const containerH = 500;
    const scrollTop = computeScrollTop(activeOffset, activeH, containerH);

    const activeCenterInContainer = activeOffset + (activeH / 2);
    const viewportCenterInContainer = scrollTop + (containerH / 2);
    assert.strictEqual(activeCenterInContainer, viewportCenterInContainer, "Active element center must align with viewport vertical center");
  });

  runTest('scrollLyricsContainer in index.html: Code extraction and execution', () => {
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

    // Extract function implementation from index.html
    const fnMatch = html.match(/function scrollLyricsContainer\(container\)\s*\{([\s\S]*?container\.scrollTo\(\{\s*top:\s*Math\.max\(0,\s*targetTop\),\s*behavior:\s*"smooth"\s*\}\);\s*\})/);
    assert.notStrictEqual(fnMatch, null, "scrollLyricsContainer must be present in index.html");

    // Execute with mock container and active element
    let scrollCalledWith = null;
    const mockContainer = {
      clientHeight: 400,
      querySelector(selector) {
        if (selector === ".sync-lyric.active") {
          return { offsetTop: 600, clientHeight: 40 };
        }
        return null;
      },
      scrollTo(opts) {
        scrollCalledWith = opts;
      }
    };

    const fn = new Function('container', `${fnMatch[0]}; scrollLyricsContainer(container);`);
    fn(mockContainer);

    assert.notStrictEqual(scrollCalledWith, null, "container.scrollTo must be invoked");
    // 600 - (400 / 2) + (40 / 2) = 600 - 200 + 20 = 420
    assert.strictEqual(scrollCalledWith.top, 420);
    assert.strictEqual(scrollCalledWith.behavior, 'smooth');
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. GENIUS API INTEGRATION TESTS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 5. Genius API Integration Tests ---');

  const config = require(path.join(__dirname, '../js/config.js'));
  const LyricsServiceModule = require(path.join(__dirname, '../js/lyrics-service.js'));

  runTest('js/config.js: Stores official Genius API credentials', () => {
    assert.strictEqual(config.GENIUS_CLIENT_ID, 'E1N1Aut_Zmvo__w0Hh4ICOUux-uqUMHrNM2AKghdgmdxviwynJlPNA-SF5yVbb7e');
    assert.strictEqual(config.GENIUS_CLIENT_SECRET, 'BKpgIx8hnG_FbnZNdgzlfqDrgrc1X_ikfojvEuXlomH5Svy7njtsP-IoOE28rX98WihwHnwnlOVSqgwoQkoo-Q');
    assert.strictEqual(config.GENIUS_ACCESS_TOKEN, '0-K4xbMFx9GhebvtIP6zvx14fmcXf1L9XeCBbNznQ6YMiPzMTYfOQYx6ucIhwdVR');
  });

  runTest('js/lyrics-service.js: queryGenius & token support for fallback lyrics', () => {
    assert.strictEqual(typeof LyricsServiceModule.queryGenius, 'function', 'queryGenius function must be exported');
    assert.strictEqual(typeof LyricsServiceModule.getGeniusToken, 'function', 'getGeniusToken function must be exported');
    assert.strictEqual(LyricsServiceModule.DEFAULT_GENIUS_TOKEN, '0-K4xbMFx9GhebvtIP6zvx14fmcXf1L9XeCBbNznQ6YMiPzMTYfOQYx6ucIhwdVR');
  });

  await runAsyncTest('api/lyrics.js: fetchGeniusMetadata integration with official access token', async () => {
    assert.strictEqual(typeof lyricsHandler.fetchGeniusMetadata, 'function', 'fetchGeniusMetadata must be exported on lyrics handler');
    assert.strictEqual(typeof lyricsHandler.fetchLyrics, 'function', 'fetchLyrics must be exported on lyrics handler');
    
    // Test live query to Genius Search API
    const meta = await lyricsHandler.fetchGeniusMetadata('Kesariya Arijit Singh');
    if (meta) {
      assert.ok(meta.id, 'Genius metadata must contain song id');
      assert.ok(meta.url && meta.url.includes('genius.com'), 'Genius metadata url must point to genius.com');
      assert.ok(meta.full_title, 'Genius metadata must contain full_title');
    }
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. SMOKED LIQUID GLASS UPDATE POP-UP MODAL (index.html)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 6. Smoked Liquid Glass Update Pop-Up Modal Tests ---');

  runTest('index.html: Update welcome pop-up modal presence, markup & action handlers', () => {
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

    assert.ok(html.includes('id="updateWelcomeModal"'), '#updateWelcomeModal markup must be present in DOM');
    assert.ok(html.includes('showUpdatePopup'), 'showUpdatePopup function must be defined');
    assert.ok(html.includes('closeUpdatePopup'), 'closeUpdatePopup function must be defined');
    assert.ok(html.includes('V Music by VD • Systems Live'), 'Modal title must contain "V Music by VD • Systems Live"');
    assert.ok(html.includes('Start Listening'), 'Action button "Start Listening" must be present');
    assert.ok(html.includes('Official-First Search Ranking'), 'Must summarize Official-First Search Ranking');
    assert.ok(html.includes('Originals Only'), 'Must summarize Originals Only slide toggle');
    assert.ok(html.includes('Synced Lyrics Auto-Scrolling'), 'Must summarize Synced Lyrics Auto-Scrolling');
    assert.ok(html.includes('VDAI Neural Music Matcher'), 'Must summarize VDAI Neural Music Matcher');
    assert.ok(html.includes('Connected Serverless APIs') || html.includes('Connected Vercel Serverless APIs'), 'Must summarize connected serverless APIs');
    assert.ok(html.includes('Multi-Platform App Downloads'), 'Must summarize app & song downloads');

    // Verify zero native dialogs
    const dialogMatches = html.match(/\b(alert|prompt|confirm)\s*\(/g) || [];
    assert.strictEqual(dialogMatches.length, 0, 'Zero native dialogs allowed');
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 7. CLEAN HOME PAGE & ZERO-LAG LIVE LYRICS OPTIMIZATION TESTS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 7. Clean Home Page & Zero-Lag Live Lyrics Optimization Tests ---');

  runTest('Catalog Audit: Elimination of Believer, Achyutam Keshavam, Bones, and Match 98%', () => {
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    const catalogJs = fs.readFileSync(path.join(__dirname, '../api/catalog.js'), 'utf8');
    const serverJs = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');

    // Believer must not exist in index.html, api/catalog.js, or server.js
    assert.strictEqual(html.includes('"Believer"'), false, '"Believer" must be removed from index.html');
    assert.strictEqual(catalogJs.includes('"Believer"'), false, '"Believer" must be removed from api/catalog.js');
    assert.strictEqual(serverJs.includes('"Believer"'), false, '"Believer" must be removed from server.js');

    // Achyutam Keshavam must not exist
    assert.strictEqual(html.includes('Achyutam Keshavam'), false, 'Achyutam Keshavam must be removed from index.html');
    assert.strictEqual(catalogJs.includes('Achyutam Keshavam'), false, 'Achyutam Keshavam must be removed from api/catalog.js');
    assert.strictEqual(serverJs.includes('Achyutam Keshavam'), false, 'Achyutam Keshavam must be removed from server.js');

    // Bones must not exist
    assert.strictEqual(html.includes('"Bones"'), false, '"Bones" must be removed from index.html');
    assert.strictEqual(catalogJs.includes('"Bones"'), false, '"Bones" must be removed from api/catalog.js');
    assert.strictEqual(serverJs.includes('"Bones"'), false, '"Bones" must be removed from server.js');

    // Match 98% badge and card must not exist
    assert.strictEqual(html.includes('Match 98%'), false, 'Match 98% tag must be removed from index.html');
    assert.strictEqual(html.includes('.vdai-match-tag'), false, '.vdai-match-tag CSS must be removed from index.html');
  });

  runTest('Home Page Audit: ONLY liked songs are rendered in #homeTracksList', () => {
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

    // Verify home tracklist renders strictly liked tracks
    assert.ok(html.includes('renderTrackList("homeTracksList", liked)'), 'homeTracksList must be rendered with liked tracks');
    assert.ok(html.includes('const liked = tracks.filter((t) => t.liked)'), 'liked array must be filtered by t.liked');

    // Verify empty state for when liked songs are empty
    assert.ok(html.includes('No Liked Songs Yet'), 'Clean empty state message must be present for homeTracksList');
  });

  runTest('Lyrics Optimization: Zero rendering lag with scoped class mutation', () => {
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

    // .active and .past toggles must only happen when (changed || forceScroll)
    assert.ok(html.includes('if (changed || forceScroll) {'), 'Class toggles must be guarded by changed || forceScroll');
    assert.ok(html.includes('activeEls[k].style.setProperty("--line-progress", pctStr)'), 'Line progress style must be set directly on active line');
  });

  runTest('Lyrics Optimization: Instant live lyrics on pause (no cutting to artist/album)', () => {
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

    // miniSub.textContent must stay live with curLine.text and not cut to artist/album on pause
    assert.ok(html.includes('miniSub.textContent = curLine.text;'), 'miniSub.textContent must set curLine.text');
    assert.strictEqual(html.includes('miniSub.textContent = isPlaying ? curLine.text'), false, 'miniSub must not wipe lyric text when paused');

    // Pause event listeners must trigger syncLyricsVisuals(true) immediately to freeze exact lyric word
    assert.ok(html.includes('syncLyricsVisuals(true)'), 'Pause actions must call syncLyricsVisuals(true) to freeze instantly');
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // RESULTS SUMMARY
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n========================================');
  console.log(`Test Execution Summary:`);
  console.log(`Passed: ${testsPassed}`);
  console.log(`Failed: ${testsFailed}`);
  console.log('========================================\n');

  if (testsFailed > 0) {
    process.exit(1);
  } else {
    console.log('🎉 ALL API, RANKING & VDAI TESTS PASSED! 100% SUCCESS RATE\n');
    process.exit(0);
  }
})();
