// Drawing only: the garden's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is flat canvas shapes and text — no images, no network. Plants are
// drawn per crop and per growth stage so each one stays recognisable from sprout to ripe.

import { BOTTOMBAR, DAYS_PER_SEASON, FIELD, FONT, GARDEN, PALETTE, PANEL, PLOT_COUNT, SEASONS, TOOLS, TOPBAR, UPGRADES } from './config.js';
import { CROPS, cropById, growthStage } from './crops.js';
import { weatherById } from './seasons.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

/** Hit-test rectangles, shared with the loop so clicks land where the art is. */
export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plotWidth + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.plotHeight + GARDEN.gap),
    width: GARDEN.plotWidth,
    height: GARDEN.plotHeight,
  };
}
export function toolRect(i) {
  return { x: PANEL.x + 2 + i * 73, y: PANEL.y, width: 68, height: 56 };
}
export function seedRowRect(i) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  return { x: PANEL.x + 4 + col * 180, y: PANEL.y + 172 + row * 34, width: 176, height: 30 };
}
export function sellButtonRect() {
  return { x: PANEL.x + 4, y: PANEL.y + 418, width: 356, height: 34 };
}
export function upgradeRect(i) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  return { x: PANEL.x + 4 + col * 180, y: PANEL.y + 470 + row * 44, width: 176, height: 40 };
}
export function endDayRect() {
  return { x: 700, y: BOTTOMBAR.y + 12, width: 182, height: 64 };
}
export function shopButtonRect() {
  return { x: 1112, y: 14, width: 78, height: 36 };
}
export function helpButtonRect() {
  return { x: 1196, y: 14, width: 60, height: 36 };
}
export function waterTankRect() {
  return { x: 912, y: 16, width: 190, height: 32 };
}
export function shopBuyRect(i) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  return { x: 550 + col * 400, y: 190 + row * 84, width: 90, height: 34 };
}
export function modalCloseRect() {
  return { x: 940, y: 84, width: 120, height: 40 };
}
export function summaryCloseRect() {
  return { x: 500, y: 560, width: 280, height: 48 };
}

