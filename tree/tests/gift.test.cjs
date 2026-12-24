// 저장소 루트에서 node --test tree/tests/gift.test.cjs 로 실행합니다.
const test = require('node:test');
const assert = require('node:assert/strict');
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
require('../gift.js');

const { checkTree, maxLetters, seal, share, receive, unlock } = globalThis.TreeGift;
const password = '테스트 전용 비밀번호 25!';

function exampleTree() {
  return {
    title: '우리의 첫 크리스마스', bg: '', snow: true,
    letters: [
      { image: 'heart', x: 32, y: 45, size: 15, from: '눈사람', body: '메리 크리스마스!\n첫눈 기억나? ☃️' },
      { image: 'bell', x: 61, y: 70, size: 20, from: '', body: '두 번째는 익명 편지야.' }
    ]
  };
}

function checkPrivacy(draft, packet) {
  const json = JSON.stringify(packet);
  assert.ok(!json.includes(password));
  for (const { body } of draft.letters) {
    assert.ok(!json.includes(JSON.stringify(body)));
  }
  // 장식과 이름표는 비밀번호 없이 볼 수 있고, 본문은 잠겨 있어야 합니다.
  assert.deepEqual(packet.tree.letters, draft.letters.map(({ image, x, y, size, from }) => ({ image, x, y, size, from })));
}

test('배경 전용 그림을 제외한 WebP와 PNG가 모두 한 번씩 장식으로 등록된다', () => {
  const root = join(__dirname, '..');
  const { gallery, icons } = TreeGift;
  const scenery = ['Story_Calw_Town_Square_BG.webp', 'village.png', 'fir.png', '홍리1.png'];
  const originals = readdirSync(root).filter(f => /\.(webp|png)$/i.test(f) && !scenery.includes(f));
  const registered = icons.map(id => gallery[id][1]).filter(Boolean);
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('src="홍리1.png"') && existsSync(join(root, '홍리1.png')));
  assert.ok(!registered.includes('홍리1.png'));
  const characters = ['Greengnome.webp', 'Blackgnome.webp', 'Redgnome.webp'];
  for (const file of characters) {
    assert.ok(html.includes('src="' + file + '"'));
    assert.ok(!registered.includes(file));
  }
  assert.deepEqual([...registered, ...characters].sort(), originals.sort());
  assert.equal(registered.length, 23);
  assert.equal(icons.length, 31);
  assert.equal(new Set(icons.map(id => gallery[id][0])).size, icons.length);
  assert.doesNotMatch(html, /Dear\s*Tree/i);
  for (const id of icons) assert.ok(existsSync(join(root, gallery[id][1] || 'ornaments/' + id + '.svg')));
});

test('모든 장식이 선물 파일에서 같은 그림으로 복원되고 짧은 편지는 링크로도 열린다', async t => {
  const { icons } = TreeGift;
  const draft = exampleTree();
  draft.lastURL = '이전링크';
  draft.letters = icons.map(image => ({ ...draft.letters[0], image, body: '반가워!' }));
  const packet = await seal(draft, password);
  assert.ok(!JSON.stringify(packet).includes(draft.lastURL));
  checkPrivacy(draft, packet);
  const result = await share(packet);
  assert.match(result.url, /#gift=/);
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(result.file));
  const restored = await receive(new URL(result.url).hash);
  assert.deepEqual(restored.tree, packet.tree);
  assert.deepEqual(await unlock(restored, password), draft.letters.map(({ from, body }) => ({ from, body })));

  // 원본 크기에 관계없이 등록된 그림은 짧은 키로만 전송합니다.
  draft.letters = draft.letters.slice(0, 8);
  const short = await share(await seal(draft, password));
  assert.match(short.url, /#card=/);
  const direct = await receive(new URL(short.url).hash);
  assert.deepEqual(direct.tree.letters, packet.tree.letters.slice(0, 8));
  assert.equal(fetch.mock.callCount(), 1);
});

test('짧은 링크는 서버 요청 없이 열리고 비밀번호를 맞혀야 편지 두 통을 순서대로 읽는다', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('서버 요청이 발생했습니다.'));
  const draft = exampleTree();
  const result = await share(await seal(draft, password));
  const { hash } = new URL(result.url);
  assert.match(hash, /^#card=[\w-]+$/);
  assert.equal(result.file, undefined);

  const packet = await receive(hash);
  checkPrivacy(draft, packet);
  await assert.rejects(unlock(packet, '다른 비밀번호 1234'));
  assert.deepEqual(await unlock(packet, password), draft.letters.map(({ from, body }) => ({ from, body })));
  assert.equal(fetch.mock.callCount(), 0);
  const tampered = structuredClone(packet);
  tampered.tree.letters[0].from = '다른 이름';
  await assert.rejects(unlock(tampered, password));
});

