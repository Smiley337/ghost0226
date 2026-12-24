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