export function pointIn(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, bold) {
    const key = `${size}:${bold ? 1 : 0}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function ellipse(x, y, rx, ry) {
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function circle(x, y, r) {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function leaf(x, y, size, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  /** One plant, drawn for its crop and growth stage, rooted at (x, y) on the soil. */
  function drawCrop(crop, stage, x, y, size, time, ripe) {
    const s = size / 60;
    const sway = Math.sin(time * 1.6 + x * 0.05) * 1.5 * s;
    context.save();
    context.translate(x + sway, y);
    if (stage === 0) {
      leaf(-4 * s, -3 * s, 5 * s, -0.6, '#6db04a');
      leaf(4 * s, -3 * s, 5 * s, 0.6, '#7cc24a');
      context.restore();
      return;
    }
    const stemH = (stage === 1 ? 14 : stage === 2 ? 24 : 32) * s;
    context.strokeStyle = '#4e8a35';
    context.lineWidth = 3 * s;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, -stemH);
    context.stroke();
    if (crop.shape === 'leafy' || crop.shape === 'mound') {
      const r = (stage === 1 ? 8 : stage === 2 ? 14 : stage === 3 ? 19 : 23) * s;
      context.fillStyle = crop.colour;
      circle(0, -r * 0.7, r);
      context.fillStyle = 'rgba(255,255,255,0.18)';
      circle(-r * 0.35, -r * 1.05, r * 0.45);
      if (crop.shape === 'mound' && stage >= 3) {
        context.strokeStyle = 'rgba(120,60,10,0.5)';
        context.lineWidth = 2 * s;
        for (const off of [-0.5, 0, 0.5]) {
          context.beginPath();
          context.moveTo(off * r * 0.7, -r * 1.5);
          context.quadraticCurveTo(off * r * 1.1, -r * 0.7, off * r * 0.6, -r * 0.1);
          context.stroke();
        }
      }
    } else if (crop.shape === 'root') {
      leaf(-8 * s, -stemH * 0.6, 8 * s, -0.9, '#5da244');
      leaf(8 * s, -stemH * 0.7, 8 * s, 0.9, '#6db04a');
      leaf(0, -stemH - 2 * s, 7 * s, 0, '#7cc24a');
      if (stage >= 3) {
        context.fillStyle = crop.fruit;
        context.beginPath();
        context.moveTo(-7 * s, -2 * s);
        context.lineTo(7 * s, -2 * s);
        context.lineTo(0, 12 * s);
        context.closePath();
        context.fill();
      }
    } else if (crop.shape === 'vine' || crop.shape === 'stalk') {
      leaf(-9 * s, -stemH * 0.5, 9 * s, -0.8, '#5da244');
      leaf(9 * s, -stemH * 0.65, 9 * s, 0.8, '#6db04a');
      const fruits = stage >= 4 ? 4 : stage === 3 ? 2 : stage === 2 ? 1 : 0;
      const spots = [[-8, -12], [8, -20], [-6, -26], [7, -8]];
      context.fillStyle = crop.fruit;
      for (let i = 0; i < fruits; i += 1) {
        circle(spots[i][0] * s, spots[i][1] * s, (crop.shape === 'stalk' ? 6 : 5) * s);
      }
      if (crop.shape === 'stalk' && stage >= 2) {
        context.fillStyle = '#f2c94c';
        roundRect(-4 * s, -stemH - 4 * s, 8 * s, 16 * s, 3 * s);
        context.fill();
      }
    } else if (crop.shape === 'flower') {
      if (stage >= 2) {
        context.fillStyle = crop.fruit;
        for (let p = 0; p < 8; p += 1) {
          const a = (p / 8) * Math.PI * 2;
          ellipse(Math.cos(a) * 11 * s, -stemH - 4 * s + Math.sin(a) * 11 * s, 7 * s, 4 * s);
        }
        context.fillStyle = '#7a4a21';
        circle(0, -stemH - 4 * s, 7 * s);
      } else {
        leaf(-7 * s, -stemH * 0.5, 7 * s, -0.7, '#5da244');
        leaf(7 * s, -stemH * 0.6, 7 * s, 0.7, '#6db04a');
      }
    } else {
      // bush: round shrub dotted with fruit
      const r = (stage === 1 ? 10 : stage === 2 ? 16 : stage === 3 ? 21 : 24) * s;
      context.fillStyle = '#4e8a35';
      circle(0, -r * 0.6, r);
      context.fillStyle = crop.fruit;
      const dots = stage >= 4 ? 6 : stage === 3 ? 3 : stage === 2 ? 1 : 0;
      const spots = [[-9, -14], [8, -18], [0, -8], [-13, -6], [12, -8], [3, -22]];
      for (let i = 0; i < dots; i += 1) circle(spots[i][0] * s, spots[i][1] * s, 3.5 * s);
    }
    if (ripe) {
      // A little sparkle over ripe crops so the eye finds them at a glance.
      const tw = 0.6 + 0.4 * Math.sin(time * 4 + x);
      context.fillStyle = `rgba(255, 240, 150, ${0.5 + 0.5 * tw})`;
      const sx = 14 * s;
      const sy = -stemH - 14 * s;
      context.beginPath();
      context.moveTo(sx, sy - 6 * s);
      context.lineTo(sx + 2 * s, sy - 2 * s);
      context.lineTo(sx + 6 * s, sy);
      context.lineTo(sx + 2 * s, sy + 2 * s);
      context.lineTo(sx, sy + 6 * s);
      context.lineTo(sx - 2 * s, sy + 2 * s);
      context.lineTo(sx - 6 * s, sy);
      context.lineTo(sx - 2 * s, sy - 2 * s);
      context.closePath();
      context.fill();
    }
    context.restore();
  }

  function drawPlot(plot, index, time, hovered) {
    const rect = plotRect(index);
    const cx = rect.x + rect.width / 2;
    const soilY = rect.y + rect.height - 34;
    if (!plot.tilled) {
      context.fillStyle = index % 2 === 0 ? PALETTE.grass : PALETTE.grassDark;
      roundRect(rect.x, rect.y, rect.width, rect.height, 10);
      context.fill();
      context.strokeStyle = 'rgba(255,255,255,0.25)';
      context.lineWidth = 2;
      for (const [tx, ty] of [[40, 40], [150, 60], [90, 120], [170, 130]]) {
        context.beginPath();
        context.moveTo(rect.x + tx, rect.y + ty);
        context.lineTo(rect.x + tx - 3, rect.y + ty - 12);
        context.moveTo(rect.x + tx, rect.y + ty);
        context.lineTo(rect.x + tx + 3, rect.y + ty - 12);
        context.stroke();
      }
      text('untilled', cx, rect.y + rect.height - 12, 13, 'rgba(255,255,255,0.75)', 'center');
      return;
    }
    const wet = plot.moisture >= 50 ? PALETTE.soilWet : plot.moisture >= 25 ? PALETTE.soil : PALETTE.soilDry;
    context.fillStyle = wet;
    roundRect(rect.x, rect.y, rect.width, rect.height, 10);
    context.fill();
    context.strokeStyle = 'rgba(0,0,0,0.18)';
    context.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      const fy = rect.y + 42 + row * 44;
      context.beginPath();
      context.moveTo(rect.x + 14, fy);
      context.lineTo(rect.x + rect.width - 14, fy);
      context.stroke();
    }
    // Moisture bar along the plot's foot.
    context.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(rect.x + 14, soilY + 16, rect.width - 28, 8, 4);
    context.fill();
    context.fillStyle = PALETTE.blue;
    const mw = (rect.width - 28) * (plot.moisture / 100);
    if (mw > 4) {
      roundRect(rect.x + 14, soilY + 16, Math.max(4, mw), 8, 4);
      context.fill();
    }
    if (plot.cropId) {
      const crop = cropById(plot.cropId);
      const stage = growthStage(plot.growth);
      drawCrop(crop, stage, cx, soilY, 115, time, plot.growth >= 1);
      if (plot.growth < 1) {
        text(`${Math.round(plot.growth * 100)}%`, cx, rect.y + 24, 14, '#fff8e7', 'center', true);
      } else {
        text('RIPE!', cx, rect.y + 24, 15, '#ffe08a', 'center', true);
      }
    } else {
      text('empty', cx, rect.y + 24, 13, 'rgba(255,248,231,0.7)', 'center');
    }
    if (plot.weed) {
      context.strokeStyle = '#3f7a2e';
      context.lineWidth = 3;
      for (const [wx, wy] of [[-60, -10], [-48, -14], [52, -8], [64, -12]]) {
        context.beginPath();
        context.moveTo(cx + wx, soilY);
        context.lineTo(cx + wx - 4, soilY + wy - 8);
        context.moveTo(cx + wx, soilY);
        context.lineTo(cx + wx + 4, soilY + wy - 8);
        context.stroke();
      }
      text('weed', cx - 58, soilY - 14, 12, '#d8f0c0', 'center', true);
    }
    if (plot.pest) {
      context.fillStyle = '#33241a';
      circle(cx + 58, soilY - 8, 5);
      circle(cx + 70, soilY - 4, 4);
      circle(cx + 46, soilY - 2, 4);
      context.fillStyle = PALETTE.red;
      circle(cx + 74, rect.y + 26, 12);
      text('!', cx + 74, rect.y + 31, 16, '#ffffff', 'center', true);
    }
    if (hovered) {
      context.strokeStyle = '#fff8e7';
      context.lineWidth = 3;
      roundRect(rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4, 10);
      context.stroke();
    }
  }

  function drawTopBar(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, TOPBAR.height);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, TOPBAR.height - 3, FIELD.width, 3);
    // Title with a little leaf.
    leaf(36, 34, 10, -0.5, '#4e9a3d');
    leaf(44, 30, 8, 0.7, '#6db04a');
    text('Sunnypatch Garden', 58, 40, 26, PALETTE.ink, 'left', true);
    // Coins.
    context.fillStyle = PALETTE.gold;
    circle(330, 32, 13);
    context.strokeStyle = '#b8892e';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(330, 32, 13, 0, Math.PI * 2);
    context.stroke();
    text('c', 330, 37, 15, '#7a5a10', 'center', true);
    text(`${state.coins}`, 350, 40, 24, PALETTE.ink, 'left', true);
    // Season calendar: the season name and its seven day boxes, today filled.
    const season = state.season;
    const dayIn = ((state.dayOfYear - 1) % DAYS_PER_SEASON) + 1;
    text(`${season} · Day ${dayIn} of ${DAYS_PER_SEASON} · Year ${Math.floor((state.dayOfYear - 1) / 28) + 1}`, 560, 26, 15, PALETTE.muted, 'center', true);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const bx = 470 + d * 30;
      context.fillStyle = d + 1 === dayIn ? PALETTE.accent : PALETTE.panelDark;
      roundRect(bx, 34, 26, 22, 5);
      context.fill();
      context.strokeStyle = PALETTE.panelEdge;
      context.lineWidth = 1;
      roundRect(bx, 34, 26, 22, 5);
      context.stroke();
      text(`${d + 1}`, bx + 13, 50, 13, d + 1 === dayIn ? '#ffffff' : PALETTE.ink, 'center', true);
    }
    // Weather.
    const weather = weatherById(state.weather);
    if (weather.id === 'sunny') {
      context.fillStyle = PALETTE.gold;
      circle(812, 32, 11);
    } else if (weather.id === 'cloudy') {
      context.fillStyle = '#9aa5ad';
      ellipse(812, 32, 14, 8);
      ellipse(822, 30, 10, 7);
    } else {
      context.fillStyle = '#7d9bb5';
      ellipse(812, 30, 14, 8);
      context.strokeStyle = PALETTE.blue;
      context.lineWidth = 2;
      for (const dx of [-8, 0, 8]) {
        context.beginPath();
        context.moveTo(804 + dx, 40);
        context.lineTo(800 + dx, 48);
        context.stroke();
      }
    }
    text(weather.name, 832, 38, 16, PALETTE.ink, 'left', true);
    // Water tank: click it to refill the can.
    text('Water', 912, 28, 13, PALETTE.muted, 'left', true);
    context.fillStyle = '#dfe9ef';
    roundRect(912, 32, 190, 16, 8);
    context.fill();
    context.fillStyle = PALETTE.blue;
    const ww = 190 * (state.water / state.waterMax);
    if (ww > 4) {
      roundRect(912, 32, Math.max(4, ww), 16, 8);
      context.fill();
    }
    text(`${state.water}/${state.waterMax}`, 1007, 44, 12, PALETTE.ink, 'center', true);
    // Shop and Help buttons.
    context.fillStyle = PALETTE.accent;
    roundRect(1112, 14, 78, 36, 8);
    context.fill();
    text('Shop (B)', 1151, 38, 15, '#ffffff', 'center', true);
    context.fillStyle = PALETTE.panelDark;
    roundRect(1196, 14, 60, 36, 8);
    context.fill();
    text('Help (?)', 1226, 38, 14, PALETTE.ink, 'center', true);
  }

  function drawRightPanel(state, time) {
    const px = PANEL.x;
    context.fillStyle = PALETTE.panel;
    roundRect(px, PANEL.y, PANEL.width, PANEL.height, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(px, PANEL.y, PANEL.width, PANEL.height, 12);
    context.stroke();
    // Tools.
    text('Tools — keys 1-5', px + 10, PANEL.y + 22, 15, PALETTE.ink, 'left', true);
    for (let i = 0; i < TOOLS.length; i += 1) {
      const tool = TOOLS[i];
      const rect = toolRect(i);
      const selected = state.tool === tool.id;
      context.fillStyle = selected ? PALETTE.accent : PALETTE.panelDark;
      roundRect(rect.x, rect.y, rect.width, rect.height, 8);
      context.fill();
      if (selected) {
        context.strokeStyle = '#ffffff';
        context.lineWidth = 2;
        roundRect(rect.x, rect.y, rect.width, rect.height, 8);
        context.stroke();
      }
      text(tool.key, rect.x + 8, rect.y + 16, 11, selected ? '#ffffff' : PALETTE.muted, 'left', true);
      drawToolIcon(tool.id, rect.x + rect.width / 2, rect.y + 30, selected ? '#ffffff' : PALETTE.ink);
      text(tool.short, rect.x + rect.width / 2, rect.y + 50, 11, selected ? '#ffffff' : PALETTE.ink, 'center');
    }
    // Seed pouch.
    text('Seed Pouch — click a seed, then a tilled plot', px + 10, PANEL.y + 78, 14, PALETTE.ink, 'left', true);
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const rect = seedRowRect(i);
      const count = state.seeds[crop.id] ?? 0;
      const selected = state.selectedSeed === crop.id;
      context.fillStyle = selected ? '#e8f3d8' : count > 0 ? '#ffffff' : '#f5efe0';
      roundRect(rect.x, rect.y, rect.width, rect.height, 6);
      context.fill();
      if (selected) {
        context.strokeStyle = PALETTE.green;
        context.lineWidth = 2;
        roundRect(rect.x, rect.y, rect.width, rect.height, 6);
        context.stroke();
      }
      context.fillStyle = crop.colour;
      circle(rect.x + 12, rect.y + 15, 6);
      text(crop.name, rect.x + 24, rect.y + 19, 14, count > 0 ? PALETTE.ink : PALETTE.muted, 'left', true);
      text(`x${count}`, rect.x + rect.width - 8, rect.y + 19, 14, count > 0 ? PALETTE.ink : PALETTE.muted, 'right', true);
    }
    // Harvest basket.
    text('Harvest Basket', px + 10, PANEL.y + 352, 15, PALETTE.ink, 'left', true);
    let row = 0;
    let basketTotal = 0;
    const basketCrops = CROPS.filter((crop) => (state.harvest[crop.id] ?? 0) > 0);
    for (const crop of basketCrops.slice(0, 2)) {
      const count = state.harvest[crop.id];
      const y = PANEL.y + 368 + row * 22;
      context.fillStyle = crop.colour;
      circle(px + 18, y - 4, 5);
      text(`${crop.name} x${count}`, px + 30, y, 14, PALETTE.ink, 'left');
      const value = count * crop.sell;
      basketTotal += value;
      text(`${value}c`, px + PANEL.width - 12, y, 14, PALETTE.ink, 'right');
      row += 1;
    }
    for (const crop of basketCrops.slice(2)) basketTotal += state.harvest[crop.id] * crop.sell;
    if (row === 0) text('Empty — harvest a ripe crop!', px + 10, PANEL.y + 384, 13, PALETTE.muted, 'left');
    else if (basketCrops.length > 2) {
      text(`…and ${basketCrops.length - 2} more kind${basketCrops.length - 2 > 1 ? 's' : ''}`, px + 10, PANEL.y + 412, 12, PALETTE.muted, 'left');
    }
    const sell = sellButtonRect();
    context.fillStyle = basketTotal > 0 ? PALETTE.green : '#c9c2ae';
    roundRect(sell.x, sell.y, sell.width, sell.height, 8);
    context.fill();
    text(basketTotal > 0 ? `Sell All (S) — ${basketTotal} coins` : 'Sell All (S)', sell.x + sell.width / 2, sell.y + 24, 15, '#ffffff', 'center', true);
    // Upgrades.
    text('Upgrades', px + 10, PANEL.y + 462, 15, PALETTE.ink, 'left', true);
    for (let i = 0; i < UPGRADES.length; i += 1) {
      const up = UPGRADES[i];
      const rect = upgradeRect(i);
      const owned = state.upgrades[up.id];
      context.fillStyle = owned ? '#d8ecc8' : state.coins >= up.cost ? PALETTE.panelDark : '#efe8d6';
      roundRect(rect.x, rect.y, rect.width, rect.height, 8);
      context.fill();
      text(owned ? `${up.name} ✓` : `${up.name} — ${up.cost}c`, rect.x + rect.width / 2, rect.y + 17, 13, PALETTE.ink, 'center', true);
      text(up.desc, rect.x + rect.width / 2, rect.y + 33, 11, PALETTE.muted, 'center');
    }
    // Quest.
    const questDef = QUEST_DEFS[state.questIndex] ?? null;
    text('Quest', px + 10, PANEL.y + 560, 15, PALETTE.ink, 'left', true);
    if (questDef) {
      text(questDef.text, px + 10, PANEL.y + 580, 13, PALETTE.ink, 'left');
      const progress = Math.min(1, state.questCount / questDef.target);
      context.fillStyle = '#e5dcc2';
      roundRect(px + 10, PANEL.y + 590, 344, 12, 6);
      context.fill();
      context.fillStyle = PALETTE.green;
      if (progress > 0) {
        roundRect(px + 10, PANEL.y + 590, Math.max(6, 344 * progress), 12, 6);
        context.fill();
      }
      text(`${state.questCount}/${questDef.target}  ·  reward ${questDef.reward}c`, px + 10, PANEL.y + 618, 12, PALETTE.muted, 'left');
    } else {
      text('All quests done — the garden is yours!', px + 10, PANEL.y + 580, 13, PALETTE.ink, 'left');
    }
  }

  function drawToolIcon(id, x, y, color) {
    context.save();
    context.translate(x, y);
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineWidth = 2.5;
    if (id === 'hoe') {
      context.beginPath();
      context.moveTo(-6, 8);
      context.lineTo(6, -8);
      context.stroke();
      context.beginPath();
      context.moveTo(6, -8);
      context.lineTo(12, -2);
      context.lineTo(8, 2);
      context.closePath();
      context.fill();
    } else if (id === 'can') {
      context.beginPath();
      context.moveTo(-8, -2);
      context.lineTo(4, -2);
      context.lineTo(4, 6);
      context.lineTo(-8, 6);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(4, 0);
      context.lineTo(11, -6);
      context.stroke();
      context.fillStyle = PALETTE.blue;
      circle(12, -7, 2);
      circle(9, -2, 2);
      circle(13, -1, 2);
    } else if (id === 'hand') {
      context.beginPath();
      context.arc(0, 0, 7, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffffff';
      circle(-2, -2, 2);
      circle(3, 2, 2);
    } else if (id === 'sickle') {
      context.beginPath();
      context.arc(2, 2, 8, Math.PI * 0.9, Math.PI * 2.1);
      context.stroke();
      context.beginPath();
      context.moveTo(2, 2);
      context.lineTo(-7, 9);
      context.stroke();
    } else {
      context.beginPath();
      context.moveTo(-8, 8);
      context.lineTo(2, -8);
      context.stroke();
      context.beginPath();
      context.moveTo(2, -8);
      context.lineTo(10, -6);
      context.lineTo(8, 0);
      context.lineTo(0, -2);
      context.closePath();
      context.fill();
    }
    context.restore();
  }

  function drawBottomBar(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, BOTTOMBAR.y, 882, BOTTOMBAR.height);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, BOTTOMBAR.y, 882, 3);
    const tool = TOOLS.find((t) => t.id === state.tool);
    const seed = cropById(state.selectedSeed);
    text(`Tool: ${tool ? tool.name : ''} — ${tool ? tool.hint : ''}`, 24, BOTTOMBAR.y + 28, 15, PALETTE.ink, 'left');
    text(seed ? `Seed in hand: ${seed.name} (${state.seeds[seed.id] ?? 0} left)` : 'No seed selected', 24, BOTTOMBAR.y + 52, 14, PALETTE.muted, 'left');
    text(state.message, 24, BOTTOMBAR.y + 78, 14, PALETTE.accentDark, 'left');
    const end = endDayRect();
    context.fillStyle = PALETTE.accent;
    roundRect(end.x, end.y, end.width, end.height, 10);
    context.fill();
    text('End Day (E)', end.x + end.width / 2, end.y + 28, 20, '#ffffff', 'center', true);
    text('grow overnight', end.x + end.width / 2, end.y + 50, 12, '#ffe8d8', 'center');
  }

  function drawWeather(state, time) {
    if (state.weather === 'rainy') {
      context.strokeStyle = 'rgba(110, 155, 200, 0.7)';
      context.lineWidth = 2;
      for (let i = 0; i < 70; i += 1) {
        const x = ((i * 137 + time * 220) % 1300) - 10;
        const y = ((i * 89 + time * 420) % 760) - 20;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x - 7, y + 22);
        context.stroke();
      }
    }
    if (state.weather === 'sunny') {
      context.fillStyle = 'rgba(233, 185, 73, 0.9)';
      circle(60, 110, 22);
      context.strokeStyle = 'rgba(233, 185, 73, 0.7)';
      context.lineWidth = 3;
      for (let a = 0; a < 8; a += 1) {
        const ang = (a / 8) * Math.PI * 2 + time * 0.1;
        context.beginPath();
        context.moveTo(60 + Math.cos(ang) * 28, 110 + Math.sin(ang) * 28);
        context.lineTo(60 + Math.cos(ang) * 36, 110 + Math.sin(ang) * 36);
        context.stroke();
      }
    }
    if (state.weather === 'cloudy' || state.weather === 'rainy') {
      context.fillStyle = 'rgba(255,255,255,0.75)';
      const cx = 200 + ((time * 12) % 900);
      ellipse(cx, 100, 46, 16);
      ellipse(cx + 30, 94, 34, 14);
      ellipse(700 + ((time * 8 + 300) % 500), 88, 40, 14);
    }
  }

  function drawCursorTool(state, mouse) {
    if (!mouse.inside || state.ui.shop || state.ui.help) return;
    const tool = state.tool;
    if (tool === 'can') {
      context.save();
      context.translate(mouse.x, mouse.y);
      context.scale(1.7, 1.7);
      context.strokeStyle = PALETTE.ink;
      context.fillStyle = PALETTE.blue;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(-10, -4);
      context.lineTo(6, -4);
      context.lineTo(6, 8);
      context.lineTo(-10, 8);
      context.closePath();
      context.fill();
      context.strokeStyle = PALETTE.blue;
      for (const [dx, dy] of [[10, 10], [14, 16], [8, 20]]) {
        circle(dx, dy, 2);
      }
      context.restore();
    } else {
      drawToolIcon(tool, mouse.x, mouse.y, PALETTE.ink);
    }
  }

  function drawShopModal(state) {
    context.fillStyle = 'rgba(20, 30, 18, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(220, 72, 840, 576, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(220, 72, 840, 576, 14);
    context.stroke();
    text('Seed Shop', 640, 122, 32, PALETTE.ink, 'center', true);
    text(`Coins: ${state.coins}  ·  click Buy to take a packet — it becomes your selected seed`, 640, 150, 15, PALETTE.muted, 'center');
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 260 + col * 400;
      const y = 180 + row * 84;
      context.fillStyle = '#ffffff';
      roundRect(x, y, 380, 72, 10);
      context.fill();
      context.strokeStyle = PALETTE.panelEdge;
      roundRect(x, y, 380, 72, 10);
      context.stroke();
      drawCrop(crop, 4, x + 40, y + 56, 44, 0, false);
      text(crop.name, x + 76, y + 24, 18, PALETTE.ink, 'left', true);
      text(`Grows in ${crop.days} days · yields ${crop.yield}`, x + 76, y + 44, 13, PALETTE.muted, 'left');
      text(`Sells ${crop.sell}c · loves ${crop.seasons.join(', ')}`, x + 76, y + 62, 12, PALETTE.green, 'left');
      const buy = shopBuyRect(i);
      context.fillStyle = state.coins >= crop.seed ? PALETTE.green : '#c9c2ae';
      roundRect(buy.x, buy.y, buy.width, buy.height, 8);
      context.fill();
      text(`Buy ${crop.seed}c`, buy.x + buy.width / 2, buy.y + 23, 15, '#ffffff', 'center', true);
    }
    const close = modalCloseRect();
    context.fillStyle = PALETTE.accent;
    roundRect(close.x, close.y, close.width, close.height, 8);
    context.fill();
    text('Close (B)', close.x + close.width / 2, close.y + 27, 15, '#ffffff', 'center', true);
  }

  function drawHelpModal() {
    context.fillStyle = 'rgba(20, 30, 18, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(340, 120, 600, 480, 14);
    context.fill();
    text('How to play Sunnypatch Garden', 640, 176, 28, PALETTE.ink, 'center', true);
    const lines = [
      '1. Till a grass plot with the Hoe (1).',
      '2. Pick a seed in the Seed Pouch, click the plot to plant.',
      '3. Water it with the Watering Can (2) — dry soil barely grows.',
      '4. Pull weeds and shoo pests with the Hand (3).',
      '5. Harvest ripe crops with the Sickle (4), sell them with Sell All (S).',
      '6. End the Day (E) to grow everything overnight.',
      '7. Buy seeds and upgrades in the Seed Shop (B).',
      '8. Mind the seasons: each crop loves some and sulks in others.',
      '9. Rain waters the whole garden for free. Refill the can (R).',
      '',
      'Keys: 1-5 tools · E end day · B shop · S sell · R refill · M mute',
    ];
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], 640, 216 + i * 30, 16, PALETTE.ink, 'center');
    }
    const close = modalCloseRect();
    context.fillStyle = PALETTE.accent;
    roundRect(close.x, close.y, close.width, close.height, 8);
    context.fill();
    text('Close (H)', close.x + close.width / 2, close.y + 27, 15, '#ffffff', 'center', true);
  }

  function drawSummaryModal(state) {
    const summary = state.summary;
    if (!summary) return;
    context.fillStyle = 'rgba(20, 30, 18, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(340, 110, 600, 500, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(340, 110, 600, 500, 14);
    context.stroke();
    text(`Day ${summary.day} — ${summary.season} — is done`, 640, 168, 30, PALETTE.ink, 'center', true);
    const lines = [];
    if (summary.ripened.length > 0) lines.push(`Ripe and ready: ${summary.ripened.join(', ')}`);
    else lines.push('Nothing ripened today — keep watering!');
    lines.push(`Total harvested so far: ${summary.harvested} crops`);
    lines.push(`Coins in the purse: ${summary.coins}`);
    lines.push(`Tomorrow: ${weatherById(summary.weather).name} — ${summary.weather === 'rainy' ? 'free watering for every plot!' : summary.weather === 'sunny' ? 'the soil will dry fast, water early.' : 'a gentle day for the garden.'}`);
    for (const note of summary.notes) lines.push(note);
    lines.push('');
    lines.push('A new day dawns in Sunnypatch Garden.');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], 640, 220 + i * 34, 17, i === 0 ? PALETTE.green : PALETTE.ink, 'center', i === 0);
    }
    const close = summaryCloseRect();
    context.fillStyle = PALETTE.accent;
    roundRect(close.x, close.y, close.width, close.height, 10);
    context.fill();
    text('Start the new day (Space)', close.x + close.width / 2, close.y + 31, 16, '#ffffff', 'center', true);
  }

  function drawTitle(state, best) {
    context.fillStyle = 'rgba(20, 30, 18, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(340, 150, 600, 420, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(340, 150, 600, 420, 16);
    context.stroke();
    leaf(560, 210, 16, -0.5, '#4e9a3d');
    leaf(580, 204, 13, 0.7, '#6db04a');
    text('Sunnypatch Garden', 640, 258, 44, PALETTE.ink, 'center', true);
    text('Till, plant, water, harvest — through four seasons.', 640, 298, 18, PALETTE.muted, 'center');
    text('Ten crops, each with its own season and payday.', 640, 328, 16, PALETTE.ink, 'center');
    text('Rain waters for free. Pests and weeds want a share too.', 640, 356, 16, PALETTE.ink, 'center');
    text('Press Space or click to start', 640, 420, 22, PALETTE.accentDark, 'center', true);
    text('1-5 tools · E end day · B seed shop · S sell · H help', 640, 452, 15, PALETTE.muted, 'center');
    if (best > 0) text(`Best season earnings: ${best} coins`, 640, 500, 16, PALETTE.green, 'center', true);
  }

  const QUEST_DEFS = [
    { text: 'First Sprouts: plant 4 crops', target: 4, reward: 15 },
    { text: 'Water Works: water 6 plots', target: 6, reward: 15 },
    { text: 'First Harvest: gather 5 crops', target: 5, reward: 20 },
    { text: 'Market Day: earn 60 coins selling', target: 60, reward: 25 },
    { text: 'Season Master: harvest 3 kinds in one season', target: 3, reward: 30 },
    { text: 'Bountiful: gather 12 crops', target: 12, reward: 40 },
  ];

  /** Paint one frame: the field, the HUD, the panels and any open modal. */
  function draw(state, screen, best, time, mouse) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    const seasonSky = { Spring: PALETTE.sky, Summer: PALETTE.skySummer, Autumn: PALETTE.skyAutumn, Winter: PALETTE.skyWinter }[state.season] ?? PALETTE.sky;
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    // The lawn behind everything.
    context.fillStyle = seasonSky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, TOPBAR.height, FIELD.width, FIELD.height - TOPBAR.height);
    drawWeather(state, time);
    // A picket fence around the beds.
    context.fillStyle = '#f3e6c8';
    context.fillRect(8, 70, 884, 6);
    context.fillRect(8, 606, 884, 6);
    for (let x = 8; x <= 884; x += 44) {
      context.fillRect(x, 64, 8, 18);
      context.fillRect(x, 600, 8, 18);
    }
    let hoveredPlot = -1;
    if (mouse && mouse.inside && !state.ui.shop && !state.ui.help) {
      for (let i = 0; i < PLOT_COUNT; i += 1) {
        if (pointIn(plotRect(i), mouse.x, mouse.y)) {
          hoveredPlot = i;
          break;
        }
      }
    }
    for (let i = 0; i < PLOT_COUNT; i += 1) drawPlot(state.plots[i], i, time, i === hoveredPlot);
    drawTopBar(state);
    drawRightPanel(state, time);
    drawBottomBar(state);
    drawCursorTool(state, mouse);
    if (state.ui.shop) drawShopModal(state);
    else if (state.ui.help) drawHelpModal();
    else if (state.summary) drawSummaryModal(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