test('구 링크는 원본을 보존하면서 장식과 좌표를 한 번만 변환한다', () => {
  const legacy = exampleTree();
  legacy.letters[0].image = 'green';
  legacy.letters[1].image = 'black';
  const original = structuredClone(legacy);
  assert.ok(checkTree(legacy, true));
  const display = TreeGift.forDisplay(legacy);
  assert.deepEqual(display.letters.map(item => item.image), ['wrench', 'shadow']);
  assert.equal(display.letters[0].y * 65, original.letters[0].y * 47.5);
  assert.deepEqual(TreeGift.forDisplay(display), display);
  assert.deepEqual(legacy, original);
});

test('사진이 큰 선물은 별도 파일로 저장하고 서버에는 파일 이름만 보낸다', async t => {
  const draft = exampleTree();
  // 이미지 렌더링 없이 긴 데이터 주소의 전송과 복원만 검사합니다.
  draft.bg = 'data:image/jpeg;base64,' + Buffer.alloc(24000, 42).toString('base64');
  draft.letters[0].image = 'data:image/png;base64,' + Buffer.alloc(2500, 35).toString('base64');
  const { url, file, name } = await share(await seal(draft, password));
  const { hash } = new URL(url);
  assert.match(hash, /^#gift=[0-9a-f]{32}\.[\w-]{43}$/);
  const [id, key] = hash.slice(6).split('.');
  assert.equal(name, id + '.json');
  for (const value of [key, password, draft.title, draft.bg, draft.letters[0].image, draft.letters[1].body]) {
    assert.ok(!file.includes(value));
  }

  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(file));
  const packet = await receive(hash);
  assert.equal(fetch.mock.callCount(), 1);
  assert.deepEqual(fetch.mock.calls[0].arguments, [
    './' + name, { cache: 'no-store', referrerPolicy: 'no-referrer' }
  ]);
  checkPrivacy(draft, packet);
  assert.equal(packet.tree.bg, draft.bg);
  assert.deepEqual(await unlock(packet, password), draft.letters.map(({ from, body }) => ({ from, body })));
});

test('잘못된 링크와 손상된 데이터는 거부한다', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }));
  for (const hash of ['', '#card=!!!', '#card=e30', '#gift=../test.json', '#card=' + 'a'.repeat(1801)]) {
    await assert.rejects(receive(hash));
  }
  assert.equal(fetch.mock.callCount(), 0);
  await assert.rejects(receive('#gift=' + 'a'.repeat(32) + '.' + 'b'.repeat(43)), /파일/);
  assert.equal(fetch.mock.callCount(), 1);
});

test('초안은 편지가 없어도 되지만 완성하려면 유효한 편지와 비밀번호가 필요하다', async () => {
  const draft = exampleTree();
  const empty = { ...draft, letters: [] };
  assert.ok(checkTree(empty, true));
  assert.ok(!checkTree(empty));
  await assert.rejects(seal(empty, password));
  await assert.rejects(seal(draft, '1234567'));
  assert.ok(!checkTree({ ...draft, bg: 'https://example.com/pic.png' }));
  assert.ok(!checkTree({ ...draft, letters: Array(maxLetters + 1).fill(draft.letters[0]) }));
  for (const invalid of [{ x: 101 }, { y: -1 }, { size: 0 }, { image: 'unknown' }, { body: '  ' }, { from: '가'.repeat(25) }]) {
    assert.ok(!checkTree({ ...draft, letters: [{ ...draft.letters[0], ...invalid }] }, true));
  }
});
