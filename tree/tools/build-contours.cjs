// 배경 캐릭터 원본을 교체한 경우에만 다시 실행합니다. 사이트 실행에는 Node나 캔버스 패키지가 필요 없어요.
// 개발 환경에서 @napi-rs/canvas를 설치한 후 node tree/tools/build-contours.cjs
const { loadImage, createCanvas } = require('@napi-rs/canvas');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
require('../surfaces.js');

async function build() {
  const root = join(__dirname, '..');
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const lines = ['// tools/build-contours.cjs가 원본의 투명도에서 추출한 높이입니다. -1은 빈 열입니다.', 'globalThis.TreeContours = {'];
  // HTML에 등록한 캐릭터와 같은 순서로 각 열의 첫 번째 불투명한 지점만 기록합니다.
  for (const [, id, filename] of html.matchAll(/data-surface="(\w+)"\s+src="([^"]+)"/g)) {
    const image = await loadImage(join(root, filename));
    const width = Math.min(480, image.width);
    const height = Math.round(width * image.height / image.width);
    const context = createCanvas(width, height).getContext('2d');
    context.drawImage(image, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height).data;
    const edge = Array.from(TreeSurfaces.silhouette(pixels, width, height));
    const count = edge.filter(y => y >= 0).length;
    if (!count) throw new Error(filename + '의 윤곽선을 읽지 못했습니다.');
    console.log(id, count, '/', width);
    lines.push('  ' + id + ': ' + JSON.stringify({ height, edge }) + ',');
  }
  if (lines.length === 2) throw new Error('등록된 캐릭터를 찾지 못했습니다.');
  lines.push('};', '');
  writeFileSync(join(root, 'contours.js'), lines.join('\n'));
}

build().catch(error => { console.error(error); process.exitCode = 1; });
