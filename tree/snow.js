// 눈송이는 화면 전체에서 움직이고, 쌓인 눈은 아래쪽의 작은 캔버스만 다시 그립니다.
// 장식이나 편지를 열고 닫을 때도 이 효과는 같은 시간과 적설량을 유지합니다.
globalThis.TreeSnow = (() => {
  "use strict";

  function start(container) {
    if (!window.CanvasRenderingContext2D) return () => {};
    const air = document.createElement("canvas");
    const ground = document.createElement("canvas");
    const sky = air.getContext("2d");
    const frost = ground.getContext("2d");
    if (!sky || !frost) return () => {};
    for (const canvas of [air, ground]) {
      Object.assign(canvas.style, { position: "absolute", left: "0", bottom: "0", width: "100%" });
      container.append(canvas);
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const surfaces = globalThis.TreeSurfaces?.attach(() => draw(0));
    let enabled = false, frame = 0, lastTime = null, seconds = 0;
    let width = 0, height = 0, bankHeight = 0, lastDepth = -1;
    const flakes = [];
    // 한 번 정한 얼음 알갱이의 위치를 유지해 눈밭이 프레임마다 지글거리지 않게 합니다.
    const grains = Array.from({ length: 900 }, () => ({
      u: Math.random(), v: Math.random(), radius: .35 + Math.random() * 1.1
    }));

    function fit() {
      const w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      for (const flake of flakes) {
        flake.x *= w / width;
        flake.y *= h / height;
      }
      width = w;
      height = h;
      bankHeight = Math.ceil(h * (w < 600 ? .09 : .11)) + 3;
      // 고해상도 모니터에서도 전체 화면 캔버스가 불필요하게 커지지 않게 합니다.
      const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3200000 / (w * h)));
      for (const ctx of [sky, frost]) {
        const rows = ctx === sky ? h : bankHeight;
        ctx.canvas.width = Math.ceil(w * scale);
        ctx.canvas.height = Math.ceil(rows * scale);
        ctx.canvas.style.height = rows + "px";
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
      }
      lastDepth = -1;
      const count = Math.min(780, Math.max(140, Math.round(w * h / 2450)));
      flakes.length = Math.min(flakes.length, count);
      while (flakes.length < count) {
        // 가까운 눈은 크고 빠르게, 먼 눈은 작고 은은하게 내립니다.
        const near = Math.random() ** 2;
        flakes.push({
          x: Math.random() * w, y: Math.random() * h,
          radius: .65 + 2.65 * near, opacity: .36 + .49 * near,
          speed: 27 + 68 * near + Math.random() * 19,
          phase: Math.random() * 2 * Math.PI
        });
      }
    }

    // u는 왼쪽 0부터 오른쪽 1까지의 위치입니다. 큰 언덕 위로 작은 요철을 겹칩니다.
    function ridge(u) {
      return .78 + .1 * Math.cos(u * 12) + .06 * Math.sin(u * 24 + .4)
        + .035 * Math.cos(u * 47) + .012 * Math.sin(u * 117);
    }

    function drawGround(depth) {
      if (Math.abs(depth - lastDepth) < .25) return;
      lastDepth = depth;
      frost.clearRect(0, 0, width, bankHeight);
      if (!depth) return;
      for (let layer = 0; layer < 2; layer++) {
        const peak = depth * (layer ? .63 : 1);
        const gradient = frost.createLinearGradient(0, bankHeight - peak, 0, bankHeight);
        gradient.addColorStop(0, "#fffdf5");
        gradient.addColorStop(1, layer ? "#c5d8ee" : "#93acd0");
        frost.fillStyle = gradient;
        frost.beginPath();
        frost.moveTo(0, bankHeight);
        for (let x = 0; x <= width + 3; x += 3) {
          frost.lineTo(x, bankHeight - peak * ridge(x / width + layer * .21));
        }
        frost.lineTo(width, bankHeight);
        frost.fill();
        frost.strokeStyle = "rgba(255,252,237,.87)";
        frost.lineWidth = 1.6;
        frost.stroke();
      }
      frost.fillStyle = "rgba(255,255,255,.7)";
      const amount = Math.min(grains.length, Math.round(width * .46));
      for (let i = 0; i < amount; i++) {
        const { u, v, radius } = grains[i];
        const y = bankHeight - depth * ridge(u) * v;
        frost.fillRect(width * u, y, radius, radius);
        if (i % 23 === 0 && depth > 8) {
          frost.fillRect(width * u - 2, y, 5, 1);
          frost.fillRect(width * u, y - 3, 1, 7);
        }
      }
    }

    function draw(dt) {
      seconds += dt;
      // 처음 몇 초부터 조금씩 쌓이고 약 2분 30초 뒤에는 같은 높이를 유지합니다.
      const progress = Math.min(1, seconds / 150);
      const depth = (bankHeight - 3) * (reduced.matches ? .45 : progress * (2 - progress));
      drawGround(depth);
      sky.clearRect(0, 0, width, height);
      const contacts = surfaces?.draw(sky, dt, width, reduced.matches);
      const wind = 9 + 12 * Math.sin(seconds * .51);
      sky.fillStyle = "#fffefa";
      for (const flake of flakes) {
        const sway = Math.sin(flake.phase + seconds * .96);
        const before = flake.y;
        flake.x += (wind + 16 * sway) * dt;
        flake.y += flake.speed * dt;
        if (flake.x > width + 5) flake.x = -5;
        if (flake.x < -5) flake.x = width + 5;
        const contact = contacts?.[Math.floor(flake.x)];
        if ((before <= contact && flake.y >= contact) || flake.y > height - depth * ridge(flake.x / width)) {
          flake.y = -5;
          flake.x = Math.random() * width;
        }
        sky.globalAlpha = flake.opacity + .13 * sway;
        sky.beginPath();
        sky.arc(flake.x, flake.y, flake.radius, 0, 2 * Math.PI);
        sky.fill();
        if (flake.radius > 2.8) {
          sky.globalAlpha = .15;
          sky.beginPath();
          sky.arc(flake.x, flake.y, flake.radius * 1.65, 0, 2 * Math.PI);
          sky.fill();
        }
      }
    }

    function tick(now) {
      if (lastTime === null) lastTime = now;
      // 높은 주사율에서도 초당 약 30번만 그립니다.
      if (now - lastTime >= 32) {
        draw(Math.min(.12, (now - lastTime) / 1000));
        lastTime = now;
      }
      frame = requestAnimationFrame(tick);
    }

    function refresh() {
      cancelAnimationFrame(frame);
      lastTime = null;
      if (!enabled || document.hidden) return;
      fit();
      surfaces?.update(true);
      draw(0);
      if (!reduced.matches) frame = requestAnimationFrame(tick);
    }

    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("resize", refresh);
    reduced.addEventListener("change", refresh);
    return function setSnow(on) {
      container.hidden = !on;
      surfaces?.update(on);
      if (enabled === on) {
        if (on && reduced.matches) draw(0);
        return;
      }
      enabled = on;
      refresh();
    };
  }

  return { start };
})();
