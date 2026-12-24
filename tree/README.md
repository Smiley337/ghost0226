# 크리스마스 편지 트리

[제작 화면](https://ghost0226.info/tree/)에서 친구를 위한 트리 한 그루를 꾸밀 수 있어요.

## 편지 달기

1. 빈 트리에서 **이전 트리**와 **다음 트리**로 장식 31종을 네 페이지에 걸쳐 둘러보세요. 휴대폰에서는 왼쪽 위 화살표를 누르면 돼요. 마음에 드는 장식을 눌러 첫 편지를 달면 예시는 사라지고 작성한 편지만 보여요.
2. **편지 달기**나 편지 수정 화면에서도 장식 31종을 모두 고를 수 있어요. **내 이미지 올리기**로 PNG, JPG, WebP 파일을 선택해도 돼요. 보내는 사람을 입력하면 미리보기와 친구 화면에서 장식 아래에 이름표가 붙어요. 비워 두면 이름표 없이 표시돼요.
3. 작성한 편지는 트리 위에서 끌거나 키보드 방향키로 옮길 수 있어요. **편지 목록**에서 수정하고 삭제할 수 있어요. 한 화면에 8통씩 최대 64통을 표시해요.
4. 제목 옆 연필로 문구를 바꿔 보세요. 광장에서는 타버린 줄기까지 장식을 내릴 수 있어요. **배경 변경**에서 초록색 트리를 겹치거나 눈 마을, 내 사진을 선택할 수도 있어요. 눈은 약 2분 30초 동안 쌓이고 눈송이 버튼으로 끄고 켤 수 있어요. 기기에서 동작 줄이기를 선택하면 눈이 쌓인 정지 화면이 보여요.
5. **미리보기**에서는 비밀번호 없이 친구 화면을 확인할 수 있어요. **편집하기**로 돌아와 **선물하기**에서 비밀번호를 두 번 입력하세요.

## 트리 둘러보기

- 9번째 편지부터 새 트리가 생겨요. **이전 트리**와 **다음 트리**로 넘기세요. 미리보기와 친구 화면에서는 키보드 좌우 방향키로도 넘길 수 있어요.
- 미리보기와 친구 화면의 **배경 전환**을 누르면 광장과 눈 마을을 오갈 수 있어요. 개인 사진으로 만든 선물은 두 풍경을 본 뒤 원래 사진으로 돌아와요. 읽던 페이지와 잠금 상태는 그대로 유지돼요.
- 기본 풍경 두 곳에서 노움 모자와 홍리의 머리, 두건 위에 눈이 쌓여요. 마우스로 쓸거나 손가락으로 문질러 보세요. 털어낸 곳은 약 45초 동안 다시 쌓여요. 동작 줄이기가 켜져 있으면 눈을 털어 낸 뒤 그대로 멈춰요.

## 친구에게 보내기

- **링크 복사**가 바로 나타나면 링크를 복사해 친구에게 전달하세요. 제작 화면의 주소만 보내면 친구에게 빈 제작 화면이 열려요.
- **파일을 올리면 완성이에요**가 나타나면 **트리 파일 저장**을 누르세요. **GitHub 업로드 화면 열기**에서 받은 JSON 파일 하나를 이름 그대로 `main` 브랜치의 `tree/` 폴더에 올리고 **Commit changes**를 눌러 주세요. 게시 후 제작 화면의 **게시 확인**을 눌러 확인하고 링크를 보내세요. 이 작업에는 저장소 쓰기 권한이 필요해요.
- 비밀번호는 링크와 별도로 전하세요. **이름표는 비밀번호 없이도 보여요.** 친구는 첫 편지를 열 때만 비밀번호를 입력해요. **다시 잠그기**나 새로고침으로 다시 잠글 수 있어요. 이름표 업데이트 전에 만든 링크는 기존처럼 잠금 해제 후에만 이름이 보여요.
- 다른 브라우저의 비공개 탭에서 링크를 열어 확인해 보세요. 내용을 수정하면 새 선물 링크를 만들어야 해요. 이전 링크는 그대로 남아요.

## 어디에 저장되나요?

작성한 초안과 최근 링크는 같은 기기, 같은 브라우저의 IndexedDB에 자동 저장돼요. 초안 본문은 암호화하지 않으므로 공용 브라우저에서는 전달 후 **편지 목록 → 초안 지우기**를 이용하세요. 사이트 데이터를 지우면 초안도 사라져요.

광장과 사전 등록된 장식 원본은 공개 저장소에 들어 있어요. 추가로 선택한 사진은 브라우저 안에서 축소하고 다시 인코딩해요. 사진 하나는 최대 20MB이고, 변환 후 전체 선물은 최대 15MiB예요. 움직이는 이미지의 경우 한 장면만 사용해요.

비밀번호 자체는 선물에 포함하지 않아요. [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey)를 사용해 PBKDF2-SHA-256 600,000회로 키를 만들고, 편지 본문과 서명을 AES-256-GCM으로 암호화해요. 새 선물마다 무작위 소금값과 초기화 벡터를 사용해요. 짧은 선물은 링크에 들어가고, 큰 선물은 전체를 무작위 키로 한 번 더 암호화해 JSON 파일로 저장해요. 파일을 여는 키는 링크의 `#` 뒤에만 있어요. 링크를 가진 사람에게는 제목과 이미지, 작성자 이름표가 보이므로 민감한 내용은 편지에 적어 주세요. 파일이나 링크를 가진 사람은 비밀번호를 반복해서 시도할 수 있으니 다른 계정에 쓰지 않은 긴 문구가 좋아요.

## 로컬 확인

저장소 루트에서 `node dice/tests/serve.cjs`를 실행하고 [로컬 제작 화면](http://127.0.0.1:4173/tree/)을 여세요. 공유 주소는 실제 홈페이지를 가리켜요. 편지와 눈 효과 테스트는 `node --test tree/tests/gift.test.cjs tree/tests/snow.test.cjs`로 실행할 수 있어요.

## 그림과 글꼴

배경 캐릭터 원본을 바꾸면 `index.html`의 해당 그림 경로와 크기를 확인하세요. 개발 환경에 `@napi-rs/canvas`를 설치하고 저장소 루트에서 `node tree/tools/build-contours.cjs`를 실행해 눈이 쌓일 윤곽을 다시 계산하세요. 생성된 `tree/contours.js`도 함께 올려 주세요. 일반 편지 작성이나 사진 첨부에는 이 과정이 필요 없어요.

광장 배경과 상자 위 노움 세 명, 오른쪽 아래의 `홍리1.png`는 배경용이에요. 장식은 제공받은 그림 23종과 SVG 8종이에요. 초록·분홍 두건 캐릭터는 배경과 장식 양쪽에 들어가요. 다른 장식을 공개 목록에 등록하려면 `gift.js`의 `gallery`에 짧은 이름과 파일명을 추가하세요. 기존 링크도 같은 짧은 이름을 참조하므로 공개한 장식 이름과 파일은 유지하세요. 글꼴은 [Gaegu Bold](https://github.com/google/fonts/tree/main/ofl/gaegu)이며 [OFL](fonts/OFL.txt)에 따라 포함했어요.

<details>
<summary>기본 제공 그림의 생성 기록</summary>

두 그림은 내장 이미지 생성 도구로 만들었어요.

**tree/fir.png**

```text
Use case: illustration-story. Asset: foreground interactive holiday tree cutout, transparent png. Create just ONE magnificently charming hand-illustrated plump Christmas fir tree, front view, isolated on transparent background, vertical 4:5. For a Korean winter storybook Christmas card. Distinctive hand painted gouache and colored pencil on soft textured paper, vintage midcentury children's picture book, whimsical gentle and graphic, rich emerald, deep forest green and blue-green layered chunky scalloped boughs in a full wide softly triangular silhouette. Several touches of creamy white powdery snow resting irregularly on the outer branch tips only. A prominent cute warm golden-yellow five-pointed folk-art star at the very top with tiny golden highlight strokes. A single graceful fine string of glowing warm yellow fairy lights swoops around the tree in three generous arcs, and a few tiny red berries, leave plenty of quiet green space to later hang ornaments. No ball ornaments, no big decorations. At the base a short stout trunk anchored in a small warm woven basket, flanked snugly by a little cluster of three beautifully wrapped red and warm cream Christmas gift boxes with ribbons, one striped, at foot of tree. The tree is the focus, full and lush, large and tightly framed showing entire silhouette top through base. The whole artwork has a natural width about 82 percent of its height. Soft painterly shadow details, visible opaque wax crayon grain, tasteful stylized illustration with confidently simplified forms. No scene, no surrounding sky, no background, no text, no border or white outlines, no photo, no 3D render.
```

**tree/village.png**

```text
Use case: illustration-story. Create an original wide landscape background illustration for a Korean Christmas card, opaque ultrawide landscape 16:9. Beautiful editorial mid-century children's picture book, vintage hand-painted gouache and colored pencil with soft crayon grain on textured paper, graphic gentle confident shapes. Dark rich ink-navy blue clear winter twilight night sky covering the top 68% with just a few tiny gold drawn twinkling diamond stars and sparse white speck snow. A small pale yellow crescent moon in the upper LEFT at x 20% y 23%. Lower portion rolling snowy hills, distant blue mountains and pine forest, small quaint Scandinavian warm glowing colorful red-roofed cottages clustering on far left and right in the lower third, snow-covered firs framing far left and right edges, soft pale moonlit blue-white snow on ground in lowest 20%. Wide empty clearing in center for foreground overlay later. Subtle and charming balanced colors, rich deep night sky, cozy warm lights in the village windows. No tree in center, no figures, no text, no UI or watermark, no purple, no frames, no photorealism.
```

</details>
