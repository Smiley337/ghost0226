(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const dialog = $("dialog"), panel = $("panel");
  const { icons, gallery, maxLetters } = TreeGift;
  const labels = icons.map(id => gallery[id][0]);
  const freshTree = () => ({ title: "너를 위한 편지 트리", bg: "", extended: true, snow: true, letters: [] });
  const setSnow = TreeSnow.start($("flurries"));
  // 화면 폭이 바뀌어도 장식이 같은 가지에 남도록 트리 그림의 너비와 높이를 100으로 봅니다.
  const firSpots = [[49, 23], [35, 40], [64, 40], [21, 56], [49, 56], [77, 56], [35, 73], [64, 73]];
  // 광장 원화에서는 아래쪽 두 장식을 불타 버린 줄기 양옆에도 걸 수 있습니다.
  const squareSpots = [[49, 18], [33, 36], [66, 36], [16, 55], [50, 55], [84, 55], [31, 77], [69, 77]];
  const spots = () => model.bg === "" ? squareSpots : firSpots;
  const perPage = firSpots.length;
  const visitor = Boolean(location.hash);
  let model = freshTree();
  let packet, messages, preview = false, page = 0, toastTimer, downloadURL, lastGift;
  // 친구가 고른 풍경은 화면에서만 사용합니다. 원본 선물과 제작자의 초안은 그대로 둡니다.
  let readerBackground = null;
  const editing = () => !visitor && !preview;
  // 첫 편지를 달기 전까지만 장식 목록을 트리에 펼칩니다. 예시를 초안에 저장하지 않습니다.
  const showingSamples = () => editing() && !model.letters.length;
  const pageCount = () => Math.ceil((showingSamples() ? icons.length : model.letters.length) / perPage);
  const limit = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const isSquare = bg => bg === "" || bg === "square-fir";
  const backdrop = bg => isSquare(bg) ? "Story_Calw_Town_Square_BG.webp" : bg === "village" ? "village.png" : bg;
  const currentBackground = () => readerBackground ?? model.bg;
  const backgroundName = bg => isSquare(bg) ? "광장" : bg === "village" ? "눈 마을" : "선물 사진";

  function nextBackground() {
    // 개인 사진을 넣어 선물했다면 두 기본 풍경을 둘러본 뒤 원래 사진으로 돌아올 수 있어요.
    const choices = model.bg.startsWith("data:") ? [model.bg, "", "village"] :
      [isSquare(model.bg) ? model.bg : "", "village"];
    return choices[(choices.indexOf(currentBackground()) + 1) % choices.length];
  }

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    return node;
  }

  function image(src) {
    const stock = icons.includes(src);
    const img = element("img", stock ? "" : "photo");
    img.alt = "";
    img.draggable = false;
    img.src = stock ? gallery[src][1] || "ornaments/" + src + ".svg" : src;
    if (stock && gallery[src][1]) img.className = "gnome";
    return img;
  }

  function button(label, cls, action) {
    const node = element("button", cls, label);
    node.type = "button";
    node.onclick = action;
    return node;
  }

  function toast(value) {
    clearTimeout(toastTimer);
    $("toast").textContent = value;
    $("toast").hidden = false;
    toastTimer = setTimeout(() => { $("toast").hidden = true; }, 3600);
  }

  // 대화상자를 바꿀 때 비밀번호, 읽은 편지, 임시 다운로드 주소를 DOM에 남겨 두지 않습니다.
  function clearPanel() {
    if (downloadURL) URL.revokeObjectURL(downloadURL);
    downloadURL = null;
    panel.replaceChildren();
    dialog.className = "";
  }

  function openPanel(template, title) {
    clearPanel();
    if (template) panel.append($(template).content.cloneNode(true));
    else {
      const heading = element("h2", "", title);
      heading.id = "dialog-title";
      panel.append(heading);
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $("close").focus({ preventScroll: true });
    return panel.querySelector("form");
  }
  $("close").onclick = () => dialog.close();
  dialog.onclose = () => { if (!dialog.open) clearPanel(); };
  const warn = value => { panel.querySelector(".error").textContent = value; };

  function save() {
    if (!editing()) return;
    TreeDraft.save(model).catch(() => toast("초안을 저장하지 못했어요. 창을 닫기 전에 선물 링크를 만들어 주세요."));
  }

  function updateSnow() {
    $("snow").setAttribute("aria-pressed", String(model.snow));
    $("snow").title = model.snow ? "눈 멈추기" : "눈 내리기";
    setSnow(model.snow);
  }

  function position(node, item) {
    node.style.left = item.x + "%";
    node.style.top = item.y + "%";
    node.style.width = item.size + "%";
  }

  function hang(item, index, suggestion) {
    const icon = icons.indexOf(item.image);
    const name = labels[icon] || "내 이미지";
    const node = button("", suggestion ? "ornament suggestion" : "ornament");
    // 이름표는 미리보기와 친구용 트리에만 표시합니다. 예전 링크의 이름은 잠금을 풀어야 알 수 있어요.
    const from = editing() ? "" : item.from || messages?.[index]?.from;
    node.setAttribute("aria-label", suggestion ? name + "에 편지 쓰기" :
      (index + 1) + "번째 편지 " + name + (from ? " · " + from : "") + (editing() ? " 편집" : " 열기"));
    node.append(image(item.image));
    if (from) {
      const label = element("span", "author", from);
      label.title = from;
      node.append(label);
    }
    position(node, item);
    $("branches").append(node);
    if (suggestion) node.onclick = () => compose(-1, item);
    else if (editing()) dragOrEdit(node, item, index);
    else node.onclick = () => openLetter(index);
  }

  function render() {
    document.body.classList.toggle("reading", !editing());
    $("back").hidden = !preview;
    $("relock").hidden = !visitor || !messages;
    $("title").textContent = model.title;
    $("title").parentElement.classList.toggle("long-title", model.title.length > 16);
    const bg = currentBackground();
    $("switch-bg").hidden = editing();
    $("switch-bg").title = backgroundName(nextBackground()) + " 배경으로 전환";
    document.body.classList.toggle("square", isSquare(bg));
    document.body.classList.toggle("village", bg === "village");
    document.body.classList.toggle("painted", bg === "");
    $("sky").classList.toggle("custom", bg.startsWith("data:"));
    $("sky").style.backgroundImage = 'url("' + backdrop(bg) + '")';
    updateSnow();
    const count = model.letters.length;
    $("count").textContent = count;
    $("hint").textContent = editing()
      ? count ? "장식을 끌어 옮기고, 눌러서 편지를 수정해 보세요." : "트리를 넘겨 보고 마음에 드는 장식을 눌러 보세요."
      : preview ? "미리보기 · 장식을 눌러 편지를 읽어 보세요." : "장식을 누르면 편지 " + count + "통을 하나씩 읽을 수 있어요.";
    page = limit(page, 0, pageCount() - 1);
    $("page").textContent = (page + 1) + " / " + pageCount();
    $("prev").disabled = !page;
    $("next").disabled = page + 1 >= pageCount();
    $("pages").hidden = pageCount() < 2;
    $("branches").replaceChildren();
    if (showingSamples()) {
      const start = page * perPage;
      icons.slice(start, start + perPage).forEach((image, i) => {
        const [x, y] = spots()[i];
        hang({ image, x, y, size: gallery[image][1] ? 21 : 17 }, i, true);
      });
    }
    model.letters.forEach((item, i) => {
      if (Math.floor(i / perPage) === page) hang(item, i, false);
    });
  }

  // 탭과 드래그를 구분합니다. 스크롤 또는 터치 취소가 발생하면 원래 위치로 되돌립니다.
  function dragOrEdit(node, item, index) {
    let start, moved = false;
    node.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      moved = false;
      start = { id: event.pointerId, x: event.clientX, y: event.clientY, rect: $("tree").getBoundingClientRect() };
      node.setPointerCapture(start.id);
    };
    node.onpointermove = event => {
      if (!start || start.id !== event.pointerId) return;
      const dx = event.clientX - start.x, dy = event.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      node.classList.add("drag");
      start.newX = limit(Math.round(item.x + dx / start.rect.width * 100), item.size / 2, 100 - item.size / 2);
      start.newY = limit(Math.round(item.y + dy / start.rect.height * 100), 14, 85);
      position(node, { x: start.newX, y: start.newY, size: item.size });
    };
    node.onpointerup = event => {
      if (!start || start.id !== event.pointerId) return;
      if (moved) {
        item.x = start.newX;
        item.y = start.newY;
        save();
      }
      node.classList.remove("drag");
      start = null;
    };
    node.onlostpointercapture = node.onpointercancel = () => {
      start = null;
      node.classList.remove("drag");
      position(node, item);
    };
    node.onclick = event => {
      if (!moved || event.detail === 0) compose(index);
      moved = false;
    };
    node.onkeydown = event => {
      const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!delta) return;
      event.preventDefault();
      item.x = limit(item.x + delta[0], item.size / 2, 100 - item.size / 2);
      item.y = limit(item.y + delta[1], 14, 85);
      position(node, item);
      save();
    };
  }

  // 업로드한 사진은 기기 안에서만 축소하고 다시 인코딩합니다. 투명 배경은 그대로 살립니다.
  async function resize(file, longest) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
      throw new Error("20MB 이하의 PNG, JPG, WebP 이미지를 선택해 주세요.");
    }
    const url = URL.createObjectURL(file);
    try {
      const source = new Image();
      source.src = url;
      await source.decode();
      const scale = Math.min(1, longest / Math.max(source.naturalWidth, source.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
      canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
      const result = canvas.toDataURL("image/webp", .89);
      if (!result.startsWith("data:image/")) throw new Error();
      return result;
    } catch {
      throw new Error("사진을 읽을 수 없어요. 다른 이미지로 시도해 주세요.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function photoPicker(size, apply) {
    const input = panel.querySelector("input[type=file]");
    const picker = $("choose-photo"), submit = $("save");
    picker.onclick = () => input.click();
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      input.value = "";
      warn("");
      submit.disabled = picker.disabled = true;
      try {
        const data = await resize(file, size);
        if (input.isConnected) apply(data);
      } catch (error) {
        if (input.isConnected) warn(error.message);
      } finally {
        submit.disabled = picker.disabled = false;
      }
    };
  }

  function chooseBackground() {
    openPanel("settings");
    let bg = model.bg;
    const show = data => {
      bg = data;
      $("bg-preview").src = backdrop(bg);
      $("fir-option").hidden = !isSquare(bg);
      $("fir-toggle").checked = bg === "square-fir";
    };
    show(bg);
    photoPicker(1920, show);
    $("default-bg").onclick = () => show("");
    $("village-bg").onclick = () => show("village");
    $("fir-toggle").onchange = event => show(event.target.checked ? "square-fir" : "");
    $("save").onclick = () => {
      model.bg = bg;
      dialog.close();
      render();
      save();
    };
  }

  function rename() {
    openPanel(null, "트리 제목 바꾸기");
    const form = element("form"), label = element("label", "", "친구에게 보이는 제목");
    const input = element("input");
    input.maxLength = 32;
    input.required = true;
    input.value = model.title;
    label.append(input);
    form.append(label, element("button", "red", "저장하기"));
    form.onsubmit = event => {
      event.preventDefault();
      if (!input.value.trim()) return input.focus();
      model.title = input.value.trim();
      dialog.close();
      render();
      save();
    };
    panel.append(form);
    input.select();
  }

  function nextSpot(index = model.letters.length) {
    const used = model.letters.slice(Math.floor(index / perPage) * perPage, index);
    const distance = ([x, y]) => Math.min(...used.map(item => Math.hypot(item.x - x, (item.y - y) * 1.22)));
    const [x, y] = spots().find(spot => distance(spot) >= 17) ||
      spots().slice().sort((a, b) => distance(b) - distance(a))[0];
    return { x, y };
  }

  function compose(index = -1, suggested) {
    const previous = model.letters[index];
    if (!previous && model.letters.length >= maxLetters) return toast("한 트리에 편지 64통까지 달 수 있어요.");
    const form = openPanel("write");
    const fields = form.elements;
    const iconBar = $("icons"), picker = $("choose-photo");
    const defaultIcon = showingSamples() ? page * perPage : model.letters.length % icons.length;
    let selected = previous?.image || suggested?.image || icons[defaultIcon];
    function select(src) {
      selected = src;
      $("selected-name").textContent = icons.includes(src) ? gallery[src][0] : "내 이미지";
      Array.from(iconBar.children).forEach((node, i) => node.setAttribute("aria-pressed", String(src === icons[i])));
      picker.textContent = icons.includes(src) ? "내 이미지 올리기" : "내 이미지 변경";
      if (!icons.includes(src)) picker.prepend(image(src));
    }
    icons.forEach((src, i) => {
      const option = button("", "choice", () => select(src));
      option.setAttribute("aria-label", labels[i]);
      option.title = labels[i];
      option.append(image(src));
      iconBar.append(option);
    });
    select(selected);
    photoPicker(384, select);
    fields.namedItem("size").value = previous?.size || suggested?.size || 20;
    fields.namedItem("body").value = previous?.body || "";
    fields.namedItem("from").value = previous?.from || "";
    if (previous) {
      $("dialog-title").textContent = "편지 수정";
      $("save").textContent = "수정하기";
      $("delete").hidden = false;
      $("delete").onclick = () => {
        if (!confirm("이 편지와 장식을 트리에서 지울까요?")) return;
        model.letters.splice(index, 1);
        // 뒷장의 첫 편지가 앞장으로 넘어올 때 기존 장식과 겹치면 빈 가지로 옮깁니다.
        for (let i = (Math.floor(index / perPage) + 1) * perPage - 1; i < model.letters.length; i += perPage) {
          const moved = model.letters[i];
          const others = model.letters.slice(i - perPage + 1, i);
          if (others.some(item => Math.hypot(item.x - moved.x, (item.y - moved.y) * 1.22) < 17)) {
            Object.assign(moved, nextSpot(i));
          }
        }
        dialog.close();
        render();
        save();
      };
    }
    form.onsubmit = event => {
      event.preventDefault();
      if ($("save").disabled) return;
      const body = fields.namedItem("body").value.trim();
      if (!body) return warn("편지 내용을 입력해 주세요.");
      const from = fields.namedItem("from").value.trim();
      const size = Number(fields.namedItem("size").value);
      const { x, y } = previous || suggested || nextSpot();
      const dest = previous ? index : model.letters.length;
      model.letters[dest] = { image: selected, x: limit(x, size / 2, 100 - size / 2), y, size, body, from };
      page = Math.floor(dest / perPage);
      dialog.close();
      render();
      save();
    };
  }

  function list() {
    openPanel(null, "편지 목록 · " + model.letters.length + "통");
    const rows = element("div");
    rows.id = "rows";
    if (!model.letters.length) rows.append(element("p", "", "아직 편지가 없어요. 첫 편지를 달아 볼까요?"));
    model.letters.forEach((item, i) => {
      const row = button("", "row", () => {
        page = Math.floor(i / perPage);
        render();
        if (editing()) compose(i);
        else openLetter(i);
      });
      const content = visitor ? messages?.[i] : item;
      const label = content?.body.slice(0, 40) || item.from || (labels[icons.indexOf(item.image)] || "사진") + " 장식";
      row.append(image(item.image), element("span", "", (i + 1) + ". " + label));
      rows.append(row);
    });
    panel.append(rows);
    if (editing()) {
      panel.append(button("편지 달기", "red wide", () => compose()));
      panel.append(element("p", "note", "초안은 이 브라우저에만 자동 저장돼요. 공용 기기에서는 선물을 만든 뒤 초안을 지워 주세요."));
      if (model.letters.length || model.bg || model.lastURL || model.title !== freshTree().title) {
        panel.append(button("초안 지우기", "line wide", () => {
          if (!confirm("이 브라우저의 트리와 편지 초안을 모두 지울까요? 이미 보낸 선물은 유지돼요.")) return;
          model = freshTree();
          lastGift = null;
          dialog.close();
          render();
          save();
        }));
      }
    }
  }

  function read(index) {
    const letter = visitor ? messages[index] : model.letters[index];
    openPanel(null, (index + 1) + "번째 편지");
    dialog.className = "letter";
    const stamp = image(model.letters[index].image);
    stamp.className = "seal";
    panel.prepend(stamp);
    // 편지와 이름은 HTML로 해석하지 않고, 작성한 줄바꿈을 그대로 보여 줍니다.
    panel.append(element("p", "message", letter.body));
    if (letter.from) panel.append(element("p", "signature", "From. " + letter.from));
    const next = index + 1;
    if (next < model.letters.length) {
      panel.append(button("다음 편지", "line wide", () => {
        page = Math.floor(next / perPage);
        render();
        read(next);
      }));
    } else panel.append(button("트리로 돌아가기", "line wide", () => dialog.close()));
  }

  function openLetter(index) {
    if (!visitor || messages) return read(index);
    const form = openPanel("unlock");
    const input = form.elements.namedItem("password");
    input.focus();
    form.onsubmit = async event => {
      event.preventDefault();
      const submit = form.querySelector("button");
      if (submit.disabled) return;
      submit.disabled = true;
      warn("");
      try {
        const result = await TreeGift.unlock(packet, input.value);
        if (!dialog.open || !form.isConnected) return;
        messages = result;
        input.value = "";
        render();
        read(index);
      } catch {
        if (!form.isConnected) return;
        warn("비밀번호가 맞지 않거나 편지가 손상됐어요. 다시 확인해 주세요.");
        input.select();
      } finally {
        submit.disabled = false;
      }
    };
  }

  function relock() {
    messages = null;
    if (dialog.open) dialog.close();
    clearPanel();
    render();
  }

  function showGift(result) {
    openPanel("result");
    const link = $("link"), copy = $("copy");
    link.value = result.url;
    link.onclick = () => link.select();
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(result.url);
        copy.textContent = "링크를 복사했어요";
      } catch {
        link.select();
        copy.textContent = "선택한 링크를 직접 복사해 주세요";
      }
    };
    if (!result.file) {
      if (new URL(result.url).hash.startsWith("#gift=")) {
        $("dialog-title").textContent = "최근 선물 링크";
        panel.prepend(element("p", "note", "이전에 저장한 트리 파일을 GitHub에 올린 뒤 링크를 보내 주세요."));
      }
      return;
    }
    $("dialog-title").textContent = "파일을 올리면 완성이에요";
    $("large").hidden = false;
    downloadURL = URL.createObjectURL(new Blob([result.file], { type: "application/json" }));
    $("download").href = downloadURL;
    $("download").download = result.name;
    const check = $("check"), note = $("check-message");
    check.onclick = async () => {
      check.disabled = true;
      note.textContent = "선물을 확인하고 있어요…";
      try {
        if (location.origin !== new URL(result.url).origin) throw new Error();
        await TreeGift.receive(new URL(result.url).hash);
        note.textContent = "게시를 확인했어요. 이제 링크를 보내 주세요!";
      } catch {
        note.textContent = "아직 확인되지 않았어요. 파일명과 위치를 확인한 뒤 잠시 후 다시 시도해 주세요.";
      } finally {
        check.disabled = false;
      }
    };
  }

  function makeGift() {
    if (!model.letters.length) return toast("선물할 편지를 먼저 한 통 달아 주세요.");
    const form = openPanel("make-gift");
    if (lastGift || model.lastURL) {
      panel.append(button("직전에 만든 선물 다시 보기", "line wide", () => showGift(lastGift || { url: model.lastURL })));
    }
    const submit = form.querySelector("button");
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const password = form.elements.namedItem("password").value;
      if (password !== form.elements.namedItem("repeat").value) return warn("두 비밀번호가 달라요.");
      submit.disabled = true;
      submit.textContent = "편지를 잠그고 있어요…";
      warn("");
      try {
        const result = await TreeGift.share(await TreeGift.seal(model, password));
        if (!dialog.open || !form.isConnected) return;
        form.reset();
        lastGift = result;
        // 업로드를 마친 뒤 탭을 다시 열어도 같은 링크를 복사할 수 있게 초안에 보관합니다.
        // 선물 생성 시에는 이전 링크나 비밀번호를 포함하지 않습니다.
        model.lastURL = result.url;
        save();
        showGift(result);
      } catch (error) {
        if (!form.isConnected) return;
        warn(error.message || "링크를 만들지 못했어요. 다시 시도해 주세요.");
        submit.disabled = false;
        submit.textContent = "선물 링크 만들기";
      }
    };
  }

  function setupEditor() {
    $("rename").onclick = rename;
    $("add").onclick = () => compose();
    $("background").onclick = chooseBackground;
    $("share").onclick = makeGift;
    $("preview").onclick = () => {
      if (!model.letters.length) return toast("편지를 한 통 달면 친구 화면을 미리 볼 수 있어요.");
      preview = true;
      render();
    };
    $("back").onclick = () => { preview = false; readerBackground = null; render(); };
  }

  async function init() {
    // 친구 링크에서는 제작자의 기기에 있더라도 초안을 불러오거나 수정하지 않습니다.
    if (visitor) {
      // 읽기 링크의 문서에는 편집용 버튼을 남기지 않습니다.
      document.querySelectorAll(".editor").forEach(node => node.remove());
      try {
        packet = await TreeGift.receive(location.hash);
        model = TreeGift.forDisplay(packet.tree);
      } catch {
        $("status").textContent = "트리를 열지 못했어요. 링크가 잘렸거나 파일이 아직 게시되지 않았을 수 있어요.";
        $("status").append(button("다시 시도", "paper", () => location.reload()));
        return;
      }
      $("relock").onclick = relock;
      window.addEventListener("pagehide", relock);
    } else {
      try {
        const draft = await TreeDraft.load();
        if (draft && TreeGift.checkTree(draft, true)) model = TreeGift.forDisplay(draft);
      } catch {
        toast("초안 보관이 꺼져 있어요. 이 창을 닫기 전에 선물 링크를 만들어 주세요.");
      }
      setupEditor();
    }
    $("snow").onclick = () => { model.snow = !model.snow; updateSnow(); save(); };
    $("switch-bg").onclick = () => {
      readerBackground = nextBackground();
      render();
      toast(backgroundName(readerBackground) + " 배경으로 바꿨어요.");
    };
    $("list").onclick = list;
    $("prev").onclick = () => changePage(-1);
    $("next").onclick = () => changePage(1);
    document.addEventListener("keydown", event => {
      if (editing() || dialog.open || event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "ArrowLeft") changePage(-1);
      if (event.key === "ArrowRight") changePage(1);
    });
    $("status").hidden = true;
    $("scene").hidden = false;
    render();
  }

  function changePage(direction) {
    const next = page + direction;
    if (next < 0 || next >= pageCount()) return;
    page = next;
    render();
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      $("branches").animate?.([
        { opacity: .2, transform: "translateX(" + direction * 18 + "px)" },
        { opacity: 1, transform: "translateX(0)" }
      ], { duration: 240, easing: "ease-out" });
    }
  }
  // 같은 탭에서 서로 다른 선물을 열었을 때 이전 편지의 잠금 상태를 이어 쓰지 않습니다.
  window.addEventListener("hashchange", () => location.reload());
  init();
})();
