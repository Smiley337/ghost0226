// 그림 파일을 수정하지 않고, 위에서 내려오는 눈이 가장 먼저 만나는 불투명한 표면을 찾습니다.
globalThis.TreeSurfaces = (() => {
  "use strict";

  function silhouette(rgba, width, height) {
    const edge = new Int16Array(width).fill(-1);
    for (let x = 0; x < width; x++) {
      // 반투명한 잔상과 한 픽셀짜리 실선 위에는 눈을 얹지 않습니다.
      for (let y = 0; y < height - 2; y++) {
        const i = (y * width + x) * 4 + 3;
        if (rgba[i] >= 130 && rgba[i + width * 4] >= 130 && rgba[i + width * 8] >= 100) {
          edge[x] = y;
          break;
        }
      }
    }
    return edge;
  }

  // 등록되지 않은 그림만 브라우저에서 직접 읽습니다. 디코딩이 끝나기 전에는 호출하지 않습니다.
  function readPixels(image) {
    const width = Math.min(480, image.naturalWidth);
    const height = Math.round(width * image.naturalHeight / image.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(image, 0, 0, width, height);
    return { height, edge: silhouette(ctx.getImageData(0, 0, width, height).data, width, height) };
  }

  function measure(image) {
    // PNG의 크기 정보가 먼저 들어와도 픽셀을 읽을 수 있는 시점은 더 늦습니다.
    // 여섯 캐릭터는 원본에서 추출한 높이를 써서 다운로드 속도나 캔버스 읽기 제한에 영향을 받지 않습니다.
    const profile = globalThis.TreeContours?.[image.dataset?.surface] || readPixels(image);
    const height = profile.height;
    const edge = Int16Array.from(profile.edge);
    if (!edge.some(y => y >= 0)) return null;
    const width = edge.length;
    // 아주 가파른 가장자리에는 얇게, 머리와 모자의 평평한 부분에는 도톰하게 쌓입니다.
    const capacity = new Float32Array(width);
    const span = Math.max(2, Math.round(width / 90));
    for (let i = span; i < width - span; i++) {
      if (edge[i] < 0 || edge[i - span] < 0 || edge[i + span] < 0) continue;
      const slope = (Math.abs(edge[i - span] - edge[i]) + Math.abs(edge[i + span] - edge[i])) / (2 * span);
      const shape = .91 + .10 * Math.sin(i / width * 38) + .06 * Math.cos(i / width * 79);
      capacity[i] = shape * Math.max(0, 1 - .46 * slope);
    }
    // 두세 픽셀 단위의 들쭉날쭉한 경사만 부드럽게 합니다. 무기와 모자 사이의 빈틈은 유지합니다.
    const smooth = new Float32Array(width);
    for (let i = 0; i < width; i++) {
      if (!capacity[i]) continue;
      let sum = 0, weight = 0;
      for (let j = Math.max(0, i - span); j <= Math.min(i + span, width - 1); j++) {
        const w = span + 1 - Math.abs(j - i);
        sum += w * capacity[j];
        weight += w;
      }
      smooth[i] = sum / weight;
    }
    return { edge, capacity: smooth, height, swept: new Float32Array(width).fill(-1), depth: new Float32Array(width) };
  }

  function attach(redraw) {
    const objects = Array.from(document.querySelectorAll(".square-gnomes img"), image => ({ image }));
    let dirty = true, active = false, still = false, time = 0;
    let contacts = new Float32Array(0);
    const dust = [];

    // 레이아웃이 바뀔 때만 화면 좌표를 다시 구합니다. 눈을 턴 자리는 원본 그림 좌표로 보관합니다.
    function invalidate() {
      dirty = true;
      if (active && still) redraw();
    }
    const observer = window.ResizeObserver && new ResizeObserver(invalidate);
    for (const obj of objects) {
      obj.image.addEventListener("load", () => {
        // 느린 연결에서 처음 측정이 비어 있던 경우에도 실제 로드 직후 다시 계산합니다.
        obj.edge = null;
        invalidate();
      });
      obj.image.addEventListener("error", invalidate);
      observer?.observe(obj.image);
    }
    observer?.observe(document.body);
    window.addEventListener("scroll", invalidate, { passive: true });

    function layout(width) {
      dirty = false;
      contacts = new Float32Array(width);
      for (const obj of objects) {
        const { image } = obj;
        const rect = image.getBoundingClientRect();
        obj.rect = null;
        if (image.complete === false || !image.naturalWidth || !rect.width || !rect.height) continue;
        if (!obj.edge) {
          try {
            const measured = measure(image);
            if (!measured) continue;
            Object.assign(obj, measured);
          } catch { continue; }
        }
        obj.rect = rect;
        obj.scaleX = rect.width / obj.edge.length;
        obj.scaleY = rect.height / obj.height;
        obj.maxDepth = image.dataset?.surface === "hongri"
          ? Math.min(25, Math.max(10, rect.height * .085))
          : Math.min(21, Math.max(7, rect.height * .064));
      }
    }

    function brush(event) {
      if (!active || !event.isPrimary || event.target?.closest?.("button, a, dialog, input, textarea") ||
          document.querySelector("dialog[open]")) return;
      if (event.pointerType === "touch" && !event.buttons) return;
      const radius = event.pointerType === "touch" ? 36 : 26;
      const { clientX: x, clientY: y } = event;
      let changed = false;
      for (const { rect, edge, depth, swept, scaleX, scaleY, maxDepth } of objects) {
        if (!rect || x < rect.left - radius || x > rect.right + radius ||
            y < rect.top - maxDepth - radius || y > rect.bottom + radius) continue;
        const first = Math.max(0, Math.floor((x - radius - rect.left) / scaleX));
        const end = Math.min(edge.length, Math.ceil((x + radius - rect.left) / scaleX));
        for (let i = first; i < end; i++) {
          if (!depth[i]) continue;
          const px = rect.left + i * scaleX, py = rect.top + edge[i] * scaleY - depth[i] / 2;
          if ((px - x) ** 2 + (py - y) ** 2 > radius ** 2) continue;
          if (!still && depth[i] > 2 && i % 4 === 0 && dust.length < 100) {
            dust.push({ x: px, y: py, vx: (px - x) * 2 + Math.random() * 40 - 20,
              vy: -30 - Math.random() * 55, life: .4 + Math.random() * .3 });
          }
          swept[i] = time;
          depth[i] = 0;
          changed = true;
        }
      }
      if (changed && still) redraw();
    }
    window.addEventListener("pointerdown", brush, { passive: true });
    window.addEventListener("pointermove", brush, { passive: true });

    function draw(ctx, dt, width, reduced) {
      if (dirty || contacts.length !== width) layout(width);
      still = reduced;
      time += dt;
      contacts.fill(Infinity);
      ctx.save();
      ctx.globalAlpha = 1;
      for (const obj of objects) {
        const { rect, edge, depth, swept, capacity, scaleX, scaleY, maxDepth } = obj;
        if (!rect) continue;
        for (let i = 0; i < edge.length; i++) {
          // 털어 낸 구간만 새로 쌓입니다. 45초 정도면 모자 위에 눈이 충분히 쌓입니다.
          // 정지 화면에서는 경과 시간이 0이어도 눈을 털 수 있으므로 초기값은 -1로 구별합니다.
          const level = still ? (swept[i] < 0 ? .6 : 0) : Math.min(1, (time - Math.max(0, swept[i])) / 45);
          depth[i] = capacity[i] * maxDepth * level * (2 - level);
          if (edge[i] < 0) continue;
          const x = Math.floor(rect.left + i * scaleX);
          if (x >= 0 && x < width) contacts[x] = Math.min(contacts[x], rect.top + edge[i] * scaleY - depth[i]);
        }
        // 높이가 급격히 끊기는 곳에서 경로도 끊어 빈 공간에 눈이 다리처럼 걸리지 않게 합니다.
        ctx.save();
        ctx.translate(rect.left, rect.top);
        let start = 0;
        while (start < depth.length) {
          if (depth[start] < .55) { start++; continue; }
          let end = start + 1;
          while (end < depth.length && depth[end] >= .55 && Math.abs(edge[end] - edge[end - 1]) * scaleY < 3) end++;
          if ((end - start) * scaleX > 1) {
            ctx.beginPath();
            for (let i = start; i < end; i++) ctx.lineTo(i * scaleX, edge[i] * scaleY - depth[i]);
            for (let i = end - 1; i >= start; i--) ctx.lineTo(i * scaleX, edge[i] * scaleY + 1);
            ctx.closePath();
            ctx.fillStyle = "#c0d3ea";
            ctx.shadowColor = "#31466f9c";
            ctx.shadowBlur = 3;
            ctx.shadowOffsetY = 2;
            ctx.fill();
            ctx.shadowColor = "transparent";
            ctx.fillStyle = "#fffef6";
            ctx.beginPath();
            for (let i = start; i < end; i++) ctx.lineTo(i * scaleX, edge[i] * scaleY - depth[i]);
            for (let i = end - 1; i >= start; i--) ctx.lineTo(i * scaleX, edge[i] * scaleY - .18 * depth[i]);
            ctx.closePath();
            ctx.fill();
          }
          start = end;
        }
        ctx.restore();
      }
      ctx.fillStyle = "#fff";
      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        p.life -= dt;
        if (p.life <= 0 || still) { dust.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.vy += 325 * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.min(1, p.life * 3);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();
      return contacts;
    }

    return { draw, update(on) { active = on; dirty = true; } };
  }

  return { attach, silhouette };
})();
