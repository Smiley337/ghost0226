// 제작 화면과 읽기 화면이 함께 쓰는 형식입니다. 초안, 비밀번호, 잠금이 풀린 편지는
// 완성 파일에 그대로 들어가지 않습니다. 브라우저의 표준 Web Crypto만 사용합니다.
globalThis.TreeGift = (() => {
  "use strict";

  // 이 순서대로 장식 선택창과 빈 트리에 보여 줍니다. 기존 선물은 순서와 무관하게
  // 짧은 영문 키로 그림을 찾으므로 이미지나 파일명 전체를 링크에 넣지 않아도 됩니다.
  const gallery = {
    shadow: ["그림자 노움", "245px-Shadowy_Gnome_Idle_Sprite.webp"],
    flask: ["장미 유리병", "7l8ljMETY7J1AWJeltVR0kkH6toQSIuIs5cxOt8sQcF9sEKtytIbCTyc0zdn5Q5qwMfshr54BNj3MToT0kojT1MlF9_Zq4b09KZI60CXEsROW2YbdiuIJ7iVcPdnjwbG2fWLL5tmhAANp1QPz5b7wQ.webp"],
    prism: ["무지개 단검", "XgREWhi2IJvwLbxt7ohUuLSELp_D0I8IgSvfroyKReTScA0DOcLgIEEelPLX2qfuAbkjDTSWjRDt0TiWWQRS1Q.webp"],
    axe: ["도끼 노움", "LQjQQAmk3k-IAqQs2ACtATPooKhh5-ReQ8Rb7ePvNL6wskMSxlqDrTOG_nJxfce0yHruUmZLZY9GLNvkouBslQ.webp"],
    compass: ["나침반", "U7bneTaaly2BLJM2jVKG_TaPGEx46G0EQixzBL7TGVK4nMjShWm6_OTv-VtGSHoHJJXAkPrR_3ALC3U2rxCG8MZX-RQbyvSa0eyhSLC-7yn8gj53HEnOiH-KdKLWFnMZcKjnXNOds3YnroDve7_JMQ.webp"],
    wrench: ["렌치 노움", "OXNyxCDYugaKcBJ6PkWd3TmCJexdF8lW5d8WZOFBvkMu0r3kvRDZ1W__oUURdRGTT0dDauT0KwhvnzUblAUuQQ.webp"],
    orbit: ["민트빛 고리", "aKOThR5jGoukReXJERya0trqPd7_1PKdW4pjVyi-qDCxA0xaGEc5K8yQF9yZXyVhixL5ORzYaJ8-Ywgc7VEslZZo92bH5rfGcv9s1oDMdFjJatSLpPfTSluwWI6UJb7DavyCPXiv_pYBslcuBnrUqA.webp"],
    smile: ["초록 웃는 얼굴", "noFilter.png"],
    horse: ["노란 목마", "UeAGBfquomHNfmlJElhop36Jnij0hY1mUuZdcULW5SIT80BctwMmhaD9WPRXslHmOmojm0Z53zEpW06cVo3iOXQvWKqd-ZEymc00MCv3c6slBCRdydghbBR3xKoeOjkNDOHlULF7ytJu7uD8GC1msw.webp"],
    wing: ["날개 달린 신발", "imogbnr4Fh34KJPF6I47Hv1XWe2bxLaCU6FMmfzHOSuK5Lr6ADplmhN5gd7WwMD9Ii4CrSnJdFRpQv3XP4D2tNfY7Bu2d2z-HXWzbKYTFfi4vW-VSK9xmFKUOIYs2y_ADpG_597mI4nIh-ync0y5HQ.webp"],
    claw: ["발톱과 인식표", "7jb09ezxhbxXZW5FxsGsd3aVSD5TrqCAICw8KZqH4YJ9_gb1lGckEgDiQ4w6Imyk7Rw_MHw1efswdNRp8lQalIoqWqX1Mc6N3yKMMiFzbuAOPaq_sS6L8-zQoa8pCcdasFxHL_LG2IOdv-FlIm_UCw.webp"],
    link: ["햇살과 사슬", "9t6JtuhfLii-F9Vc30ktOiRaUrmr_wMkd7OwPcxxlI0KqjbQiKlREDNLp_mQSTc90Xu-6IPXRNBQyn4lDuIVdDHEyHsryGnHSe1eGDbkTLcGGn0qNo7aQMIGV-OrueRUg0lcJABiaGwjQqpyOaEc2w.webp"],
    sprout: ["돌 틈의 새싹", "IOIxwVPsAhykERrQqpXaphxLp7J8DmUeduMaj4otHkcUz3Yht-SatNFAVE6u70TvfDG5rHVCEGrvIL4cmA5LSxrIof3VIrVg2a3DQBebbzIjBIcqWX6c3HWh8IqiEUvvNrbvR8WUhH2NFUpct_IAGQ.webp"],
    moon: ["보랏빛 달과 잎", "up4X1UfkqzeRxoXz2J7GlUOzhjkV864whzvN-edX6D6jsVgtuPRcb8CBGxgWtUSZLiAjofpqFRRAKtUstG8cPbGuDNQ9FL2-G19aCmXxga7gkMHvPI5uGi757Igiq6y07zQ1eajiE2fr2455WlDG6g.webp"],
    watch: ["거미줄 손목시계", "W1IDmnRGaCg78m7z-TMqWeQDFASUpjlR4KoQRWCMRGb3yqYdYCndeP0VcA5h9m4PMLNzjUZatlSE0o0p_y_bQITvkVJ4K3rH2mkMy8OcX5oQgVgYO4Kt2ZEk50TnMQiYjGlO8Yi5gnTaYa1UepxEcw.webp"],
    shield: ["금빛 방패", "K5UysmALhXvYU-CP8d8NTFieTtoRYbLp8AN2zk_bAhyvsGsUdRPwt-z-I8xKk-ETuz1QWGfGI3R-RfFlBVt9Vw.webp"],
    axes: ["붉은 하트와 도끼", "-I3R5e_qrAC3-e8GOpbTAxOTCmsjevgfKuTptY7m9ZIMbMuQFI607JZgl2A2qJXQCdmh01hMXwCNJeB2YpfVgHZaO2aM33RJwrVlVZmxeNqGZA-2NJwtCSQZqjMjmsrAnPZRl2eNNS83GcFUUHUeEA.webp"],
    skull: ["보랏빛 사슬 해골", "chained-skull.webp"],
    ink: ["붉은 나비 문양", "qEh7cRWSh3_B2qVaXrIUwZ-ord3PL4i4Fw6qf3X1RCqBiDiGi-Gq80K4IFENs4T4GFJtD--0GYdt0Ksp9AJbcnzEBQkMT2DZpFnN5puUaXGnfTak2QdaA4oMX3R6xfh4qew7MeRpbojWFurSI8VGFA.webp"],
    bloom: ["푸른 꽃과 손", "maD12w9KtYIrb7yZW2DbWCqfVmwYqy8gXOmtmnvNc-EBySBsVz9zf3Oe6i4KCuI5VSHGTBZBkdomquKM6E3YQg.webp"],
    pendant: ["나뭇잎 펜던트", "y4sLHw86dKEF-jSeDLt419wv9t8dE3EN_Nd5vpQH7ll6grtqjzsI2e15ovRQOw_J9hk_NHldztuxMW8KHI50Bg.webp"],
    moss: ["초록 두건", "05a0108b466c3639a03f3d9d3d160487a68402e70b8239867786573a14c564be.webp"],
    rose: ["분홍 두건", "874922c4334721a5d746c4cee9254b3fd19249c659494318e64cc2aae481b44a.webp"],
    heart: ["하트 편지"], bell: ["종"], stocking: ["양말"], man: ["진저브레드"],
    snowman: ["눈사람"], bauble: ["빨간 공"], cane: ["지팡이 사탕"], bear: ["곰돌이"]
  };
  const icons = Object.keys(gallery);
  const previousIcons = { black: "shadow", red: "axe", green: "wrench" };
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
    return tree.letters.every(item => item && typeof item.image === "string" &&
      (icons.includes(item.image) || Object.hasOwn(previousIcons, item.image) || photo(item.image)) &&
      Number.isFinite(item.x) && item.x >= 0 && item.x <= 100 &&
      Number.isFinite(item.y) && item.y >= 0 && item.y <= 100 &&
      Number.isFinite(item.size) && item.size >= 11 && item.size <= 25 &&
      ((!draft && item.from === undefined) || validText(item.from, 24, true)) &&
      (!draft || validText(item.body, 4000)));
  }

  // 이전 선물의 원본 좌표와 장식 이름은 인증에 쓰입니다. 화면용 복사본에서만 바꿔야
  // 예전 비밀번호가 그대로 작동하며, 넓어진 광장에서도 원래 가지에 편지가 남습니다.
  function forDisplay(tree) {
    const oldSquare = tree.bg === "" && !tree.extended;
    const letters = tree.letters.map(item => ({
      ...item,
      image: Object.hasOwn(previousIcons, item.image) ? previousIcons[item.image] : item.image,
      y: oldSquare ? item.y * 47.5 / 65 : item.y
    }));
    return { ...tree, extended: true, letters };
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

  // 이름표는 잠금 전에도 보입니다. 편지 본문과 서명은 함께 암호화하고,
  // 이름표나 그림이 바뀌면 잠금 해제 시 감지할 수 있도록 인증 대상에 포함합니다.
  async function seal(draft, password) {
    requireCrypto();
    if (!checkTree(draft, true) || !draft.letters.length) throw new Error("먼저 편지를 달아 주세요.");
    if (password.trim().length < 8) throw new Error("비밀번호를 8자 이상으로 정해 주세요.");
    const { title, bg, snow, letters } = draft;
    const tree = { title, bg, snow, extended: true,
      letters: letters.map(({ image, x, y, size, from }) => ({ image, x, y, size, from })) };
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

  return { icons, gallery, maxLetters, checkTree, forDisplay, seal, unlock, share, receive };
})();
