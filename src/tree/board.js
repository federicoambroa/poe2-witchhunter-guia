const sizes = { start: 128, key: 97, major: 78, jewel: 72, mastery: 78, small: 49, ascSmall: 58, ascMajor: 108 };
const colors = { done: '#e9bd78', next: '#8de8f3', future: '#b88f60', one: '#ed8279', two: '#8fd29d', refund: '#ef786b', off: '#6d675e' };
export const attributeColors = { strength: '#ff9688', dexterity: '#a8e6a4', intelligence: '#8ddaff' };
const framePrefixes = { key: 'KeystoneFrame', major: 'NotableFrame', jewel: 'JewelFrame', ascSmall: 'AscendancyFrameNormal', ascMajor: 'AscendancyFrameNotable' };
const image = src => {
  const img = new Image();
  img.src = src;
  return img;
};

export function nodeName(data, node, language) {
  return data.strings[node[language === 'en' ? 4 : 3]];
}

export function nodeText(data, node, language) {
  const index = language === 'en' ? 1 : 0;
  return {
    stats: node[8 + index].map(id => data.strings[id]),
    choices: (node[10]?.[index] ?? []).map(id => data.strings[id]),
  };
}

export function createBoard(elements, art, inspect) {
  const { canvas, stage, tooltip } = elements;
  const ctx = canvas.getContext('2d');
  const images = Object.fromEntries(Object.entries(art).map(([key, src]) => [key, image(src)]));
  let view;
  let fitMode = 'route';
  let scale = 1, offsetX = 0, offsetY = 0, width = 0, height = 0;
  let hover = null, visible = new Map();
  let drag, gesture;
  const fingers = new Map();
  let frame = 0;

  const request = () => {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
  };

  const drawSprite = (img, crop, x, y, size) => {
    if (!crop || !img?.complete || !img.naturalWidth) return;
    const [sx, sy, sw, sh] = crop;
    const w = sw >= sh ? size : size * sw / sh;
    const h = sh >= sw ? size : size * sh / sw;
    ctx.drawImage(img, sx, sy, sw, sh, x - w / 2, y - h / 2, w, h);
  };

  const points = () => view.nodes.filter(n => n[1] >= (-offsetX - 180 * scale) / scale &&
    n[1] <= (width - offsetX + 180 * scale) / scale && n[2] >= (-offsetY - 180 * scale) / scale &&
    n[2] <= (height - offsetY + 180 * scale) / scale);

  function background() {
    for (const [x, y, size, color] of view.halos) {
      const fill = ctx.createRadialGradient(x, y, 0, x, y, size);
      fill.addColorStop(0, color);
      fill.addColorStop(.64, color);
      fill.addColorStop(1, '#100e0b00');
      ctx.fillStyle = fill;
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
      ctx.beginPath();
      ctx.arc(x, y, size * .69, 0, 2 * Math.PI);
      ctx.strokeStyle = '#c4a57423';
      ctx.lineWidth = 8;
      ctx.stroke();
    }
    if (view.rootArt) {
      const [x, y, kind] = view.rootArt;
      drawSprite(images.ring, [0, 0, 600, 600], x, y, kind ? 2400 : 1680);
      if (kind) {
        const size = images.merc?.naturalWidth / 2;
        drawSprite(images.merc, [kind === 2 ? 0 : size, kind === 2 ? size : 0, size, size], x + 240, y - 200, 2100);
      }
    }
    for (const [index, x, y, size, title] of view.backdrops ?? []) {
      const img = images['background' + index];
      if (img?.complete && img.naturalWidth) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = .86;
        ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      if (title && view.overview) {
        ctx.fillStyle = '#efcf98';
        ctx.font = '700 ' + Math.max(135, 12 / scale) + 'px Georgia';
        ctx.textAlign = 'center';
        ctx.fillText(title, x, y - size * .45);
      }
    }
  }

  function drawEdge(edge, left, right) {
    const [, ax, ay] = left;
    const [, bx, by] = right;
    const status = view.edgeState(left[0], right[0]);
    ctx.lineWidth = (status === 'off' ? 5.3 : 9) + Math.max(0, .76 / scale - 5);
    ctx.strokeStyle = colors[status];
    ctx.globalAlpha = status === 'future' ? .54 : status === 'off' ? .50 : .95;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    if (edge.length === 4) {
      const [,, x, y] = edge;
      const start = Math.atan2(ay - y, ax - x);
      const end = Math.atan2(by - y, bx - x);
      const anticlockwise = (end - start + 2 * Math.PI) % (2 * Math.PI) > Math.PI;
      const radius = Math.hypot(x - ax, y - ay);
      if (radius > 6) ctx.arc(x, y, radius, start, end, anticlockwise);
    }
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  function drawNode(node) {
    const [id, x, y, , , icon, kind] = node;
    const status = view.nodeState(id);
    const selected = id === view.focus || id === hover;
    const isNext = status === 'next';
    const size = sizes[kind];
    const isStart = kind === 'start';
    ctx.globalAlpha = selected || isNext || status === 'done' || isStart ? 1 : status === 'off' ? .52 : .82;
    ctx.beginPath();
    ctx.arc(x, y, size / 2, 0, 2 * Math.PI);
    ctx.fillStyle = isStart ? '#473021' : '#1c1916';
    ctx.fill();
    if (scale > .048 || size > 60) {
      drawSprite(images.icons, view.data.icons[icon], x, y, size * (kind === 'key' ? .79 : .88));
      const prefix = framePrefixes[kind];
      const frameKey = prefix
        ? prefix + (status === 'off' ? 'Unallocated' : status === 'future' ? 'CanAllocate' : 'Allocated')
        : status === 'off' ? 'PSSkillFrame' : 'PSSkillFrameActive';
      drawSprite(images.frames, view.data.frames[frameKey], x, y, size * 1.21);
    }
    ctx.strokeStyle = selected ? '#fbf2d8' : colors[status];
    ctx.lineWidth = (selected || isNext ? 8 : 4) + Math.max(0, .75 / scale - 4);
    ctx.stroke();
    if (selected || isNext) {
      ctx.beginPath();
      ctx.arc(x, y, size * .78, 0, 2 * Math.PI);
      ctx.strokeStyle = colors[isNext ? 'next' : 'done'];
      ctx.lineWidth = 2.2 / scale;
      ctx.globalAlpha = .48;
      ctx.stroke();
    }
    const attribute = view.attribute?.(id);
    if (attribute && scale >= .048) {
      ctx.beginPath();
      ctx.globalAlpha = 1;
      ctx.arc(x + size * .45, y - size * .45, 2.8 / scale, 0, 2 * Math.PI);
      ctx.fillStyle = attributeColors[attribute];
      ctx.fill();
      ctx.lineWidth = 1 / scale;
      ctx.strokeStyle = '#191b22';
      ctx.stroke();
    }
  }

  function draw() {
    if (!view || !width) return;
    const dpr = canvas.width / width;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    ctx.globalAlpha = 1;
    background();
    const onScreen = points();
    visible = new Map(onScreen.map(n => [n[0], n]));
    for (const edge of view.edges) {
      const [a, b] = edge;
      if (visible.has(a) || visible.has(b)) drawEdge(edge, view.byId.get(a), view.byId.get(b));
    }
    for (const node of onScreen) drawNode(node);
    ctx.globalAlpha = 1;
  }

  function fit(all = false) {
    fitMode = all ? 'all' : 'route';
    const nodes = all ? view?.nodes : view?.bounds;
    if (!width || !height || !nodes?.length) return;
    const xs = nodes.map(n => n[1]), ys = nodes.map(n => n[2]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const margin = Math.min(width, height) < 450 ? 64 : 124;
    scale = Math.min(.54, (width - margin) / Math.max(550, maxX - minX), (height - margin) / Math.max(550, maxY - minY));
    offsetX = width / 2 - (minX + maxX) / 2 * scale;
    offsetY = height / 2 - (minY + maxY) / 2 * scale;
    request();
  }

  function hideTip() {
    if (hover === null) return;
    hover = null;
    tooltip.hidden = true;
    request();
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio);
    offsetX += (box.width - width) / 2;
    offsetY += (box.height - height) / 2;
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    hideTip();
    if (fitMode) fit(fitMode === 'all');
    request();
  }

  function zoom(factor, x = width / 2, y = height / 2) {
    fitMode = null;
    const next = Math.max(.009, Math.min(1.25, scale * factor));
    offsetX = x - (x - offsetX) * next / scale;
    offsetY = y - (y - offsetY) * next / scale;
    scale = next;
    hideTip();
    request();
  }

  function hit(x, y, touch) {
    let nearest, distance = Infinity;
    for (const node of visible.values()) {
      const [, nx, ny, , , , kind] = node;
      const d = Math.hypot(x - (offsetX + nx * scale), y - (offsetY + ny * scale));
      const radius = Math.max(touch ? 15 : 8, sizes[kind] * scale / 2 + 2);
      if (d <= radius && d < distance) {
        nearest = node;
        distance = d;
      }
    }
    return nearest;
  }

  function showTip(node, x, y) {
    if (!node) { hideTip(); return; }
    if (hover !== node[0]) {
      hover = node[0];
      tooltip.innerHTML = view.describe(node);
      tooltip.hidden = false;
      request();
    }
    tooltip.style.left = Math.max(6, Math.min(x + 18, width - tooltip.offsetWidth - 7)) + 'px';
    tooltip.style.top = Math.max(6, Math.min(y + 15, height - tooltip.offsetHeight - 7)) + 'px';
  }

  const local = e => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  const pair = () => {
    const [[a, b], [c, d]] = [...fingers.values()];
    return { distance: Math.hypot(a - c, b - d), x: (a + c) / 2, y: (b + d) / 2 };
  };

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const point = local(e);
    fingers.set(e.pointerId, point);
    canvas.setPointerCapture(e.pointerId);
    hideTip();
    if (fingers.size === 1) drag = { start: point, last: point, moved: false };
    if (fingers.size === 2) { gesture = pair(); drag = null; }
    stage.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', e => {
    if (!view) return;
    const [x, y] = local(e);
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [x, y]);
    if (gesture && fingers.size === 2) {
      const next = pair();
      offsetX += next.x - gesture.x;
      offsetY += next.y - gesture.y;
      if (gesture.distance > 0) zoom(next.distance / gesture.distance, next.x, next.y);
      gesture = next;
    } else if (drag) {
      if (Math.hypot(x - drag.start[0], y - drag.start[1]) >= 4) drag.moved = true;
      if (!drag.moved) return;
      fitMode = null;
      offsetX += x - drag.last[0];
      offsetY += y - drag.last[1];
      drag.last = [x, y];
      request();
    } else if (e.pointerType === 'mouse' && !fingers.size) {
      showTip(hit(x, y, false), x, y);
    }
  });

  function finish(e, clicked) {
    fingers.delete(e.pointerId);
    if (clicked && drag && !drag.moved && view) {
      const node = hit(...local(e), e.pointerType === 'touch');
      if (node) inspect(node[0]);
    }
    drag = null;
    gesture = null;
    stage.classList.toggle('dragging', fingers.size > 0);
  }
  canvas.addEventListener('pointerup', e => finish(e, true));
  canvas.addEventListener('pointercancel', e => finish(e, false));
  canvas.addEventListener('pointerleave', hideTip);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(Math.exp(-.0016 * e.deltaY), ...local(e));
  }, { passive: false });

  canvas.addEventListener('keydown', e => {
    const delta = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key];
    if (delta) {
      fitMode = null;
      offsetX += delta[0];
      offsetY += delta[1];
      request();
    }
    else if (e.key === '+' || e.key === '=') zoom(1.23);
    else if (e.key === '-') zoom(1 / 1.23);
    else if (e.key === 'Home' && view) fit();
    else if (e.key === 'Escape') hideTip();
    else return;
    e.preventDefault();
    hideTip();
  });

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  Object.values(images).forEach(img => img.addEventListener('load', request));
  return {
    update(next, reset = false) {
      view = next;
      hideTip();
      if (reset) fit();
      request();
    },
    zoom,
    fit,
    center(id) {
      const node = view?.byId.get(id);
      if (!node) return;
      fitMode = null;
      scale = Math.max(scale, .128);
      offsetX = width / 2 - node[1] * scale;
      offsetY = height / 2 - node[2] * scale;
      hideTip();
      request();
    },
    destroy() { observer.disconnect(); cancelAnimationFrame(frame); },
  };
}
