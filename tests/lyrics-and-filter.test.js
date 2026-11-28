/**
 * Comprehensive Test Suite for VMusic:
 * 1. LRC Parser (standard mm:ss.xx, 3-digit ms mm:ss.xxx, unordered lines, plain fallback, empty/instrumental)
 * 2. Metadata Normalizer (strip "(Official Video)", "(Lyrical)", "[Remastered]", "(Remastered)", "ft.", "feat." noise)
 * 3. computeLineProgress (horizontal sweep 0..100 clamped)
 * 4. Authentic Song Filter (studio tracks, 13 fake edits blocked, clips < 90s blocked, compilations < 20m blocked, 20m+ mixes allowed & badged)
 * 5. index.html & manifest.json Integrity (zero alert/prompt/confirm, keyboard shortcuts, mediaSession, HTML5 <audio>, responsive styles)
 * 6. Server.js API Integration (/api/health and /api/search?q=test)
 */

const assert = require('assert');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn } = require('child_process');

const LyricsService = require(path.join(__dirname, '../js/lyrics-service.js'));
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

(async () => {
  console.log('\n========================================');
  console.log('🧪 Starting VMusic Verification Test Suite');
  console.log('========================================\n');

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. LRC PARSER TESTS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- 1. LRC Parser & Lyrics Tests ---');

  runTest('parseLrc: Standard [mm:ss.xx] timestamps', () => {
    const lrc = `
      [00:12.34]First line of standard lyric
      [00:15.80]Second line of standard lyric
      [00:22.00]Third line ending
    `;
    const result = LyricsService.parseLrc(lrc);
    assert.strictEqual(result.length, 3);
    assert.strictEqual(result[0].startSec, 12.34);
    assert.strictEqual(result[0].endSec, 15.8);
    assert.strictEqual(result[0].text, 'First line of standard lyric');

    assert.strictEqual(result[1].startSec, 15.8);
    assert.strictEqual(result[1].endSec, 22.0);
    assert.strictEqual(result[1].text, 'Second line of standard lyric');

    assert.strictEqual(result[2].startSec, 22.0);
    assert.strictEqual(result[2].endSec, 27.0); // +5s standard fallback for last line
    assert.strictEqual(result[2].text, 'Third line ending');
  });

  runTest('parseLrc: 3-digit ms [mm:ss.xxx] timestamps', () => {
    const lrc = `
      [01:05.125]High precision millisecond lyric line
      [01:08.500]Next lyric with 500ms
      [01:12.999]Closing lyric with 999ms
    `;
    const result = LyricsService.parseLrc(lrc);
    assert.strictEqual(result.length, 3);
    assert.strictEqual(result[0].startSec, 65.125);
    assert.strictEqual(result[0].endSec, 68.5);
    assert.strictEqual(result[0].text, 'High precision millisecond lyric line');

    assert.strictEqual(result[1].startSec, 68.5);
    assert.strictEqual(result[1].endSec, 72.999);
    assert.strictEqual(result[1].text, 'Next lyric with 500ms');

    assert.strictEqual(result[2].startSec, 72.999);
    assert.strictEqual(result[2].endSec, 77.999);
    assert.strictEqual(result[2].text, 'Closing lyric with 999ms');
  });

  runTest('parseLrc: Unordered lines sorted ascending by startSec', () => {
    const lrc = `
      [00:30.00]Third line out of order
      [00:10.00]First line
      [00:20.00]Second line
    `;
    const result = LyricsService.parseLrc(lrc);
    assert.strictEqual(result.length, 3);
    assert.strictEqual(result[0].startSec, 10.0);
    assert.strictEqual(result[0].endSec, 20.0);
    assert.strictEqual(result[0].text, 'First line');

    assert.strictEqual(result[1].startSec, 20.0);
    assert.strictEqual(result[1].endSec, 30.0);
    assert.strictEqual(result[1].text, 'Second line');

    assert.strictEqual(result[2].startSec, 30.0);
    assert.strictEqual(result[2].endSec, 35.0);
    assert.strictEqual(result[2].text, 'Third line out of order');
  });

  runTest('parseLrc: Plain lyrics fallback (no timestamps)', () => {
    const plainText = `
      Verse 1: This is a plain lyric line without tags
      Verse 2: Another plain lyric line follows
      Chorus: The melody resonates here
    `;
    const durationSec = 120;
    const result = LyricsService.parseLrc(plainText, durationSec);
    assert.strictEqual(result.length, 3);
    assert.strictEqual(result[0].text, 'Verse 1: This is a plain lyric line without tags');
    assert.strictEqual(result[1].text, 'Verse 2: Another plain lyric line follows');
    assert.strictEqual(result[2].text, 'Chorus: The melody resonates here');

    assert.ok(result[0].startSec < result[0].endSec);
    assert.ok(result[1].startSec === result[0].endSec);
    assert.ok(result[2].startSec === result[1].endSec);
    assert.ok(result[2].endSec <= durationSec);
  });

  runTest('parseLrc: Empty string, null, undefined, or instrumental returns []', () => {
    assert.deepStrictEqual(LyricsService.parseLrc(''), []);
    assert.deepStrictEqual(LyricsService.parseLrc(null), []);
    assert.deepStrictEqual(LyricsService.parseLrc(undefined), []);
    assert.deepStrictEqual(LyricsService.parseLrc('   \n  \t '), []);
    assert.deepStrictEqual(LyricsService.parseLrc('Instrumental'), []);
    assert.deepStrictEqual(LyricsService.parseLrc('[instrumental]'), []);
    assert.deepStrictEqual(LyricsService.parseLrc('(instrumental)'), []);
    assert.deepStrictEqual(LyricsService.parseLrc('Lyrics unavailable'), []);
    assert.deepStrictEqual(LyricsService.parseLrc('No lyrics found'), []);
    assert.deepStrictEqual(LyricsService.parseLrc('[00:10.00] [instrumental]'), []);
    assert.deepStrictEqual(LyricsService.parseLrc('[ar: The Artist]\n[ti: The Song]\n[al: The Album]'), []);
  });

  runTest('computeLineProgress: Returns clamped percentage 0..100', () => {
    const start = 10;
    const end = 20;

    assert.strictEqual(LyricsService.computeLineProgress(5, start, end), 0);
    assert.strictEqual(LyricsService.computeLineProgress(10, start, end), 0);
    assert.strictEqual(LyricsService.computeLineProgress(15, start, end), 50);
    assert.strictEqual(LyricsService.computeLineProgress(12.5, start, end), 25);
    assert.strictEqual(LyricsService.computeLineProgress(17.5, start, end), 75);
    assert.strictEqual(LyricsService.computeLineProgress(20, start, end), 100);
    assert.strictEqual(LyricsService.computeLineProgress(25, start, end), 100);

    // Edge cases
    assert.strictEqual(LyricsService.computeLineProgress(NaN, start, end), 0);
    assert.strictEqual(LyricsService.computeLineProgress(21, 20, 20), 100);
    assert.strictEqual(LyricsService.computeLineProgress(15, 20, 20), 0);
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. METADATA NORMALIZER TESTS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 2. Metadata Normalizer Tests ---');

  runTest('normalizeMetadata: Strips (Official Video), (Lyrical), [Remastered], (Remastered), ft., feat. noise', () => {
    const t1 = LyricsService.normalizeMetadata('Song Title (Official Video)', 'Artist Name');
    assert.strictEqual(t1.title, 'Song Title');
    assert.strictEqual(t1.artist, 'Artist Name');

    const t2 = LyricsService.normalizeMetadata('Song Title (Lyrical)', 'Artist Name');
    assert.strictEqual(t2.title, 'Song Title');

    const t3 = LyricsService.normalizeMetadata('Song Title [Remastered]', 'Artist Name');
    assert.strictEqual(t3.title, 'Song Title');

    const t4 = LyricsService.normalizeMetadata('Song Title (Remastered 2021)', 'Artist Name');
    assert.strictEqual(t4.title, 'Song Title');

    const t5 = LyricsService.normalizeMetadata('Song Title [Official Music Video]', 'Artist Name');
    assert.strictEqual(t5.title, 'Song Title');

    const t6 = LyricsService.normalizeMetadata('Song Title (Official Audio)', 'Artist Name');
    assert.strictEqual(t6.title, 'Song Title');

    const t7 = LyricsService.normalizeMetadata('Song Title feat. Guest Singer', 'Artist Name ft. Collaborator');
    assert.strictEqual(t7.title, 'Song Title');
    assert.strictEqual(t7.artist, 'Artist Name');

    const t8 = LyricsService.normalizeMetadata('Song Title ft. Drake', 'Artist Name');
    assert.strictEqual(t8.title, 'Song Title');

    const t9 = LyricsService.normalizeMetadata('Song Title (feat. The Weeknd)', 'Artist Name');
    assert.strictEqual(t9.title, 'Song Title');

    const t10 = LyricsService.normalizeMetadata('Complex Track (Official Video) [Remastered] ft. Pitbull', 'Main Artist feat. Akon');
    assert.strictEqual(t10.title, 'Complex Track');
    assert.strictEqual(t10.artist, 'Main Artist');
  });

  runTest('normalizeMetadata: Supports track object argument format', () => {
    const norm = LyricsService.normalizeMetadata({
      title: 'Shape of You (Official Music Video)',
      artist: 'Ed Sheeran ft. Someone'
    });
    assert.strictEqual(norm.title, 'Shape of You');
    assert.strictEqual(norm.artist, 'Ed Sheeran');
  });

  runTest('scoreLyricsMatch: Accurate candidate ranking and rejection of mismatches', () => {
    // 1. Exact title + artist + duration match -> very high score
    const perfectCandidate = {
      trackName: 'Kesariya',
      artistName: 'Arijit Singh',
      duration: 268,
      syncedLyrics: '[00:10.00] Kesariya tera ishq hai piya'
    };
    const score1 = LyricsService.scoreLyricsMatch(perfectCandidate, 'Kesariya', 'Arijit Singh', 268);
    assert.ok(score1 >= 100, `Expected score1 >= 100, got ${score1}`);

    // 2. Unrelated song title -> score must be 0 (rejected)
    const unrelatedCandidate = {
      trackName: 'Blinding Lights',
      artistName: 'The Weeknd',
      duration: 200,
      syncedLyrics: '[00:10.00] I said ooh'
    };
    const score2 = LyricsService.scoreLyricsMatch(unrelatedCandidate, 'Kesariya', 'Arijit Singh', 268);
    assert.strictEqual(score2, 0, 'Unrelated title must be rejected with score 0');

    // 3. Huge duration difference (e.g. 10m extended vs 3m studio) -> severely penalized
    const outOfSyncCandidate = {
      trackName: 'Kesariya',
      artistName: 'Arijit Singh',
      duration: 650, // 10+ minutes vs 4 minutes
      syncedLyrics: '[00:10.00] Intro'
    };
    const score3 = LyricsService.scoreLyricsMatch(outOfSyncCandidate, 'Kesariya', 'Arijit Singh', 268);
    assert.ok(score3 < score1, 'Severe duration difference must have lower score');
  });

  runTest('renderLyricsHTML: Displays "No lyrics available, we work on it" when lyrics array is empty', () => {
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    assert.ok(html.includes('No lyrics available, we work on it'), 'index.html must display user-requested fallback message');
  });

  runTest('Brand Icon & Logo: assets/icon.svg, icon.png, icon.jpg all exist with valid sizes', () => {
    const svgPath = path.join(__dirname, '../assets/icon.svg');
    const pngPath = path.join(__dirname, '../assets/icon.png');
    const jpgPath = path.join(__dirname, '../assets/icon.jpg');

    assert.ok(fs.existsSync(svgPath), 'icon.svg must exist');
    assert.ok(fs.existsSync(pngPath), 'icon.png must exist');
    assert.ok(fs.existsSync(jpgPath), 'icon.jpg must exist');

    assert.ok(fs.statSync(svgPath).size > 1000, 'icon.svg size must be > 1KB');
    assert.ok(fs.statSync(pngPath).size > 10000, 'icon.png size must be > 10KB');
    assert.ok(fs.statSync(jpgPath).size > 10000, 'icon.jpg size must be > 10KB');
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. AUTHENTIC TRACK FILTER TESTS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 3. Song Filter Tests ---');

  runTest('filterAuthenticTracks: Standard studio track allowed (badge: "Studio")', () => {
    const studioTrack = {
      id: 'track-101',
      title: 'Blinding Lights',
      artist: 'The Weeknd',
      album: 'After Hours',
      durationSec: 200
    };
    const result = SongFilter.isAuthenticTrack(studioTrack);
    assert.strictEqual(result.allowed, true);
    assert.strictEqual(result.badge, 'Studio');

    const batch = SongFilter.filterAuthenticTracks([studioTrack]);
    assert.strictEqual(batch.allowed.length, 1);
    assert.strictEqual(batch.blocked.length, 0);
    assert.strictEqual(batch.allowed[0].badge, 'Studio');
    assert.strictEqual(batch.allowed[0].isAllowed, true);
  });

  runTest('filterAuthenticTracks: Fake edits blocked (13 distinct patterns)', () => {
    const fakeEdits = [
      { name: 'slowed', title: 'Midnight City (Slowed)' },
      { name: 'reverb', title: 'Starboy (Slowed + Reverb)' },
      { name: '8d audio', title: 'Believer (8D Audio 360)' },
      { name: 'nightcore', title: 'Rockefeller Street (Nightcore Mix)' },
      { name: 'sped up', title: 'Heat Waves (Sped Up)' },
      { name: 'bass boosted', title: 'Tokyo Drift (Bass Boosted)' },
      { name: 'tiktok version', title: 'Unholy (TikTok Version)' },
      { name: 'status video', title: 'Romantic Melody (Status Video WhatsApp)' },
      { name: 'ringtone', title: 'Flute Theme (Ringtone Download)' },
      { name: 'karaoke', title: 'My Way (Karaoke Instrumental)' },
      { name: 'cover by', title: 'Someone Like You (Cover by Emma)' },
      { name: 'fan made', title: 'Avengers Theme (Fan Made Orchestral)' },
      { name: '1 hour loop', title: 'Lofi Study Beats (1 Hour Loop)' }
    ];

    fakeEdits.forEach(({ name, title }) => {
      const track = {
        id: `fake-${name}`,
        title,
        artist: 'Unknown Uploader',
        durationSec: 240
      };
      const check = SongFilter.isAuthenticTrack(track);
      assert.strictEqual(check.allowed, false, `Expected fake edit "${name}" to be blocked`);
      assert.ok(check.reason.includes('Unofficial edit'), `Reason should mention unofficial edit for "${name}", got: ${check.reason}`);
    });
  });

  runTest('filterAuthenticTracks: Clips < 90s blocked', () => {
    const shortClip = {
      id: 'clip-1',
      title: 'Guitar Solo Intro Snippet',
      artist: 'Lead Guitarist',
      durationSec: 45
    };
    const check = SongFilter.isAuthenticTrack(shortClip);
    assert.strictEqual(check.allowed, false);
    assert.strictEqual(check.reason, 'Blocked (< 90s clip)');

    const boundaryClip = {
      id: 'clip-2',
      title: 'Teaser Preview',
      artist: 'Artist',
      durationSec: 89
    };
    assert.strictEqual(SongFilter.isAuthenticTrack(boundaryClip).allowed, false);
    assert.strictEqual(SongFilter.isAuthenticTrack(boundaryClip).reason, 'Blocked (< 90s clip)');

    const validClip = {
      id: 'clip-3',
      title: 'Short Studio Interlude',
      artist: 'Artist',
      durationSec: 90
    };
    assert.strictEqual(SongFilter.isAuthenticTrack(validClip).allowed, true);
  });

  runTest('filterAuthenticTracks: Compilations < 20m blocked', () => {
    const shortCompilations = [
      { title: 'Best of Arijit Singh - 5 Min Sampler', durationSec: 300, term: 'best of' },
      { title: 'Top 10 Pop Hits Mashup', durationSec: 420, term: 'top 10' },
      { title: 'Top 20 EDM Bangers', durationSec: 600, term: 'top 20' },
      { title: 'Top 50 Songs Preview', durationSec: 800, term: 'top 50' },
      { title: 'Club Mashup 2026', durationSec: 250, term: 'mashup' },
      { title: 'Bollywood Romantic Jukebox Mini', durationSec: 540, term: 'jukebox' },
      { title: 'Non-stop Dance Party (Short Edit)', durationSec: 720, term: 'non-stop' },
      { title: 'Greatest Hits Sampler', durationSec: 650, term: 'greatest hits' },
      { title: 'Summer Mega Mix Edit', durationSec: 480, term: 'mega mix' }
    ];

    shortCompilations.forEach(({ title, durationSec, term }) => {
      const track = {
        id: `comp-${term}`,
        title,
        artist: 'Various Artists',
        durationSec
      };
      const check = SongFilter.isAuthenticTrack(track);
      assert.strictEqual(check.allowed, false, `Expected compilation "${term}" < 20m to be blocked`);
      assert.ok(check.reason.includes('Compilation < 20m'), `Reason should mention Compilation < 20m, got: ${check.reason}`);
    });
  });

  runTest('filterAuthenticTracks: 20m+ compositions allowed and badged "20m+ Mix"', () => {
    const longMix = {
      id: 'mix-1455',
      title: 'Non-Stop Ambient Meditation & Chillout Session',
      artist: 'VMusic Studio Lab',
      durationSec: 1455
    };
    const check = SongFilter.isAuthenticTrack(longMix);
    assert.strictEqual(check.allowed, true);
    assert.strictEqual(check.badge, '20m+ Mix');

    const longCompilation = {
      id: 'comp-1200',
      title: 'Best of Hans Zimmer Orchestral Jukebox',
      artist: 'Hans Zimmer',
      durationSec: 1200
    };
    const checkComp = SongFilter.isAuthenticTrack(longCompilation);
    assert.strictEqual(checkComp.allowed, true);
    assert.strictEqual(checkComp.badge, '20m+ Mix');

    const multiTrackCollection = {
      id: 'collection-20',
      title: 'Greatest Hits Ultimate Box Set',
      artist: 'Queen',
      durationSec: 600,
      trackCount: 22
    };
    const checkBoxSet = SongFilter.isAuthenticTrack(multiTrackCollection);
    assert.strictEqual(checkBoxSet.allowed, true);
    assert.strictEqual(checkBoxSet.badge, '20m+ Mix');
  });

  runTest('filterAuthenticTracks: Batch processing returns allowed, blocked, and annotates tracks', () => {
    const tracks = [
      { id: 1, title: 'Studio Hit', artist: 'Artist A', durationSec: 210 },
      { id: 2, title: 'Hit (Slowed + Reverb)', artist: 'Artist B', durationSec: 240 },
      { id: 3, title: 'Quick Audio Clip', artist: 'Artist C', durationSec: 60 },
      { id: 4, title: 'Best of 90s Mashup', artist: 'Artist D', durationSec: 400 },
      { id: 5, title: 'Full DJ Set Mix', artist: 'Artist E', durationSec: 1500 }
    ];

    const result = SongFilter.filterAuthenticTracks(tracks);

    assert.strictEqual(result.allowed.length, 2);
    assert.strictEqual(result.blocked.length, 3);

    assert.strictEqual(result.allowed[0].id, 1);
    assert.strictEqual(result.allowed[0].badge, 'Studio');
    assert.strictEqual(result.allowed[0].isAllowed, true);

    assert.strictEqual(result.allowed[1].id, 5);
    assert.strictEqual(result.allowed[1].badge, '20m+ Mix');
    assert.strictEqual(result.allowed[1].isAllowed, true);

    assert.strictEqual(result.blocked[0].track.id, 2);
    assert.ok(result.blocked[0].reason.includes('Unofficial edit'));

    assert.strictEqual(result.blocked[1].track.id, 3);
    assert.strictEqual(result.blocked[1].reason, 'Blocked (< 90s clip)');

    assert.strictEqual(result.blocked[2].track.id, 4);
    assert.ok(result.blocked[2].reason.includes('Compilation < 20m'));
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. UI & APPLICATION INTEGRITY TESTS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 4. UI & Application Integrity Tests ---');

  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../manifest.json'), 'utf8'));

  runTest('manifest.json: Name, short_name, theme_color, and display', () => {
    assert.strictEqual(manifest.name, 'V Music by VD');
    assert.strictEqual(manifest.short_name, 'V Music');
    assert.strictEqual(manifest.theme_color, '#08080a');
    assert.strictEqual(manifest.background_color, '#08080a');
    assert.strictEqual(manifest.display, 'standalone');
  });

  runTest('index.html: Zero native dialogs alert(), prompt(), confirm()', () => {
    const alertMatches = html.match(/\balert\s*\(/g);
    const promptMatches = html.match(/\bprompt\s*\(/g);
    const confirmMatches = html.match(/\bconfirm\s*\(/g);
    assert.strictEqual(alertMatches, null, 'No native alert() calls');
    assert.strictEqual(promptMatches, null, 'No native prompt() calls');
    assert.strictEqual(confirmMatches, null, 'No native confirm() calls');
  });

  runTest('index.html: HTML5 <audio> tag presence and mediaSession handlers', () => {
    assert.ok(html.includes('<audio') && html.includes('id="audioPlayer"'), 'HTML5 <audio id="audioPlayer"> must exist');
    assert.ok(html.includes('navigator.mediaSession'), 'navigator.mediaSession must be used');
    assert.ok(html.includes('"play"') || html.includes("'play'"), 'play action handler wired');
    assert.ok(html.includes('"pause"') || html.includes("'pause'"), 'pause action handler wired');
    assert.ok(html.includes('previoustrack') && html.includes('nexttrack'), 'previoustrack/nexttrack wired');
    assert.ok(html.includes('seekto') && html.includes('seekbackward') && html.includes('seekforward'), 'seek actions wired');
  });

  runTest('index.html: Keyboard shortcuts (Space, Left/Right, Shift+Left/Right, L, Q, M, /, Esc)', () => {
    assert.ok(html.includes('ArrowLeft') && html.includes('ArrowRight'), 'Arrow keys');
    assert.ok(html.includes('shiftKey'), 'Shift key');
    assert.ok(html.includes('e.code === "Space"') || html.includes("e.code === 'Space'"), 'Space key');
    assert.ok(html.includes('"l"') || html.includes("'l'"), 'L key');
    assert.ok(html.includes('"q"') || html.includes("'q'"), 'Q key');
    assert.ok(html.includes('"m"') || html.includes("'m'"), 'M key');
    assert.ok(html.includes('"/"') || html.includes("'/'"), '/ key');
    assert.ok(html.includes('Escape'), 'Escape key');
  });

  runTest('index.html: Script inclusions for song-filter and lyrics-service', () => {
    assert.ok(html.includes('js/song-filter.js'), 'Must include js/song-filter.js');
    assert.ok(html.includes('js/lyrics-service.js'), 'Must include js/lyrics-service.js');
  });

  runTest('Responsive layout styles: Desktop 1440px, Tablet 820px, Mobile 390px', () => {
    const responsiveCss = fs.existsSync(path.join(__dirname, '../css/responsive.css'))
      ? fs.readFileSync(path.join(__dirname, '../css/responsive.css'), 'utf8')
      : '';
    const combined = html + '\n' + responsiveCss;

    // Mobile: max-width 780px hides sidebar, displays mobile-header, mini-player, and tab bar (covers 390px)
    const hasMobile = combined.includes('max-width: 780px') &&
      combined.includes('.mobile-header') &&
      combined.includes('.mobile-mini-player') &&
      combined.includes('.mobile-tab-bar');

    // Tablet: max-width 1120px / 940px hides lyrics rail & volume control (covers 820px tablet)
    const hasTablet = combined.includes('max-width: 1120px') &&
      combined.includes('max-width: 940px') &&
      combined.includes('.lyrics-rail');

    // Desktop: default desktop stage with desktop topbar, sidebar, and lyrics rail (covers 1440px desktop)
    const hasDesktop = combined.includes('.desktop-topbar') &&
      combined.includes('.sidebar') &&
      combined.includes('.lyrics-rail') &&
      combined.includes('.app-shell');

    assert.ok(hasMobile, 'Mobile breakpoint (<780px) styles missing');
    assert.ok(hasTablet, 'Tablet breakpoint (<1120px/<940px) styles missing');
    assert.ok(hasDesktop, 'Desktop base layout styles missing');
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. SERVER BACKEND INTEGRATION TESTS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 5. Server Backend Integration Tests ---');

  await runAsyncTest('server.js: Starts and responds to /api/health and /api/search?q=test', async () => {
    const testPort = '3971';
    const serverProcess = spawn('node', ['server.js'], {
      cwd: path.join(__dirname, '..'),
      env: { ...process.env, PORT: testPort }
    });

    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Server failed to start in 3s')), 3000);
        serverProcess.stdout.on('data', (d) => {
          if (d.toString().includes('Backend Server Running')) {
            clearTimeout(timer);
            resolve();
          }
        });
        serverProcess.on('error', (e) => {
          clearTimeout(timer);
          reject(e);
        });
      });

      // 1. Check /api/health
      const healthRes = await new Promise((resolve, reject) => {
        http.get(`http://localhost:${testPort}/api/health`, (res) => {
          let body = '';
          res.on('data', c => body += c);
          res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
        }).on('error', reject);
      });

      assert.strictEqual(healthRes.status, 200);
      assert.strictEqual(healthRes.body.status, 'online');
      assert.ok(healthRes.body.app === 'V Music by VD' || healthRes.body.app.toLowerCase() === 'vmusic by vd');

      // 2. Check /api/search?q=test
      const searchRes = await new Promise((resolve, reject) => {
        http.get(`http://localhost:${testPort}/api/search?q=test`, (res) => {
          let body = '';
          res.on('data', c => body += c);
          res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
        }).on('error', reject);
      });

      assert.strictEqual(searchRes.status, 200);
      assert.ok(Array.isArray(searchRes.body.results));
      assert.ok(searchRes.body.results.length > 0);

      // 3. Check /api/downloads metadata endpoint
      const downloadRes = await new Promise((resolve, reject) => {
        http.get(`http://localhost:${testPort}/api/downloads`, (res) => {
          let body = '';
          res.on('data', c => body += c);
          res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
        }).on('error', reject);
      });

      assert.strictEqual(downloadRes.status, 200);
      assert.ok(downloadRes.body.platforms.android);
      assert.ok(downloadRes.body.platforms.windows);
      assert.ok(downloadRes.body.platforms.macos);
      assert.ok(downloadRes.body.platforms.ios);
      assert.ok(downloadRes.body.platforms.web);
      assert.strictEqual(downloadRes.body.platforms.android.filename, 'vmusicbyvd.apk');
      assert.strictEqual(downloadRes.body.platforms.windows.filename, 'vmusicbyvd.exe');
      assert.strictEqual(downloadRes.body.platforms.macos.filename, 'vmusicbyvd-mac.zip');

    } finally {
      serverProcess.kill();
    }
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
    console.log('🎉 ALL TESTS PASSED! 100% SUCCESS RATE\n');
    process.exit(0);
  }
})();
