// 제작 화면과 읽기 화면이 함께 쓰는 형식입니다. 초안, 비밀번호, 잠금이 풀린 편지는
// 완성 파일에 그대로 들어가지 않습니다. 브라우저의 표준 Web Crypto만 사용합니다.
globalThis.TreeGift = (() => {
  "use strict";

  // 직접 넣은 그림은 짧은 이름으로 참조합니다. 이 장식들은 링크를 만들 때 재업로드할 필요가 없어요.
  const gallery = {
    shadow: ["그림자 노움", "245px-Shadowy_Gnome_Idle_Sprite.webp"],
    axe: ["도끼 노움", "LQjQQAmk3k-IAqQs2ACtATPooKhh5-ReQ8Rb7ePvNL6wskMSxlqDrTOG_nJxfce0yHruUmZLZY9GLNvkouBslQ.webp"],
    wrench: ["렌치 노움", "OXNyxCDYugaKcBJ6PkWd3TmCJexdF8lW5d8WZOFBvkMu0r3kvRDZ1W__oUURdRGTT0dDauT0KwhvnzUblAUuQQ.webp"],
    black: ["검은 노움", "Blackgnome.webp"],
    red: ["빨간 노움", "Redgnome.webp"],
    green: ["초록 노움", "Greengnome.webp"],
    heart: ["하트 편지"], bell: ["종"], stocking: ["양말"], man: ["진저브레드"],
    snowman: ["눈사람"], bauble: ["빨간 공"], cane: ["지팡이 사탕"], bear: ["곰돌이"]
  };
  const icons = Object.keys(gallery);
  const maxLetters = 64;
  const maxBytes = 15 * 1024 * 1024;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const serialize = value => encoder.encode(JSON.stringify(value));
  const parse = buffer => JSON.parse(decoder.decode(buffer));
  const random = length => crypto.getRandomValues(new Uint8Array(length));
  const baseURL = "https://ghost0226.info/tree/";

  // URL의 # 뒤에 붙일 수 있도록 +, /, = 기호를 사용하지 않습니다.
  function encode(bytes) {
    const parts = [];
    for (let i = 0; i < bytes.length; i += 16384) {
      parts.push(String.fromCharCode(...bytes.subarray(i, i + 16384)));
    }
    return btoa(parts.join("")).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  }

  function decode(value) {
    if (typeof value !== "string" || !/^[\w-]+$/.test(value)) throw new Error("잘못된 데이터");
    const binary = atob(value.replaceAll("-", "+").replaceAll("_", "/"));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function validText(value, limit, optional = false) {
    return typeof value === "string" && value.length <= limit && (optional || value.trim() !== "");
  }

  // 외부에서 받은 이미지 주소로 임의의 서버에 요청을 보내지 않도록 제한합니다.
  function photo(value) {
    return typeof value === "string" && /^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(value);
  }

  function checkTree(tree, draft = false) {
    if (!tree || !validText(tree.title, 32) || !(["", "square-fir", "village"].includes(tree.bg) || photo(tree.bg)) ||
        typeof tree.snow !== "boolean" || !Array.isArray(tree.letters) ||
        (!draft && !tree.letters.length) || tree.letters.length > maxLetters) return false;
    return tree.letters.every(item => item && (icons.includes(item.image) || photo(item.image)) &&
      Number.isFinite(item.x) && item.x >= 0 && item.x <= 100 &&
      Number.isFinite(item.y) && item.y >= 0 && item.y <= 100 &&
      Number.isFinite(item.size) && item.size >= 11 && item.size <= 25 &&
      (!draft || (validText(item.from, 24, true) && validText(item.body, 4000))));
  }

  function requireCrypto() {
    if (!globalThis.crypto?.subtle) {
      throw new Error("보안 연결이 필요해요. HTTPS 주소에서 열어 주세요.");
    }
  }

  async function passwordKey(password, salt) {
    const key = await crypto.subtle.importKey(
      "raw", encoder.encode(password.normalize("NFC")), "PBKDF2", false, ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" }, key,
      { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
    );
  }

  // 그림과 좌표만 화면에 먼저 그립니다. 보낸 사람과 본문은 한 번에 잠그며,
  // 배경이나 장식 순서가 변조된 경우에도 인증이 실패하도록 함께 묶습니다.
  async function seal(draft, password) {
    requireCrypto();
    if (!checkTree(draft, true) || !draft.letters.length) throw new Error("먼저 편지를 달아 주세요.");
    if (password.trim().length < 8) throw new Error("비밀번호를 8자 이상으로 정해 주세요.");
    const { title, bg, snow, letters } = draft;
    const tree = { title, bg, snow, letters: letters.map(({ image, x, y, size }) => ({ image, x, y, size })) };
    const messages = letters.map(({ from, body }) => ({ from, body }));
    const salt = random(16), iv = random(12);
    const key = await passwordKey(password, salt);
    const cipher = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: serialize(tree) }, key, serialize(messages)
    );
    return { version: 1, tree, salt: encode(salt), iv: encode(iv), cipher: encode(new Uint8Array(cipher)) };
  }

  async function unlock(packet, password) {
    requireCrypto();
    const key = await passwordKey(password, decode(packet.salt));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: decode(packet.iv), additionalData: serialize(packet.tree) },
      key, decode(packet.cipher)
    );
    const messages = parse(plain);
    if (!Array.isArray(messages) || messages.length !== packet.tree.letters.length ||
        !messages.every(item => item && validText(item.body, 4000) && validText(item.from, 24, true))) {
      throw new Error("편지 형식이 올바르지 않아요.");
    }
    return messages;
  }

  // 짧은 선물은 링크 안에 담습니다. 사진이 있거나 편지가 길면 GitHub Pages에
  // 올릴 파일을 따로 만듭니다. 이때 파일 전체를 새 난수 키로 한 번 더 보호합니다.
  async function share(packet) {
    requireCrypto();
    const bytes = serialize(packet);
    if (bytes.length <= 1350) return { url: baseURL + "#card=" + encode(bytes) };
    if (bytes.length > maxBytes) throw new Error("사진 용량이 커요. 작은 사진으로 바꿔 주세요.");
    const id = Array.from(random(16), n => n.toString(16).padStart(2, "0")).join("");
    const raw = random(32), iv = random(12);
    const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
    const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes);
    const file = JSON.stringify({ iv: encode(iv), data: encode(new Uint8Array(cipher)) });
    return { url: baseURL + "#gift=" + id + "." + encode(raw), file, name: id + ".json" };
  }

  async function receive(hash) {
    requireCrypto();
    let packet;
    const link = /^#gift=([a-f0-9]{32})\.([\w-]{43})$/.exec(hash);
    if (link) {
      // 파일명만 서버로 전송합니다. 비밀번호와 파일 열쇠는 보내지 않습니다.
      const response = await fetch("./" + link[1] + ".json", { cache: "no-store", referrerPolicy: "no-referrer" });
      if (!response.ok) throw new Error("아직 선물 파일을 찾지 못했어요.");
      const file = await response.text();
      if (file.length > 21 * 1024 * 1024) throw new Error("파일 크기를 확인해 주세요.");
      const { iv, data } = JSON.parse(file);
      const key = await crypto.subtle.importKey("raw", decode(link[2]), "AES-GCM", false, ["decrypt"]);
      packet = parse(await crypto.subtle.decrypt({ name: "AES-GCM", iv: decode(iv) }, key, decode(data)));
    } else if (/^#card=[\w-]{1,1800}$/.test(hash)) {
      packet = parse(decode(hash.slice(6)));
    } else {
      throw new Error("트리 링크를 확인해 주세요.");
    }
    if (packet?.version !== 1 || !checkTree(packet.tree) || decode(packet.salt).length !== 16 ||
        decode(packet.iv).length !== 12 || decode(packet.cipher).length < 16) {
      throw new Error("손상된 트리예요.");
    }
    return packet;
  }

  return { icons, gallery, maxLetters, checkTree, seal, unlock, share, receive };
})();
