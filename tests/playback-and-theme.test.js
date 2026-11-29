/**
 * Regression Test Suite for V Music by VD:
 * 1. Playback Cut-Off & Instant-Skip Fixes (index.html inline script executed in Node VM)
 * 2. White Accent Theme & Contrast Audit (index.html + assets/icon.svg)
 * 3. Uploaded 3D Ribbon V Logo Assets, Manifest & Service Worker Parity
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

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

function createMockElement(id) {
  const listeners = {};
  const classes = new Set();
  const attrs = {};
  const styleProps = {};
  return {
    id,
    textContent: '',
    innerHTML: '',
    value: '',
    src: '',
    currentTime: 0,
    duration: NaN,
    paused: true,
    muted: false,
    volume: 1,
    dataset: {},
    children: [],
    style: {
      setProperty(k, v) { styleProps[k] = v; },
      removeProperty(k) { delete styleProps[k]; },
      get width() { return styleProps.width || ''; },
      set width(v) { styleProps.width = v; },
      get transform() { return styleProps.transform || ''; },
      set transform(v) { styleProps.transform = v; }
    },
    classList: {
      add(...cls) { cls.forEach(c => classes.add(c)); },
      remove(...cls) { cls.forEach(c => classes.delete(c)); },
      toggle(c, force) {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c); else classes.add(c);
        } else if (force) classes.add(c); else classes.delete(c);
      },
      contains(c) { return classes.has(c); }
    },
    setAttribute(k, v) { attrs[k] = v; },
    getAttribute(k) { return attrs[k]; },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    scrollTo() {},
    focus() {},
    select() {},
    blur() {},
    pause() { this.paused = true; },
    play() {
      this.paused = false;
      return Promise.resolve();
    },
    addEventListener(ev, fn) {
      if (!listeners[ev]) listeners[ev] = [];
      listeners[ev].push(fn);
    },
    emit(ev, payload = {}) {
      (listeners[ev] || []).forEach(fn => fn(payload));
    }
  };
}

function loadInlinePlaybackSandbox({ fetchImpl } = {}) {
  const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const inlineScript = scriptMatches[scriptMatches.length - 1][1];

  const elements = {};
  const getEl = (id) => {
    if (!elements[id]) elements[id] = createMockElement(id);
    return elements[id];
  };

  const ytCalls = {
    constructorOpts: null,
    loadVideoById: [],
    playVideo: 0,
    pauseVideo: 0,
    seekTo: [],
    currentTime: 0,
    duration: 268,
    videoData: { video_id: 'BddP6PYo2gs' }
  };

  let ytInstance = null;

  class MockYTPlayer {
    constructor(elId, opts) {
      ytCalls.constructorOpts = opts;
      ytInstance = this;
    }
    loadVideoById(vid) {
      ytCalls.loadVideoById.push(vid);
      ytCalls.videoData = { video_id: vid };
    }
    playVideo() { ytCalls.playVideo++; }
    pauseVideo() { ytCalls.pauseVideo++; }
    seekTo(sec, allowSeekAhead) { ytCalls.seekTo.push([sec, allowSeekAhead]); }
    mute() {}
    unMute() {}
    setVolume() {}
    getCurrentTime() { return ytCalls.currentTime; }
    getDuration() { return ytCalls.duration; }
    getVideoData() { return ytCalls.videoData; }
    getPlayerState() { return 1; }
  }

  const docListeners = {};
  const winListeners = {};
  const localStore = {};

  const mockDocument = {
    documentElement: createMockElement('html'),
    body: { appendChild() {}, removeChild() {} },
    activeElement: { tagName: 'BODY', blur() {} },
    getElementById: getEl,
    querySelector: (sel) => getEl(`qs:${sel}`),
    querySelectorAll: () => [],
    createElement: (tag) => createMockElement(tag),
    addEventListener(ev, fn) {
      if (!docListeners[ev]) docListeners[ev] = [];
      docListeners[ev].push(fn);
    }
  };

  const sandbox = {
    console,
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    JSON,
    Promise,
    Error,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    performance: { now: () => Date.now() },
    encodeURIComponent,
    decodeURIComponent,
    document: mockDocument,
    location: { origin: 'https://vmusicbyvd.vercel.app', protocol: 'https:' },
    navigator: {},
    localStorage: {
      getItem: (k) => (k in localStore ? localStore[k] : null),
      setItem: (k, v) => { localStore[k] = String(v); },
      removeItem: (k) => { delete localStore[k]; }
    },
    lucide: { createIcons: () => {} },
    YT: {
      Player: MockYTPlayer,
      PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 }
    },
    fetch: fetchImpl || (() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) }))
  };
  sandbox.window = sandbox;
  sandbox.window.innerWidth = 1280;
  sandbox.window.addEventListener = (ev, fn) => {
    if (!winListeners[ev]) winListeners[ev] = [];
    winListeners[ev].push(fn);
  };
  sandbox.window.VMusicFilter = require(path.join(ROOT, 'js/song-filter.js'));

  const ctx = vm.createContext(sandbox);
  vm.runInContext(inlineScript, ctx, { filename: 'index.html:inline-script.js' });

  // Initialize YT player via onYouTubeIframeAPIReady
  sandbox.onYouTubeIframeAPIReady();
  ytCalls.constructorOpts.events.onReady();

  return {
    ctx,
    sandbox,
    elements,
    getEl,
    ytCalls,
    getYtEvents: () => ytCalls.constructorOpts.events,
    getAudioPlayer: () => getEl('audioPlayer'),
    evalFn: (expr) => vm.runInContext(expr, ctx)
  };
}

function cleanupTimers(sb) {
  sb.evalFn(`
    if (typeof ytTimeInterval !== 'undefined' && ytTimeInterval) { clearInterval(ytTimeInterval); ytTimeInterval = null; }
    if (typeof ytRetryTimer !== 'undefined' && ytRetryTimer) { clearInterval(ytRetryTimer); ytRetryTimer = null; }
    if (typeof fallbackNextTimer !== 'undefined' && fallbackNextTimer) { clearTimeout(fallbackNextTimer); fallbackNextTimer = null; }
    if (typeof toastTimer !== 'undefined' && toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (typeof searchDebounceTimer !== 'undefined' && searchDebounceTimer) { clearTimeout(searchDebounceTimer); searchDebounceTimer = null; }
  `);
}

(async () => {
  console.log('\n========================================');
  console.log('🧪 Starting Playback & Theme Regression Suite');
  console.log('========================================\n');

  console.log('--- 1. Inline Script Syntax & Playback Guards ---');

  runTest('index.html inline <script> compiles cleanly in Node VM', () => {
    const sb = loadInlinePlaybackSandbox();
    assert.strictEqual(typeof sb.sandbox.playTrack, 'function');
    assert.strictEqual(typeof sb.sandbox.isPlayableAudioUrl, 'function');
    assert.strictEqual(typeof sb.sandbox.syncTrackDuration, 'function');
    cleanupTimers(sb);
  });

  runTest('isPlayableAudioUrl rejects youtube.com, youtu.be, actions.google.com, and empty values', () => {
    const sb = loadInlinePlaybackSandbox();
    const fn = sb.sandbox.isPlayableAudioUrl;
    assert.strictEqual(fn(''), false);
    assert.strictEqual(fn(null), false);
    assert.strictEqual(fn(undefined), false);
    assert.strictEqual(fn('https://www.youtube.com/watch?v=BddP6PYo2gs'), false);
    assert.strictEqual(fn('https://youtu.be/BddP6PYo2gs'), false);
    assert.strictEqual(fn('https://actions.google.com/sounds/v1/water/rain_heavy.ogg'), false);
    assert.strictEqual(fn('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/sample.m4a'), true);
    cleanupTimers(sb);
  });

  await runAsyncTest('loadTrendingTracks preserves ytId/videoId and filters actions.google.com streamUrl', async () => {
    const sb = loadInlinePlaybackSandbox({
      fetchImpl: async (url) => {
        if (url.includes('/api/trending')) {
          return {
            ok: true,
            json: async () => ({
              results: [
                {
                  id: 'trend-1',
                  title: 'Hanuman Chalisa',
                  artist: 'Gulshan Kumar',
                  ytId: 'AETFvQonfV8',
                  duration: 580,
                  cover: 'https://i.ytimg.com/vi/AETFvQonfV8/hqdefault.jpg',
                  streamUrl: 'https://actions.google.com/sounds/v1/ambiences/temple_bell.ogg',
                  genre: 'bhakti'
                },
                {
                  id: 'trend-2',
                  title: 'Direct Audio Track',
                  artist: 'Studio Artist',
                  duration: 215,
                  cover: 'assets/icon.jpg',
                  streamUrl: 'https://cdn.example.com/audio/track2.mp3',
                  genre: 'pop'
                }
              ]
            })
          };
        }
        return { ok: true, json: async () => ({}) };
      }
    });

    await sb.sandbox.loadTrendingTracks();
    const t1 = sb.evalFn('tracks.find(t => t.id === "trend-1")');
    const t2 = sb.evalFn('tracks.find(t => t.id === "trend-2")');

    assert.strictEqual(t1.ytId, 'AETFvQonfV8', 'ytId must be preserved');
    assert.strictEqual(t1.videoId, 'AETFvQonfV8', 'videoId must be preserved');
    assert.strictEqual(t1.streamUrl, null, 'actions.google.com streamUrl must be sanitized to null');

    assert.strictEqual(t2.streamUrl, 'https://cdn.example.com/audio/track2.mp3', 'valid direct audio URL must be preserved');
    cleanupTimers(sb);
  });

  runTest('YT.Player receives enablejsapi=1 and origin, and playTrack calls loadVideoById without redundant playVideo', () => {
    const sb = loadInlinePlaybackSandbox();
    const opts = sb.ytCalls.constructorOpts;
    assert.strictEqual(opts.playerVars.enablejsapi, 1);
    assert.strictEqual(opts.playerVars.origin, 'https://vmusicbyvd.vercel.app');

    sb.sandbox.playTrack(0);
    assert.strictEqual(sb.evalFn('currentPlaybackEngine'), 'youtube');
    assert.strictEqual(sb.ytCalls.loadVideoById.length, 1);
    assert.strictEqual(sb.ytCalls.loadVideoById[0], 'BddP6PYo2gs');
    assert.strictEqual(sb.ytCalls.playVideo, 0, 'playVideo must NOT be called synchronously right after loadVideoById');
    cleanupTimers(sb);
  });

  runTest('YouTube PLAYING syncs real duration via getDuration(); stale/mismatched/duplicate ENDED are ignored; genuine ENDED advances', () => {
    const sb = loadInlinePlaybackSandbox();
    const events = sb.getYtEvents();
    const YTState = sb.sandbox.YT.PlayerState;

    // Select track 0 (BddP6PYo2gs, initial durationSec 268)
    sb.sandbox.playTrack(0);

    // 1. Stale ENDED before playback actually started (_hasStartedPlayback === false) must be ignored
    events.onStateChange({ data: YTState.ENDED });
    assert.strictEqual(sb.evalFn('currentTrackIndex'), 0, 'Stale ENDED before PLAYING must not skip track');

    // 2. BUFFERING must not advance track
    events.onStateChange({ data: YTState.BUFFERING });
    assert.strictEqual(sb.evalFn('currentTrackIndex'), 0, 'BUFFERING must not skip track');

    // 3. PLAYING sets _hasStartedPlayback and syncs real duration from getDuration()
    sb.ytCalls.duration = 342.4;
    events.onStateChange({ data: YTState.PLAYING });
    assert.strictEqual(sb.evalFn('tracks[0]._hasStartedPlayback'), true);
    assert.strictEqual(sb.evalFn('tracks[0].durationSec'), 342, 'durationSec must sync to rounded getDuration()');
    assert.strictEqual(sb.evalFn('tracks[0].duration'), '5:42');
    assert.strictEqual(sb.getEl('lcdTotal').textContent, '5:42');
    assert.strictEqual(sb.getEl('npTotalTime').textContent, '5:42');

    // 4. Mismatched video_id ENDED (stale event from another video) must be ignored
    sb.ytCalls.videoData = { video_id: 'OTHER_OLD_VIDEO' };
    events.onStateChange({ data: YTState.ENDED });
    assert.strictEqual(sb.evalFn('currentTrackIndex'), 0, 'ENDED for mismatched video_id must be ignored');

    // 5. ENDED when engine is "audio" must be ignored
    sb.ytCalls.videoData = { video_id: 'BddP6PYo2gs' };
    sb.evalFn('currentPlaybackEngine = "audio"');
    events.onStateChange({ data: YTState.ENDED });
    assert.strictEqual(sb.evalFn('currentTrackIndex'), 0, 'YT ENDED must be ignored when engine is audio');

    // 6. Genuine ENDED advances exactly once; duplicate ENDED on same playbackSeq is ignored
    sb.evalFn('currentPlaybackEngine = "youtube"');
    events.onStateChange({ data: YTState.ENDED });
    assert.strictEqual(sb.evalFn('currentTrackIndex'), 1, 'Genuine ENDED must advance to next track');
    // Calling ENDED again before new track emits PLAYING must be ignored
    events.onStateChange({ data: YTState.ENDED });
    assert.strictEqual(sb.evalFn('currentTrackIndex'), 1, 'Duplicate/pre-start ENDED must not cascade skip');

    cleanupTimers(sb);
  });

  runTest('audioPlayer error & ended are ignored when currentPlaybackEngine === "youtube"', () => {
    const sb = loadInlinePlaybackSandbox();
    sb.sandbox.playTrack(0);
    assert.strictEqual(sb.evalFn('currentPlaybackEngine'), 'youtube');

    const audioEl = sb.getAudioPlayer();
    audioEl.emit('error');
    audioEl.emit('ended');

    assert.strictEqual(sb.evalFn('currentTrackIndex'), 0, 'audioPlayer error/ended must not affect YouTube playback');
    cleanupTimers(sb);
  });

  await runAsyncTest('handlePlaybackFailure rejects non-playable streamUrl and fallbackToAlternativeVideo respects playbackSeq without infinite skip', async () => {
    let searchCalls = 0;
    let resolveSearch;
    const sb = loadInlinePlaybackSandbox({
      fetchImpl: (url) => {
        if (url.includes('/api/search')) {
          searchCalls++;
          return new Promise(resolve => { resolveSearch = resolve; });
        }
        return Promise.resolve({ ok: true, json: async () => ({}) });
      }
    });

    sb.sandbox.playTrack(0);
    // Assign non-playable YouTube watch URL to streamUrl and trigger failure
    sb.evalFn('tracks[0].streamUrl = "https://www.youtube.com/watch?v=BddP6PYo2gs"');
    sb.evalFn('handlePlaybackFailure(tracks[0], 150)');

    // Should NOT switch audioPlayer to youtube.com watch URL
    const audioEl = sb.getAudioPlayer();
    assert.strictEqual(audioEl.src, '', 'audioPlayer.src must never receive youtube.com URL');
    assert.strictEqual(searchCalls, 1, 'fallbackToAlternativeVideo should query /api/search once');

    // User switches to track 2 before fallback search resolves
    sb.sandbox.playTrack(2);
    assert.strictEqual(sb.evalFn('currentTrackIndex'), 2);

    // Resolve stale search with another video
    resolveSearch({
      ok: true,
      json: async () => ({ results: [{ videoId: 'STALE_ALT_ID' }] })
    });
    await new Promise(r => setTimeout(r, 20));

    // Track 2 must NOT be hijacked or skipped by stale fallback
    assert.strictEqual(sb.evalFn('currentTrackIndex'), 2);
    assert.ok(!sb.ytCalls.loadVideoById.includes('STALE_ALT_ID'), 'stale fallback must not call loadVideoById');

    // Also verify calling fallbackToAlternativeVideo when _fallbackTried is already true pauses cleanly instead of infinite skipping
    sb.evalFn('tracks[2]._fallbackTried = true; isPlaying = true; fallbackToAlternativeVideo(tracks[2]);');
    assert.strictEqual(sb.evalFn('currentTrackIndex'), 2, 'must not infinitely skip when _fallbackTried is true');
    assert.strictEqual(sb.evalFn('isPlaying'), false, 'must pause cleanly when fallback is exhausted');

    cleanupTimers(sb);
  });

  runTest('startClock does not prematurely force-skip tracks; index.html contains zero gkCKTuR-ECI', () => {
    assert.strictEqual(html.includes('gkCKTuR-ECI'), false, 'hardcoded gkCKTuR-ECI must be removed');
    const clockMatch = html.match(/function startClock\(\)\s*\{[\s\S]*?playbackRaf = requestAnimationFrame\(frame\);\s*\}/);
    assert.notStrictEqual(clockMatch, null, 'startClock must exist');
    assert.strictEqual(clockMatch[0].includes('nextTrack()'), false, 'startClock must never call nextTrack()');
  });

  await runAsyncTest('Bug 1: audioPlayer error on failing streamUrl does not loop and falls back once to alternative video', async () => {
    let searchCalls = 0;
    const sb = loadInlinePlaybackSandbox({
      fetchImpl: async (url) => {
        if (url.includes('/api/search')) {
          searchCalls++;
          return { ok: true, json: async () => ({ results: [{ videoId: 'ALT_RECOVERED_ID' }] }) };
        }
        return { ok: true, json: async () => ({}) };
      }
    });

    const audioEl = sb.getAudioPlayer();
    let srcVal = audioEl.src;
    const srcAssignments = [];
    Object.defineProperty(audioEl, 'src', {
      get() { return srcVal; },
      set(v) { srcVal = v; srcAssignments.push(v); },
      configurable: true
    });

    sb.evalFn(`
      tracks.push({
        id: 'broken-audio-1',
        videoId: null,
        ytId: null,
        title: 'Broken Audio Track',
        artist: 'Test Artist',
        album: 'Single',
        duration: '3:00',
        durationSec: 180,
        streamUrl: 'https://cdn.example.com/broken.mp3',
        cover: 'assets/icon.jpg',
        lyrics: []
      });
    `);
    const idx = sb.evalFn('tracks.length - 1');
    sb.sandbox.playTrack(idx);
    await new Promise(r => setTimeout(r, 10));

    assert.strictEqual(srcAssignments.length, 1, 'audioPlayer.src must be assigned exactly once initially');
    assert.strictEqual(sb.evalFn(`tracks[${idx}]._audioFallbackTried`), true);

    // Emit error on audioPlayer multiple times — must NOT re-assign audioPlayer.src
    audioEl.emit('error');
    audioEl.emit('error');
    await new Promise(r => setTimeout(r, 20));

    assert.strictEqual(srcAssignments.length, 1, 'failing streamUrl must NEVER be re-assigned in a loop');
    assert.strictEqual(searchCalls, 1, 'fallbackToAlternativeVideo must query /api/search once');
    assert.strictEqual(sb.evalFn('currentPlaybackEngine'), 'youtube');
    assert.ok(sb.ytCalls.loadVideoById.includes('ALT_RECOVERED_ID'), 'recovered alternative video must load');

    // Also test YT onError -> audio fallback -> audio error path
    sb.evalFn(`
      tracks.push({
        id: 'yt-then-broken-audio',
        videoId: 'BAD_YT_1',
        ytId: 'BAD_YT_1',
        title: 'YT Then Broken Audio',
        artist: 'Test Artist',
        album: 'Single',
        duration: '3:00',
        durationSec: 180,
        streamUrl: 'https://cdn.example.com/broken2.mp3',
        cover: 'assets/icon.jpg',
        lyrics: []
      });
    `);
    const idx2 = sb.evalFn('tracks.length - 1');
    const prevAssignments = srcAssignments.length;
    const prevSearchCalls = searchCalls;
    sb.sandbox.playTrack(idx2);
    sb.getYtEvents().onError({ data: 150 });
    await new Promise(r => setTimeout(r, 10));
    assert.strictEqual(srcAssignments.length, prevAssignments + 1, 'YT fallback should try valid streamUrl once');
    audioEl.emit('error');
    await new Promise(r => setTimeout(r, 20));
    assert.strictEqual(srcAssignments.length, prevAssignments + 1, 'subsequent audio error must not re-assign broken2.mp3');
    assert.strictEqual(searchCalls, prevSearchCalls + 1, 'must fall back to alternative video search once');

    cleanupTimers(sb);
  });

  await runAsyncTest('Bug 2: audioPlayer ended ignores pre-play and duplicate events and supports repeat loop', async () => {
    const sb = loadInlinePlaybackSandbox();
    const audioEl = sb.getAudioPlayer();

    sb.evalFn(`
      tracks.push(
        { id: 'aud-a', videoId: null, ytId: null, title: 'Audio A', artist: 'A', album: 'Single', duration: '3:00', durationSec: 180, streamUrl: 'https://cdn.example.com/a.mp3', cover: 'assets/icon.jpg', lyrics: [] },
        { id: 'aud-b', videoId: null, ytId: null, title: 'Audio B', artist: 'B', album: 'Single', duration: '3:00', durationSec: 180, streamUrl: 'https://cdn.example.com/b.mp3', cover: 'assets/icon.jpg', lyrics: [] }
      );
    `);
    const idxA = sb.evalFn('tracks.length - 2');
    const idxB = sb.evalFn('tracks.length - 1');

    sb.sandbox.playTrack(idxA);
    audioEl.emit('play');
    sb.sandbox.playTrack(idxB);
    await new Promise(r => setTimeout(r, 10));

    // Pre-play ended on audioB must be ignored
    audioEl.emit('ended');
    assert.strictEqual(sb.evalFn('currentTrackIndex'), idxB, 'pre-play audio ended must NOT skip Audio B');

    // Genuine play then ended advances once; immediate duplicate ended is ignored
    audioEl.emit('play');
    assert.strictEqual(sb.evalFn(`tracks[${idxB}]._hasStartedPlayback`), true);
    audioEl.emit('ended');
    const afterAdvanceIdx = sb.evalFn('currentTrackIndex');
    assert.notStrictEqual(afterAdvanceIdx, idxB, 'genuine audio ended must advance');
    audioEl.emit('ended');
    assert.strictEqual(sb.evalFn('currentTrackIndex'), afterAdvanceIdx, 'duplicate/pre-play ended must not cascade skip');

    // Repeat mode resets _endedHandledSeq so subsequent ended events loop
    sb.sandbox.playTrack(idxA);
    sb.evalFn('isRepeat = true;');
    audioEl.emit('play');
    audioEl.emit('ended');
    assert.strictEqual(sb.evalFn('currentTrackIndex'), idxA, 'repeat mode must stay on Audio A');
    assert.strictEqual(sb.evalFn(`tracks[${idxA}]._endedHandledSeq`), 0, 'repeat mode must reset _endedHandledSeq');
    audioEl.emit('ended');
    assert.strictEqual(sb.evalFn('currentTrackIndex'), idxA, 'repeat mode second ended must still stay on Audio A');

    cleanupTimers(sb);
  });

  await runAsyncTest('Bug 3: parseDurationSec normalizes MM:SS / H:MM:SS / numeric strings across loadTrendingTracks and search', async () => {
    const sb = loadInlinePlaybackSandbox({
      fetchImpl: async (url) => {
        if (url.includes('/api/trending')) {
          return {
            ok: true,
            json: async () => ({
              results: [
                { id: 'dur-1', title: 'Long Song', artist: 'A', ytId: 'VID_LONG_1', duration: '6:52', durationSec: 412, cover: 'assets/icon.jpg' },
                { id: 'dur-2', title: 'String Only Dur', artist: 'B', ytId: 'VID_STR_2', duration: '4:05', cover: 'assets/icon.jpg' },
                { id: 'dur-3', title: 'Missing Dur', artist: 'C', ytId: 'VID_MISS_3', cover: 'assets/icon.jpg' }
              ]
            })
          };
        }
        return { ok: true, json: async () => ({}) };
      }
    });

    assert.strictEqual(sb.sandbox.parseDurationSec(412), 412);
    assert.strictEqual(sb.sandbox.parseDurationSec('412'), 412);
    assert.strictEqual(sb.sandbox.parseDurationSec('6:52'), 412);
    assert.strictEqual(sb.sandbox.parseDurationSec('1:02:03'), 3723);
    assert.strictEqual(sb.sandbox.parseDurationSec('NaN:NaN', 180), 180);
    assert.strictEqual(sb.sandbox.parseDurationSec(null, 180), 180);

    await sb.sandbox.loadTrendingTracks();
    const d1 = sb.evalFn('tracks.find(t => t.id === "dur-1")');
    const d2 = sb.evalFn('tracks.find(t => t.id === "dur-2")');
    const d3 = sb.evalFn('tracks.find(t => t.id === "dur-3")');

    assert.strictEqual(d1.durationSec, 412);
    assert.strictEqual(d1.duration, '6:52');
    assert.strictEqual(d2.durationSec, 245);
    assert.strictEqual(d2.duration, '4:05');
    assert.strictEqual(d3.durationSec, 180);
    assert.strictEqual(d3.duration, '3:00');
    assert.ok(!d1.duration.includes('NaN') && !d2.duration.includes('NaN'));

    cleanupTimers(sb);
  });

  await runAsyncTest('Bug 4: unresolved playTrack accepts valid iTunes-only streamUrl from /api/search', async () => {
    let searchCalls = 0;
    const sb = loadInlinePlaybackSandbox({
      fetchImpl: async (url) => {
        if (url.includes('/api/search')) {
          searchCalls++;
          return {
            ok: true,
            json: async () => ({
              results: [
                {
                  id: 'itunes-only-99',
                  videoId: null,
                  ytId: null,
                  title: 'Only On iTunes',
                  artist: 'iTunes Artist',
                  streamUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/only-itunes.m4a'
                }
              ]
            })
          };
        }
        return { ok: true, json: async () => ({}) };
      }
    });

    sb.evalFn(`
      tracks.push({
        id: 'unresolved-itunes',
        videoId: null,
        ytId: null,
        title: 'Only On iTunes',
        artist: 'iTunes Artist',
        album: 'Single',
        duration: '3:00',
        durationSec: 180,
        streamUrl: null,
        cover: 'assets/icon.jpg',
        lyrics: []
      });
    `);
    const idx = sb.evalFn('tracks.length - 1');
    sb.sandbox.playTrack(idx);
    await new Promise(r => setTimeout(r, 25));

    assert.strictEqual(searchCalls, 1, 'should resolve via single /api/search call without fallback cascade');
    assert.strictEqual(sb.evalFn('currentPlaybackEngine'), 'audio');
    assert.strictEqual(sb.getAudioPlayer().src, 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/only-itunes.m4a');
    assert.strictEqual(sb.evalFn('isPlaying'), true);

    cleanupTimers(sb);
  });

  console.log('\n--- 2. White Accent Theme & Contrast Audit ---');

  runTest('index.html uses pure white dark-mode accent, dark #08080a background, light-mode guard, and zero red accents', () => {
    assert.ok(html.includes('--accent: #ffffff;'), 'Dark mode --accent must be #ffffff');
    assert.ok(html.includes('--accent-hover: #e5e5ea;'), '--accent-hover must be #e5e5ea');
    assert.ok(html.includes('--accent-fg: #08080a;'), 'Dark mode --accent-fg must be #08080a');
    assert.ok(html.includes('--accent-soft: rgba(255, 255, 255, 0.12);'), '--accent-soft must be rgba(255, 255, 255, 0.12)');
    assert.ok(html.includes('--bg-canvas: #08080a;'), 'Dark background --bg-canvas must stay #08080a');

    // Light mode contrast & readability guards
    const lightBlock = html.match(/\[data-theme="light"\]\s*\{[\s\S]*?\}/);
    assert.notStrictEqual(lightBlock, null, '[data-theme="light"] block must exist');
    assert.ok(lightBlock[0].includes('--accent: #141416;'), '[data-theme="light"] must override --accent to #141416');
    assert.ok(lightBlock[0].includes('--accent-fg: #ffffff;'), '[data-theme="light"] must override --accent-fg to #ffffff');

    // Zero red accents in index.html
    const redMatches = html.match(/fa2d48|ff455e|250,\s*45,\s*72|ff334b|ff5e72|ff8598|ff6b85|ff536a|accent-primary/gi);
    assert.strictEqual(redMatches, null, `Found forbidden red/stale tokens in index.html: ${redMatches}`);

    // Contrast fixes on adaptive & solid white buttons/badges
    assert.ok(/\.card-play-fab:hover\s*\{[^}]*color:\s*var\(--accent-fg\)/.test(html), '.card-play-fab:hover must use adaptive var(--accent-fg)');
    assert.ok(/\.vinyl-label\s*\{[^}]*background:\s*#ffffff;[^}]*color:\s*#08080a/.test(html), '.vinyl-label must use dark text on white');
    assert.ok(/class="btn-search-icon"[^>]*color:\s*var\(--accent-fg\)/.test(html), '.btn-search-icon must use adaptive var(--accent-fg)');
    assert.ok(/class="btn-start-listening"[^>]*background:\s*#ffffff;\s*color:\s*#08080a/.test(html), '.btn-start-listening must use dark text on white');

    // Light mode lyrics, slide-toggle & no-lyrics-placeholder readability
    assert.ok(/\[data-theme="light"\]\s*\.sync-lyric\.active\s*\{[^}]*#141416/.test(html), '[data-theme="light"] .sync-lyric.active must use dark #141416 sweep');
    assert.ok(/\[data-theme="light"\]\s*\.sync-lyric\.active\s*\.lyric-timestamp\s*\{[^}]*color:\s*#141416/.test(html), '[data-theme="light"] .sync-lyric.active .lyric-timestamp must be dark #141416');
    assert.ok(/\[data-theme="light"\]\s*\.np-right-col\s*\.sync-lyric\.active\s*\{[^}]*#141416/.test(html), '[data-theme="light"] .np-right-col .sync-lyric.active must use dark #141416 sweep');
    assert.ok(/\[data-theme="light"\]\s*\.slide-toggle-option\.active\s*\{[^}]*color:\s*#141416/.test(html), '[data-theme="light"] .slide-toggle-option.active must use dark #141416');
    assert.ok(/\[data-theme="light"\]\s*\.no-lyrics-placeholder/.test(html), '[data-theme="light"] .no-lyrics-placeholder must have light-mode contrast override');
  });

  console.log('\n--- 3. Logo Assets, Monochrome SVG, Manifest, SW & Android Parity ---');

  runTest('assets/icon.svg is monochrome white-on-obsidian (>1KB, zero red)', () => {
    const svg = fs.readFileSync(path.join(ROOT, 'assets/icon.svg'), 'utf8');
    assert.ok(svg.length > 1000, `assets/icon.svg must be >1KB, got ${svg.length}`);
    const redSvg = svg.match(/fa2d48|ff455e|250,\s*45,\s*72|ff334b|ff5e72|ff8598|ff6b85|ff536a/gi);
    assert.strictEqual(redSvg, null, 'assets/icon.svg must contain zero red colors');
    assert.ok(svg.includes('#ffffff'), 'assets/icon.svg must use crisp white');
  });

  runTest('PNG & JPEG logo/icon files exist with valid headers and sizes', () => {
    const checkPng = (relPath) => {
      const buf = fs.readFileSync(path.join(ROOT, relPath));
      assert.strictEqual(buf.slice(0, 8).toString('hex'), '89504e470d0a1a0a', `${relPath} must have valid PNG signature`);
      const w = buf.readUInt32BE(16);
      const h = buf.readUInt32BE(20);
      return { size: buf.length, w, h };
    };
    const logo = checkPng('assets/logo.png');
    assert.strictEqual(logo.w, 512);
    assert.strictEqual(logo.h, 512);

    const icon512 = checkPng('assets/icon.png');
    assert.strictEqual(icon512.w, 512);
    assert.strictEqual(icon512.h, 512);
    assert.ok(icon512.size > 10000);

    const icon192 = checkPng('assets/icon-192.png');
    assert.strictEqual(icon192.w, 192);
    assert.strictEqual(icon192.h, 192);
    assert.ok(icon192.size > 5000);

    const jpgBuf = fs.readFileSync(path.join(ROOT, 'assets/icon.jpg'));
    assert.strictEqual(jpgBuf[0], 0xff);
    assert.strictEqual(jpgBuf[1], 0xd8);
    assert.ok(jpgBuf.length > 10000);
  });

  runTest('manifest.json, sw.js, and Android www mirror are updated and in exact parity', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
    assert.strictEqual(manifest.theme_color, '#08080a');
    assert.strictEqual(manifest.background_color, '#08080a');
    assert.ok(manifest.icons.some(i => i.src === 'assets/icon-192.png' && i.sizes === '192x192'));
    assert.ok(manifest.icons.some(i => i.src === 'assets/icon.png' && i.sizes === '512x512'));

    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert.ok(sw.includes("v3.6.6"), 'sw.js CACHE_NAME must be bumped to v3.6.6');
    assert.strictEqual(sw.includes('3.6.5'), false, 'sw.js must not contain stale 3.6.5 version strings');
    assert.ok(sw.includes("version: '3.6.6'"), 'sw.js postMessage version must be 3.6.6');
    assert.ok(sw.includes("'./assets/logo.png'"), 'sw.js must cache ./assets/logo.png');
    assert.ok(sw.includes("'./assets/icon-192.png'"), 'sw.js must cache ./assets/icon-192.png');

    assert.ok(html.includes("assets/logo.png?v=3.6.6"), '.brand-mark must reference assets/logo.png?v=3.6.6');
    assert.ok(html.includes("assets/icon.png?v=3.6.6"), 'favicon must reference assets/icon.png?v=3.6.6');

    const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
    const wwwDir = path.join(ROOT, 'VMusic-Android/app/src/main/assets/www');
    for (const rel of ['index.html', 'manifest.json', 'sw.js', 'assets/logo.png', 'assets/icon.png', 'assets/icon-192.png', 'assets/icon.jpg', 'assets/icon.svg']) {
      assert.strictEqual(sha(path.join(ROOT, rel)), sha(path.join(wwwDir, rel)), `Android mirror mismatch for ${rel}`);
    }
  });

  console.log('\n========================================');
  console.log('Test Execution Summary:');
  console.log(`Passed: ${testsPassed}`);
  console.log(`Failed: ${testsFailed}`);
  console.log('========================================\n');

  process.exit(testsFailed > 0 ? 1 : 0);
})();
