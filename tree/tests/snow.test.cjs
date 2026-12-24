// 캔버스에 전달된 좌표와 호출 횟수로 눈의 높이, 밀도, 정지 상태를 확인합니다.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

function simulate(reduceMotion = false) {
  let callback, depth = 0, count = 0, now = 0;
  const events = {};
  const listen = (name, fn) => { events[name] = fn; };
  const container = { clientWidth: 1280, clientHeight: 720, append() {} };
  const document = {
    hidden: false,
    addEventListener: listen,
    createElement() {
      const canvas = { style: {} };
      const context = {
        canvas, setTransform() {}, beginPath() {}, moveTo() {}, lineTo() {}, fill() {},
        stroke() {}, fillRect() {}, clearRect() { if (canvas.height === 720) count = 0; },
        arc() { count++; },
        createLinearGradient(x1, y1, x2, y2) {
          depth = Math.max(depth, y2 - y1);
          return { addColorStop() {} };
        }
      };
      canvas.getContext = () => context;
      return canvas;
    }
  };
  const env = {
    window: { CanvasRenderingContext2D: {}, addEventListener: listen,
      matchMedia: () => ({ matches: reduceMotion, addEventListener: listen }) },
    document,
    requestAnimationFrame(fn) { callback = fn; return 1; },
    cancelAnimationFrame() { callback = null; }
  };
  vm.runInNewContext(readFileSync(join(__dirname, '../snow.js'), 'utf8'), env);
  const setSnow = env.TreeSnow.start(container);
  function advance(seconds) {
    for (let i = 0; i < seconds * 10; i++) {
      now += 100;
      callback?.(now);
    }
    return depth;
  }
  return { setSnow, advance, container, document, events, count: () => count, running: () => !!callback };
}

test('눈은 쌓였다가 탭을 숨기거나 눈을 끄면 정지하고, 다시 켜도 쌓인 높이가 유지된다', () => {
  const scene = simulate();
  scene.setSnow(true);
  assert.ok(scene.count() > 300);
  const start = scene.advance(8);
  assert.ok(start > 5 && start < 12);
  scene.setSnow(false);
  assert.equal(scene.container.hidden, true);
  assert.equal(scene.advance(30), start);
  scene.setSnow(true);
  assert.equal(scene.container.hidden, false);
  const resumed = scene.advance(1);
  assert.ok(resumed >= start && resumed < start + 2);
  scene.document.hidden = true;
  scene.events.visibilitychange();
  assert.equal(scene.running(), false);
  scene.document.hidden = false;
  scene.events.visibilitychange();
  const cap = scene.advance(155);
  assert.ok(cap > 78 && cap <= 80);
  assert.equal(scene.advance(5), cap);
});

test('동작 줄이기 환경에서는 눈 쌓인 풍경을 한 번 그리고 반복하지 않는다', () => {
  const scene = simulate(true);
  scene.setSnow(true);
  assert.equal(scene.running(), false);
  assert.ok(scene.advance(0) > 0);
  assert.ok(scene.count() > 300);
});

test('홍리 PNG의 크기만 먼저 도착해도 로드가 끝난 뒤 두 머리 위에 모두 눈이 쌓인다', () => {
  const hooks = {};
  const image = {
    dataset: { surface: 'hongri' }, complete: false, naturalWidth: 2200, naturalHeight: 1500,
    addEventListener(name, fn) { hooks[name] = fn; },
    getBoundingClientRect: () => ({ width: 480, height: 327, left: 0, top: 100, right: 480, bottom: 427 })
  };
  const ctx = { save() {}, restore() {}, translate() {}, beginPath() {}, lineTo() {}, closePath() {}, fill() {} };
  let attempts = 0;
  const env = {
    window: { addEventListener() {} },
    document: {
      querySelectorAll: () => [image],
      // 이미지 읽기가 차단된 환경에서도 미리 계산한 자료만으로 그릴 수 있어야 합니다.
      createElement() { attempts++; throw new Error('픽셀 접근 제한'); }
    }
  };
  for (const name of ['contours', 'surfaces']) {
    vm.runInNewContext(readFileSync(join(__dirname, '../' + name + '.js'), 'utf8'), env);
  }
  const snow = env.TreeSurfaces.attach(() => {});
  snow.update(true);
  const draw = seconds => snow.draw(ctx, seconds, 480, false);
  assert.equal(draw(4)[164], Infinity);
  image.complete = true;
  hooks.load();
  const early = Array.from(draw(0));
  const later = draw(42);
  for (const x of [165, 330]) {
    assert.ok(Number.isFinite(early[x]) && later[x] < early[x] - 5);
  }
  assert.equal(later[10], Infinity);
  assert.equal(later[475], Infinity);
  assert.equal(attempts, 0);
});

test('배경 그림 여섯 장의 이름과 적설 윤곽이 모두 일치한다', () => {
  const env = {};
  vm.runInNewContext(readFileSync(join(__dirname, '../contours.js'), 'utf8'), env);
  const html = readFileSync(join(__dirname, '../index.html'), 'utf8');
  const ids = Array.from(html.matchAll(/data-surface="(\w+)"/g), match => match[1]);
  assert.deepEqual(ids, ['green', 'red', 'black', 'moss', 'rose', 'hongri']);
  assert.deepEqual(Object.keys(env.TreeContours), ids);
  for (const { height, edge } of Object.values(env.TreeContours)) {
    assert.ok(edge.every(y => y >= -1 && y < height));
    assert.ok(edge.filter(y => y >= 0).length > edge.length / 2);
  }
});

test('그림의 투명한 여백과 가는 실선은 건너뛰고, 쓸어낸 부분에만 눈이 다시 쌓인다', () => {
  const width = 160, height = 60;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const alpha = (x, y, a) => { pixels[4 * (y * width + x) + 3] = a; };
  for (let x = 0; x < width; x++) {
    alpha(x, 3, 255);
    if (x < 20 || x >= 140) continue;
    for (let y = 8; y < height; y++) alpha(x, y, y < 20 ? 35 : 255);
  }
  const events = {};
  const window = { addEventListener: (name, fn) => { events[name] = fn; } };
  const image = {
    naturalWidth: width, naturalHeight: height, addEventListener() {},
    getBoundingClientRect: () => ({ width, height, left: 0, right: width, top: 100, bottom: 160 })
  };
  const ctx = {
    save() {}, restore() {}, beginPath() {}, closePath() {}, fill() {}, translate() {},
    lineTo() {}, arc() {}, drawImage() {}, getImageData: () => ({ data: pixels })
  };
  const document = {
    querySelectorAll: () => [image], querySelector: () => null,
    createElement: () => ({ getContext: () => ctx })
  };
  const env = { window, document };
  vm.runInNewContext(readFileSync(join(__dirname, '../surfaces.js'), 'utf8'), env);
  const snow = env.TreeSurfaces.attach(() => {});
  snow.update(true);
  const draw = (seconds, still = false) => snow.draw(ctx, seconds, width, still);
  const brush = () => events.pointermove({ clientX: 45, clientY: 118, pointerType: 'mouse', isPrimary: true });
  assert.equal(draw(0)[4], Infinity);
  assert.equal(draw(0)[45], 120);
  assert.ok(draw(0, true)[45] < 120);
  brush();
  assert.equal(draw(0, true)[45], 120);
  const otherSide = draw(50)[113];
  assert.ok(otherSide < 120 && draw(0)[45] < 120);
  brush();
  assert.equal(draw(0)[45], 120);
  assert.equal(draw(0)[113], otherSide);
  assert.ok(draw(30)[45] < 120);
});
