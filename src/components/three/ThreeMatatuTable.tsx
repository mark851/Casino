import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SUIT_LABELS, SUIT_SYMBOLS } from '../../shared/matatuRules';
import {
  createStudioRig,
  fitCameraFovForAspect,
  scheduleSoftwareGlFrame,
  type CameraPresetKey,
} from './studioScene';
import { FullscreenToggleButton } from '../FullscreenToggleButton';
import type { CardDeckVariant } from '../PlayingCard';
import type {
  PlayingCard as PlayingCardType,
  SanitizedGameState,
  SanitizedSeatState,
  Suit,
} from '../../shared/types';

interface ThreeMatatuTableProps {
  gameState: SanitizedGameState;
  viewerUid: string;
  isYourTurn: boolean;
  playableCardIds: Set<string>;
  variant?: CardDeckVariant;
  onCardClick: (card: PlayingCardType) => void;
  onDrawCard: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

const _vCamPos = new THREE.Vector3();
const _vTarget = new THREE.Vector3();

function traceSuitShape(ctx: CanvasRenderingContext2D, suit: Suit, size: number) {
  const s = size / 10;
  ctx.beginPath();
  if (suit === 'spades') {
    ctx.moveTo(0, -8.8 * s);
    ctx.bezierCurveTo(-3.8 * s, -4.4 * s, -7.8 * s, -1.3 * s, -7.8 * s, 2.4 * s);
    ctx.bezierCurveTo(-7.8 * s, 5.2 * s, -5.5 * s, 6.8 * s, -3.1 * s, 6.8 * s);
    ctx.bezierCurveTo(-1.7 * s, 6.8 * s, -0.7 * s, 6.1 * s, -0.3 * s, 5.2 * s);
    ctx.lineTo(-2.3 * s, 8.8 * s);
    ctx.lineTo(2.3 * s, 8.8 * s);
    ctx.lineTo(0.3 * s, 5.2 * s);
    ctx.bezierCurveTo(0.7 * s, 6.1 * s, 1.7 * s, 6.8 * s, 3.1 * s, 6.8 * s);
    ctx.bezierCurveTo(5.5 * s, 6.8 * s, 7.8 * s, 5.2 * s, 7.8 * s, 2.4 * s);
    ctx.bezierCurveTo(7.8 * s, -1.3 * s, 3.8 * s, -4.4 * s, 0, -8.8 * s);
  } else if (suit === 'hearts') {
    ctx.moveTo(0, 8.2 * s);
    ctx.bezierCurveTo(-0.4 * s, 7.8 * s, -8.2 * s, 2.2 * s, -8.2 * s, -2.6 * s);
    ctx.bezierCurveTo(-8.2 * s, -5.8 * s, -5.6 * s, -8.0 * s, -2.7 * s, -8.0 * s);
    ctx.bezierCurveTo(-1.1 * s, -8.0 * s, -0.2 * s, -7.0 * s, 0, -5.6 * s);
    ctx.bezierCurveTo(0.2 * s, -7.0 * s, 1.1 * s, -8.0 * s, 2.7 * s, -8.0 * s);
    ctx.bezierCurveTo(5.6 * s, -8.0 * s, 8.2 * s, -5.8 * s, 8.2 * s, -2.6 * s);
    ctx.bezierCurveTo(8.2 * s, 2.2 * s, 0.4 * s, 7.8 * s, 0, 8.2 * s);
  } else if (suit === 'diamonds') {
    ctx.moveTo(0, -9.0 * s);
    ctx.lineTo(6.9 * s, 0);
    ctx.lineTo(0, 9.0 * s);
    ctx.lineTo(-6.9 * s, 0);
  } else {
    ctx.moveTo(0, -8.5 * s);
    ctx.bezierCurveTo(-2.3 * s, -8.5 * s, -4.0 * s, -6.7 * s, -4.0 * s, -4.5 * s);
    ctx.bezierCurveTo(-4.0 * s, -3.2 * s, -3.4 * s, -2.1 * s, -2.4 * s, -1.4 * s);
    ctx.bezierCurveTo(-4.8 * s, -1.7 * s, -7.6 * s, -0.2 * s, -7.6 * s, 2.5 * s);
    ctx.bezierCurveTo(-7.6 * s, 4.9 * s, -5.6 * s, 6.6 * s, -3.3 * s, 6.6 * s);
    ctx.bezierCurveTo(-1.8 * s, 6.6 * s, -0.7 * s, 5.7 * s, -0.3 * s, 4.6 * s);
    ctx.lineTo(-2.1 * s, 8.6 * s);
    ctx.lineTo(2.1 * s, 8.6 * s);
    ctx.lineTo(0.3 * s, 4.6 * s);
    ctx.bezierCurveTo(0.7 * s, 5.7 * s, 1.8 * s, 6.6 * s, 3.3 * s, 6.6 * s);
    ctx.bezierCurveTo(5.6 * s, 6.6 * s, 7.6 * s, 4.9 * s, 7.6 * s, 2.5 * s);
    ctx.bezierCurveTo(7.6 * s, -0.2 * s, 4.8 * s, -1.7 * s, 2.4 * s, -1.4 * s);
    ctx.bezierCurveTo(3.4 * s, -2.1 * s, 4.0 * s, -3.2 * s, 4.0 * s, -4.5 * s);
    ctx.bezierCurveTo(4.0 * s, -6.7 * s, 2.3 * s, -8.5 * s, 0, -8.5 * s);
  }
  ctx.closePath();
}

function drawSuitVector(
  ctx: CanvasRenderingContext2D,
  suit: Suit,
  x: number,
  y: number,
  size: number,
  options: {
    fill: string | CanvasGradient;
    stroke?: string;
    lineWidth?: number;
    invert?: boolean;
  }
) {
  ctx.save();
  ctx.translate(x, y);
  if (options.invert) ctx.rotate(Math.PI);
  traceSuitShape(ctx, suit, size);
  ctx.fillStyle = options.fill;
  ctx.fill();
  if (options.stroke && options.lineWidth) {
    traceSuitShape(ctx, suit, size);
    ctx.strokeStyle = options.stroke;
    ctx.lineWidth = options.lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function configureTexture(tex: THREE.CanvasTexture, maxAnisotropy: number): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAnisotropy || 1;
  return tex;
}

function createRoundWalnutTableTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 1536;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const cx = S / 2;
  const cy = S / 2;

  // Base warm tavern walnut surface
  ctx.fillStyle = '#6A2E0E';
  ctx.fillRect(0, 0, S, S);

  // Horizontal tavern walnut planks across round tabletop
  const plankCount = 12;
  const plankH = S / plankCount;
  const tones = ['#773411', '#6D2E0D', '#7F3913', '#662A0B', '#73310E', '#6A2C0C'];
  for (let p = 0; p < plankCount; p += 1) {
    const py = p * plankH;
    const baseHex = tones[p % tones.length];
    const grad = ctx.createLinearGradient(0, py, 0, py + plankH);
    grad.addColorStop(0, '#511F06');
    grad.addColorStop(0.08, baseHex);
    grad.addColorStop(0.55, '#863F18');
    grad.addColorStop(0.92, baseHex);
    grad.addColorStop(1, '#4C1C05');
    ctx.fillStyle = grad;
    ctx.fillRect(0, py, S, plankH + 1);

    // Horizontal dark/warm oak grain fibers
    for (let g = 0; g < 18; g += 1) {
      const gy = py + 6 + ((g * 17 + p * 11) % Math.max(12, Math.floor(plankH - 12)));
      const wobble = ((g + p) % 5) * 4 - 8;
      ctx.strokeStyle =
        g % 3 === 0 ? 'rgba(42, 14, 3, 0.24)' : 'rgba(218, 128, 62, 0.11)';
      ctx.lineWidth = g % 4 === 0 ? 2.1 : 1.1;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        S * 0.33,
        gy + wobble,
        S * 0.67,
        gy - wobble,
        S,
        gy + wobble * 0.5
      );
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(34, 11, 2, 0.42)';
    ctx.fillRect(0, py, S, 2.5);
    ctx.fillStyle = 'rgba(230, 148, 84, 0.10)';
    ctx.fillRect(0, py + 2.5, S, 1.5);
  }

  // Soft warm tavern center glow & darker perimeter vignette
  const vignette = ctx.createRadialGradient(cx, cy - 60, S * 0.08, cx, cy, S * 0.52);
  vignette.addColorStop(0, 'rgba(220, 128, 52, 0.16)');
  vignette.addColorStop(0.65, 'rgba(60, 22, 5, 0.05)');
  vignette.addColorStop(1, 'rgba(28, 10, 2, 0.48)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, S, S);

  // Carved concentric bevel groove near rim matching reference round table
  ctx.strokeStyle = 'rgba(26, 9, 2, 0.78)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.435, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(216, 134, 68, 0.24)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.431, 0, Math.PI * 2);
  ctx.stroke();

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

function createTavernFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1E0E06';
  ctx.fillRect(0, 0, S, S);

  const plankW = S / 10;
  for (let i = 0; i < 10; i += 1) {
    const px = i * plankW;
    ctx.fillStyle = i % 2 === 0 ? '#271308' : '#210F06';
    ctx.fillRect(px, 0, plankW - 2, S);
    ctx.fillStyle = 'rgba(10, 4, 1, 0.55)';
    ctx.fillRect(px + plankW - 2, 0, 2, S);

    ctx.strokeStyle = 'rgba(140, 72, 24, 0.10)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g += 1) {
      const gx = px + 10 + ((g * 19) % (plankW - 20));
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + ((g % 2) * 8 - 4), S);
      ctx.stroke();
    }
  }

  // Cozy dark vignette around room edges
  const grad = ctx.createRadialGradient(S / 2, S / 2, S * 0.15, S / 2, S / 2, S * 0.6);
  grad.addColorStop(0, 'rgba(180, 92, 28, 0.14)');
  grad.addColorStop(1, 'rgba(8, 3, 1, 0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

function createClassicCardFaceTexture(
  card: PlayingCardType,
  maxAnisotropy: number,
  playableHighlight: boolean
): THREE.CanvasTexture {
  const w = 768;
  const h = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const inkColor = isRed ? '#D61C1C' : '#111317';

  ctx.fillStyle = '#FBFBF9';
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 46);
  ctx.fill();

  ctx.lineWidth = playableHighlight ? 24 : 10;
  ctx.strokeStyle = playableHighlight ? '#16A34A' : '#CFCAC2';
  ctx.beginPath();
  ctx.roundRect(10, 10, w - 20, h - 20, 40);
  ctx.stroke();

  if (card.rank === 'JOKER') {
    const goldColor = '#D97706';
    const cx = w / 2;
    const cy = h / 2 - 30;

    // Top-left & bottom-right JKR + ★ corners
    const drawCorner = () => {
      ctx.fillStyle = inkColor;
      ctx.font = 'bold 84px "Trebuchet MS", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('JKR', 0, 0);
      ctx.fillStyle = goldColor;
      ctx.font = 'bold 64px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('★', 0, 92);
    };
    ctx.save();
    ctx.translate(92, 42);
    drawCorner();
    ctx.restore();

    ctx.save();
    ctx.translate(w - 92, h - 42);
    ctx.rotate(Math.PI);
    drawCorner();
    ctx.restore();

    // Center Royal Jester Hat + Crown Band + Badge
    const hatGrad = ctx.createLinearGradient(cx, cy - 170, cx, cy + 120);
    hatGrad.addColorStop(0, goldColor);
    hatGrad.addColorStop(0.55, inkColor);
    hatGrad.addColorStop(1, inkColor);

    ctx.fillStyle = hatGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 150, cy + 60);
    ctx.bezierCurveTo(cx - 175, cy - 120, cx - 75, cy - 165, cx, cy - 45);
    ctx.bezierCurveTo(cx - 10, cy - 190, cx + 10, cy - 190, cx, cy - 45);
    ctx.bezierCurveTo(cx + 75, cy - 165, cx + 175, cy - 120, cx + 150, cy + 60);
    ctx.closePath();
    ctx.fill();

    // Jester bells
    [
      [cx - 154, cy - 92],
      [cx, cy - 172],
      [cx + 154, cy - 92],
    ].forEach(([bx, by]) => {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(bx, by, 24, 0, Math.PI * 2);
      ctx.fill();
    });

    // Collar bar
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.roundRect(cx - 155, cy + 62, 310, 42, 16);
    ctx.fill();

    // Bold JOKER +5 title
    ctx.fillStyle = inkColor;
    ctx.font = 'bold 104px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('JOKER', cx, cy + 132);

    ctx.fillStyle = goldColor;
    ctx.font = 'bold 52px "Trebuchet MS", Arial, sans-serif';
    ctx.fillText('WILD · +5', cx, cy + 250);

    return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
  }

  // Top-left corner rank + pip
  ctx.fillStyle = inkColor;
  ctx.font = 'bold 138px "Trebuchet MS", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.save();
  ctx.translate(96, 40);
  if (card.rank === '10') ctx.scale(0.76, 1);
  ctx.fillText(card.rank, 0, 0);
  ctx.restore();
  drawSuitVector(ctx, card.suit, 96, 214, 44, { fill: inkColor });

  // Bottom-right inverted corner
  ctx.save();
  ctx.translate(w - 96, h - 40);
  ctx.rotate(Math.PI);
  ctx.fillStyle = inkColor;
  ctx.font = 'bold 138px "Trebuchet MS", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.save();
  if (card.rank === '10') ctx.scale(0.76, 1);
  ctx.fillText(card.rank, 0, 0);
  ctx.restore();
  drawSuitVector(ctx, card.suit, 0, 174, 44, { fill: inkColor });
  ctx.restore();

  // Single large crisp center suit emblem matching the Q♥ / 3♦ / 4♠ cards in reference
  const centerGrad = ctx.createLinearGradient(w / 2, h / 2 - 175, w / 2, h / 2 + 175);
  if (isRed) {
    centerGrad.addColorStop(0, '#F02424');
    centerGrad.addColorStop(0.55, '#D11414');
    centerGrad.addColorStop(1, '#9E0B0B');
  } else {
    centerGrad.addColorStop(0, '#22262E');
    centerGrad.addColorStop(0.6, '#101216');
    centerGrad.addColorStop(1, '#040507');
  }

  drawSuitVector(ctx, card.suit, w / 2, h / 2, 178, {
    fill: centerGrad,
  });

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

function createRoyalMandalaBackTexture(
  maxAnisotropy: number,
  deckCountLabel?: number
): THREE.CanvasTexture {
  const w = 768;
  const h = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // White crisp outer border frame
  ctx.fillStyle = '#F7F4EE';
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 42);
  ctx.fill();

  ctx.strokeStyle = '#B8B0A2';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(4, 4, w - 8, h - 8, 40);
  ctx.stroke();

  // Deep royal navy field inside border
  const pad = 34;
  const iw = w - pad * 2;
  const ih = h - pad * 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, iw, ih, 24);
  ctx.clip();

  const navyBg = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 620);
  navyBg.addColorStop(0, '#1B3A70');
  navyBg.addColorStop(0.55, '#122854');
  navyBg.addColorStop(1, '#0B1938');
  ctx.fillStyle = navyBg;
  ctx.fillRect(pad, pad, iw, ih);

  // Concentric ornate gold, crimson & ivory sunburst petals matching reference deck
  const cx = w / 2;
  const cy = h / 2;
  const petalRings = [
    { r: 440, count: 16, fill: '#B83024', stroke: '#E5B454', width: 5 },
    { r: 350, count: 16, fill: '#1B407D', stroke: '#F0C566', width: 4.5 },
    { r: 265, count: 12, fill: '#C88D2A', stroke: '#102247', width: 4 },
    { r: 190, count: 12, fill: '#A8261D', stroke: '#F6D379', width: 4 },
    { r: 125, count: 10, fill: '#152F60', stroke: '#F6D379', width: 4 },
  ];

  petalRings.forEach((ring, rIdx) => {
    for (let i = 0; i < ring.count; i += 1) {
      const ang = (i * Math.PI * 2) / ring.count + (rIdx % 2 === 0 ? 0 : Math.PI / ring.count);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(ring.r * 0.24, ring.r * 0.48, 0, ring.r);
      ctx.quadraticCurveTo(-ring.r * 0.24, ring.r * 0.48, 0, 0);
      ctx.closePath();
      ctx.fillStyle = ring.fill;
      ctx.fill();
      ctx.strokeStyle = ring.stroke;
      ctx.lineWidth = ring.width;
      ctx.stroke();
      ctx.restore();
    }
  });

  // Outer gold inner border filigree
  ctx.strokeStyle = '#EAB958';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(pad + 12, pad + 12, iw - 24, ih - 24, 18);
  ctx.stroke();

  // Center golden medallion with dark spade/crest
  ctx.fillStyle = '#0F1A32';
  ctx.strokeStyle = '#F6D379';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 82, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawSuitVector(ctx, 'spades', cx, cy, 42, { fill: '#EAB958' });
  ctx.restore();

  // Optional deck count badge near bottom center matching "24" pill on reference deck
  if (typeof deckCountLabel === 'number') {
    const bw = 240;
    const bh = 128;
    const bx = w / 2 - bw / 2;
    const by = h - 220;
    ctx.fillStyle = 'rgba(20, 18, 22, 0.92)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 26);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 78px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(deckCountLabel), w / 2, by + bh / 2 + 2);
  }

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function createUsaFlagCardBackTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 768;
  const h = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 40);
  ctx.fill();

  const pad = 22;
  const fw = w - pad * 2;
  const fh = h - pad * 2;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, fw, fh, 26);
  ctx.clip();

  const stripeH = fh / 13;
  for (let s = 0; s < 13; s += 1) {
    ctx.fillStyle = s % 2 === 0 ? '#B22234' : '#FFFFFF';
    ctx.fillRect(pad, pad + s * stripeH, fw, stripeH + 1);
  }

  const cantonW = fw * 0.48;
  const cantonH = stripeH * 7;
  ctx.fillStyle = '#0A3161';
  ctx.fillRect(pad, pad, cantonW, cantonH);

  ctx.fillStyle = '#FFFFFF';
  const rows = 9;
  for (let r = 0; r < rows; r += 1) {
    const isEven = r % 2 === 0;
    const cols = isEven ? 6 : 5;
    const cy = pad + ((r + 0.85) * cantonH) / (rows + 0.7);
    for (let c = 0; c < cols; c += 1) {
      const cx =
        pad + ((isEven ? c + 0.75 : c + 1.25) * cantonW) / 6.5;
      drawFivePointStar(ctx, cx, cy, 17, 7);
    }
  }
  ctx.restore();

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

function createMatchSuitMedallionTexture(
  maxAnisotropy: number,
  activeSuit: Suit
): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  const cx = S / 2;
  const cy = S / 2;

  // Dark circular obsidian coin disc matching "Match" icon in reference image
  const bg = ctx.createRadialGradient(cx, cy - 30, 20, cx, cy, S * 0.48);
  bg.addColorStop(0, '#23222A');
  bg.addColorStop(0.85, '#131218');
  bg.addColorStop(1, '#09090C');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.47, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 10;
  ctx.stroke();

  const isRed = activeSuit === 'hearts' || activeSuit === 'diamonds';
  const pipGrad = ctx.createLinearGradient(cx, cy - 110, cx, cy + 110);
  if (isRed) {
    pipGrad.addColorStop(0, '#F43F5E');
    pipGrad.addColorStop(0.55, '#E11D48');
    pipGrad.addColorStop(1, '#9F1239');
  } else {
    pipGrad.addColorStop(0, '#F8FAFC');
    pipGrad.addColorStop(0.65, '#CBD5E1');
    pipGrad.addColorStop(1, '#94A3B8');
  }

  drawSuitVector(ctx, activeSuit, cx, cy, 140, {
    fill: pipGrad,
  });

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

function createMatchLabelPillTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(18, 17, 22, 0.94)';
  ctx.beginPath();
  ctx.roundRect(10, 14, w - 20, h - 28, 46);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#E5E7EB';
  ctx.font = 'bold 88px "Trebuchet MS", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Match', w / 2, h / 2 + 2);

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

type OpponentSlot = 'left' | 'top' | 'right';

function mapOpponentsToSlots(
  opponents: SanitizedSeatState[]
): Array<{ seat: SanitizedSeatState; slot: OpponentSlot }> {
  if (opponents.length === 0) return [];
  if (opponents.length === 1) {
    return [{ seat: opponents[0], slot: 'top' }];
  }
  if (opponents.length === 2) {
    return [
      { seat: opponents[0], slot: 'left' },
      { seat: opponents[1], slot: 'right' },
    ];
  }
  return [
    { seat: opponents[0], slot: 'left' },
    { seat: opponents[1], slot: 'top' },
    { seat: opponents[2], slot: 'right' },
  ];
}

function getSeatInitials(name: string): string {
  const parts = (name || 'P').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export const ThreeMatatuTable: React.FC<ThreeMatatuTableProps> = ({
  gameState,
  viewerUid,
  isYourTurn,
  playableCardIds,
  variant = 'royale',
  onCardClick,
  onDrawCard,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onCardClickRef = useRef(onCardClick);
  onCardClickRef.current = onCardClick;
  const onDrawCardRef = useRef(onDrawCard);
  onDrawCardRef.current = onDrawCard;

  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey>('default');
  const [webglError, setWebglError] = useState(false);

  const sceneSyncRef = useRef<(() => void) | null>(null);
  const camTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(0, 8.6, 5.2),
    target: new THREE.Vector3(0, 0.04, 0.18),
  });

  const latestPropsRef = useRef({
    gameState,
    viewerUid,
    isYourTurn,
    playableCardIds,
    variant,
  });
  latestPropsRef.current = {
    gameState,
    viewerUid,
    isYourTurn,
    playableCardIds,
    variant,
  };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let rig: ReturnType<typeof createStudioRig>;
    try {
      rig = createStudioRig(el, {
        backgroundHex: 0x1b0d05,
        fogHex: 0x1b0d05,
        fogDensity: 0.014,
        fov: 44,
        minAspect: 1.4,
        shadowBounds: 10,
        initialCamera: [0, 8.6, 5.2],
        initialTarget: [0, 0.04, 0.18],
        minDistance: 5.5,
        maxDistance: 17,
        roomTheme: 'matatu',
        antiGlareBoard: true,
        toneMappingExposure: 0.88,
        hemiIntensity: 0.62,
        keyIntensity: 0.34,
        rimIntensity: 0.14,
        environmentIntensity: 0.1,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const { scene, camera, renderer, controls, isSoftwareGl, trackGeometry, trackMaterial, trackTexture } =
      rig;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // 1. Cozy Dark Tavern Floor & Subtle Background Tavern Stools
    const tavernFloorTex = trackTexture(createTavernFloorTexture(maxAniso));
    const tavernFloor = new THREE.Mesh(
      trackGeometry(new THREE.PlaneGeometry(46, 46)),
      trackMaterial(
        new THREE.MeshStandardMaterial({
          map: tavernFloorTex,
          roughness: 0.94,
          metalness: 0.0,
          envMapIntensity: 0.02,
        })
      )
    );
    tavernFloor.rotation.x = -Math.PI / 2;
    tavernFloor.position.y = -0.82;
    tavernFloor.receiveShadow = true;
    scene.add(tavernFloor);

    // Ambient tavern corner table / stools silhouettes
    const stoolTopGeo = trackGeometry(new THREE.CylinderGeometry(0.9, 0.85, 0.16, 28));
    const stoolWoodMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x3b1a09,
        roughness: 0.88,
        metalness: 0.04,
      })
    );
    const stoolPositions: Array<[number, number]> = [
      [-6.8, -4.6],
      [6.8, -4.6],
      [-7.2, 4.2],
      [7.2, 4.2],
    ];
    stoolPositions.forEach(([sx, sz]) => {
      const stool = new THREE.Mesh(stoolTopGeo, stoolWoodMat);
      stool.position.set(sx, -0.52, sz);
      stool.receiveShadow = true;
      scene.add(stool);
    });

    // 2. Round Dark-Walnut Wooden Tabletop + Carved Outer Rim
    const roundTableTex = trackTexture(createRoundWalnutTableTexture(maxAniso));
    const walnutSideMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x4b1d07,
        roughness: 0.82,
        metalness: 0.04,
        envMapIntensity: 0.05,
      })
    );
    const walnutTopMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: roundTableTex,
        roughness: 0.82,
        metalness: 0.02,
        envMapIntensity: 0.06,
      })
    );

    const tableCylinder = new THREE.Mesh(
      trackGeometry(new THREE.CylinderGeometry(5.15, 5.05, 0.36, 72)),
      [walnutSideMat, walnutTopMat, walnutSideMat]
    );
    tableCylinder.position.set(0, -0.18, 0);
    tableCylinder.receiveShadow = true;
    tableCylinder.castShadow = true;
    scene.add(tableCylinder);

    const outerBevelRim = new THREE.Mesh(
      trackGeometry(new THREE.TorusGeometry(5.08, 0.21, 18, 72)),
      trackMaterial(
        new THREE.MeshStandardMaterial({
          color: 0x5c260a,
          roughness: 0.78,
          metalness: 0.04,
          envMapIntensity: 0.06,
        })
      )
    );
    outerBevelRim.rotation.x = Math.PI / 2;
    outerBevelRim.position.set(0, 0.0, 0);
    outerBevelRim.castShadow = true;
    outerBevelRim.receiveShadow = true;
    scene.add(outerBevelRim);

    // 3. "Match" Suit Medallion & Pill to the Right of Draw Deck
    let currentSuitShown: Suit = latestPropsRef.current.gameState.activeSuit || 'hearts';
    const matchSuitMat = trackMaterial(
      new THREE.MeshBasicMaterial({
        map: trackTexture(createMatchSuitMedallionTexture(maxAniso, currentSuitShown)),
        transparent: true,
      })
    );
    const matchCircleDisc = new THREE.Mesh(
      trackGeometry(new THREE.CircleGeometry(0.62, 48)),
      matchSuitMat
    );
    matchCircleDisc.rotation.x = -Math.PI / 2;
    matchCircleDisc.position.set(2.38, 0.018, -0.25);
    scene.add(matchCircleDisc);

    const matchLabelMat = trackMaterial(
      new THREE.MeshBasicMaterial({
        map: trackTexture(createMatchLabelPillTexture(maxAniso)),
        transparent: true,
      })
    );
    const matchLabelPlane = new THREE.Mesh(
      trackGeometry(new THREE.PlaneGeometry(1.12, 0.42)),
      matchLabelMat
    );
    matchLabelPlane.rotation.x = -Math.PI / 2;
    matchLabelPlane.position.set(2.38, 0.018, 0.62);
    scene.add(matchLabelPlane);

    // 4. Card Materials & Geometry
    const isBlitzMode = variant === 'blitz';
    const cardGeo = trackGeometry(new THREE.BoxGeometry(1.08, 0.022, 1.48));
    const royalMandalaTex = trackTexture(createRoyalMandalaBackTexture(maxAniso));
    const usaFlagBackTex = trackTexture(createUsaFlagCardBackTexture(maxAniso));

    const royalMandalaMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: royalMandalaTex,
        roughness: 0.88,
        metalness: 0.0,
        envMapIntensity: 0.02,
      })
    );
    const usaFlagBackMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: usaFlagBackTex,
        roughness: 0.88,
        metalness: 0.0,
        envMapIntensity: 0.02,
      })
    );

    const cardEdgeMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xeae5dc,
        roughness: 0.9,
        metalness: 0.0,
      })
    );

    const deckBadgeBackCache = new Map<number, THREE.MeshStandardMaterial>();
    const getDeckTopMaterial = (count: number) => {
      let mat = deckBadgeBackCache.get(count);
      if (!mat) {
        const tex = trackTexture(createRoyalMandalaBackTexture(maxAniso, count));
        mat = trackMaterial(
          new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.88,
            metalness: 0.0,
            envMapIntensity: 0.02,
          })
        );
        deckBadgeBackCache.set(count, mat);
      }
      return mat;
    };

    const cardFaceCache = new Map<string, THREE.MeshStandardMaterial>();
    const getCardFaceMaterial = (card: PlayingCardType, highlight: boolean) => {
      const key = `${card.rank}_${card.suit}_${highlight ? 'hi' : 'std'}`;
      let mat = cardFaceCache.get(key);
      if (!mat) {
        const tex = trackTexture(createClassicCardFaceTexture(card, maxAniso, highlight));
        mat = trackMaterial(
          new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.9,
            metalness: 0.0,
            envMapIntensity: 0.02,
            emissive: highlight ? new THREE.Color(0x0b3b18) : new THREE.Color(0x000000),
            emissiveIntensity: highlight ? 0.08 : 0,
          })
        );
        cardFaceCache.set(key, mat);
      }
      return mat;
    };

    const oppCardBackMat = isBlitzMode ? usaFlagBackMat : royalMandalaMat;

    const dynamicCardsGroup = new THREE.Group();
    scene.add(dynamicCardsGroup);
    const clickableObjects: THREE.Object3D[] = [];

    const syncTable = () => {
      const { gameState: gs, viewerUid: uid, isYourTurn: yourTurn, playableCardIds: playableIds } =
        latestPropsRef.current;

      dynamicCardsGroup.clear();
      clickableObjects.length = 0;

      // Update circular Match active suit medallion when activeSuit changes
      const targetSuit: Suit = gs.activeSuit || 'hearts';
      if (targetSuit !== currentSuitShown) {
        currentSuitShown = targetSuit;
        matchSuitMat.map = trackTexture(createMatchSuitMedallionTexture(maxAniso, targetSuit));
        matchSuitMat.needsUpdate = true;
      }

      // 1. Center-Left Discard Pile
      const discardCenterX = -1.2;
      const discardCenterZ = -0.15;
      const underCards: Array<{ card: PlayingCardType; dx: number; dz: number; rot: number }> = [
        { card: { id: 'under_js', rank: 'J', suit: 'spades' }, dx: 0.04, dz: 0.05, rot: 0.14 },
        { card: { id: 'under_7c', rank: '7', suit: 'clubs' }, dx: -0.05, dz: -0.04, rot: -0.26 },
      ];
      const showUnder =
        gs.status === 'waiting' ? 1 : Math.min(2, Math.max(0, (gs.discardCount || 1) - 1));

      for (let i = 0; i < showUnder; i += 1) {
        const u = underCards[i];
        const um = new THREE.Mesh(cardGeo, [
          cardEdgeMat,
          cardEdgeMat,
          getCardFaceMaterial(u.card, false),
          royalMandalaMat,
          cardEdgeMat,
          cardEdgeMat,
        ]);
        um.position.set(discardCenterX + u.dx, 0.015 + i * 0.02, discardCenterZ + u.dz);
        um.rotation.y = u.rot;
        um.castShadow = true;
        um.receiveShadow = true;
        dynamicCardsGroup.add(um);
      }

      const topDiscardCard: PlayingCardType =
        gs.status === 'waiting'
          ? { id: 'preview_qh', rank: 'Q', suit: 'hearts' }
          : gs.topDiscard ?? { id: 'fallback_qh', rank: 'Q', suit: 'hearts' };

      const topMesh = new THREE.Mesh(cardGeo, [
        cardEdgeMat,
        cardEdgeMat,
        getCardFaceMaterial(topDiscardCard, false),
        royalMandalaMat,
        cardEdgeMat,
        cardEdgeMat,
      ]);
      topMesh.position.set(discardCenterX, 0.022 + showUnder * 0.02, discardCenterZ);
      topMesh.rotation.y = -0.12;
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      dynamicCardsGroup.add(topMesh);

      // 2. Center-Right Sideways Peeking Cut Card + Ornate Mandala Draw Deck Stack
      const cutCard: PlayingCardType =
        gs.pendingCutCard ?? { id: 'cut_kd', rank: 'K', suit: 'diamonds' };
      const cutMesh = new THREE.Mesh(cardGeo, [
        cardEdgeMat,
        cardEdgeMat,
        getCardFaceMaterial(cutCard, false),
        royalMandalaMat,
        cardEdgeMat,
        cardEdgeMat,
      ]);
      cutMesh.position.set(0.32, 0.016, -0.15);
      cutMesh.rotation.y = Math.PI / 2;
      cutMesh.castShadow = true;
      cutMesh.receiveShadow = true;
      dynamicCardsGroup.add(cutMesh);

      const deckDisplayCount = gs.status === 'waiting' ? 24 : Math.max(0, gs.deckCount || 0);
      const stackHeight = Math.max(1, Math.min(8, Math.ceil(Math.max(1, deckDisplayCount) / 4)));
      const topDeckMat = getDeckTopMaterial(deckDisplayCount);

      for (let i = 0; i < stackHeight; i += 1) {
        const isTop = i === stackHeight - 1;
        const m = new THREE.Mesh(cardGeo, [
          cardEdgeMat,
          cardEdgeMat,
          isTop ? topDeckMat : royalMandalaMat,
          royalMandalaMat,
          cardEdgeMat,
          cardEdgeMat,
        ]);
        m.position.set(0.92, 0.036 + i * 0.022, -0.15);
        m.castShadow = true;
        m.receiveShadow = true;
        m.userData = { action: gs.status === 'waiting' ? 'noop' : 'draw' };
        dynamicCardsGroup.add(m);
        if (isTop && gs.status !== 'waiting') {
          clickableObjects.push(m);
        }
      }

      // 3. Opponents Placed Around the Round Table (Top, Left, Right for up to 4 Players)
      const opponents = gs.seats.filter((s) => s.uid !== uid);
      const slottedOpponents = mapOpponentsToSlots(opponents);

      slottedOpponents.forEach(({ seat, slot }) => {
        const cardCount =
          gs.status === 'waiting' ? 5 : Math.min(8, Math.max(0, seat.cardCount || 0));
        if (cardCount === 0) return;

        const step = cardCount > 5 ? 0.34 : 0.42;
        for (let i = 0; i < cardCount; i += 1) {
          const offset = (i - (cardCount - 1) / 2) * step;
          const cardMesh = new THREE.Mesh(cardGeo, [
            cardEdgeMat,
            cardEdgeMat,
            oppCardBackMat,
            oppCardBackMat,
            cardEdgeMat,
            cardEdgeMat,
          ]);
          cardMesh.scale.set(0.76, 1, 0.76);
          cardMesh.castShadow = true;
          cardMesh.receiveShadow = true;

          if (slot === 'top') {
            cardMesh.position.set(0.55 + offset, 0.018 + i * 0.008, -3.55);
            cardMesh.rotation.y = (i - (cardCount - 1) / 2) * -0.03;
          } else if (slot === 'left') {
            cardMesh.position.set(-3.75, 0.018 + i * 0.008, 0.25 + offset);
            cardMesh.rotation.y = Math.PI / 2 + (i - (cardCount - 1) / 2) * 0.03;
          } else {
            cardMesh.position.set(3.75, 0.018 + i * 0.008, 0.25 - offset);
            cardMesh.rotation.y = -Math.PI / 2 + (i - (cardCount - 1) / 2) * -0.03;
          }
          dynamicCardsGroup.add(cardMesh);
        }
      });

      // 4. Bottom Viewer Hand (Classic Cards Fanned Above Bottom Rim)
      const bottomCards: PlayingCardType[] =
        gs.status === 'waiting' && (!gs.yourHand || gs.yourHand.length === 0)
          ? [
              { id: 'preview_3d', rank: '3', suit: 'diamonds' },
              { id: 'preview_4s', rank: '4', suit: 'spades' },
            ]
          : gs.yourHand || [];

      const n = bottomCards.length;
      const handStep = n > 8 ? 0.72 : n > 5 ? 0.92 : 1.06;
      bottomCards.forEach((card, idx) => {
        const playable = gs.status !== 'waiting' && yourTurn && playableIds.has(card.id);
        const offsetX = (idx - (n - 1) / 2) * handStep;
        const faceMat = getCardFaceMaterial(card, playable);
        const mesh = new THREE.Mesh(cardGeo, [
          cardEdgeMat,
          cardEdgeMat,
          faceMat,
          royalMandalaMat,
          cardEdgeMat,
          cardEdgeMat,
        ]);
        mesh.scale.set(1.08, 1, 1.08);
        mesh.position.set(offsetX, playable ? 0.14 : 0.035 + idx * 0.006, 3.25);
        mesh.rotation.x = 0.12;
        mesh.rotation.y = (idx - (n - 1) / 2) * -0.025;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { action: gs.status === 'waiting' ? 'noop' : 'play', card, playable };
        dynamicCardsGroup.add(mesh);
        if (gs.status !== 'waiting') {
          clickableObjects.push(mesh);
        }
      });

      requestRender();
    };

    sceneSyncRef.current = syncTable;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    const clock = new THREE.Clock();

    const stopControlAnim = () => {
      camTransitionRef.current.active = false;
    };
    controls.addEventListener('start', stopControlAnim);
    controls.addEventListener('change', () => requestRender());

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const dt = Math.min(0.05, clock.getDelta() || 0.016);
        let needsAnother = false;

        if (camTransitionRef.current.active) {
          _vCamPos.copy(camTransitionRef.current.pos);
          _vTarget.copy(camTransitionRef.current.target);
          const alpha = 1 - Math.exp(-8 * dt);
          camera.position.lerp(_vCamPos, alpha);
          controls.target.lerp(_vTarget, alpha);
          if (
            camera.position.distanceToSquared(_vCamPos) < 0.002 &&
            controls.target.distanceToSquared(_vTarget) < 0.002
          ) {
            camera.position.copy(_vCamPos);
            controls.target.copy(_vTarget);
            camTransitionRef.current.active = false;
          } else {
            needsAnother = true;
          }
        }

        if (controls.update()) {
          needsAnother = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsAnother) requestRender();
        };
        if (isSoftwareGl) {
          scheduleSoftwareGlFrame(renderer, done, (tid) => {
            frameId = tid;
          });
        } else {
          done();
        }
      });
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(clickableObjects, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData as {
          action?: string;
          card?: PlayingCardType;
          playable?: boolean;
        };
        if (data.action === 'draw' && latestPropsRef.current.isYourTurn) {
          onDrawCardRef.current();
        } else if (data.action === 'play' && data.card && data.playable) {
          onCardClickRef.current(data.card);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      const w = Math.max(320, el.clientWidth);
      const h = Math.max(260, el.clientHeight);
      fitCameraFovForAspect(camera, 44, w, h, 1.4);
      renderer.setSize(w, h, false);
      requestRender();
    });
    ro.observe(el);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    syncTable();

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('start', stopControlAnim);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      sceneSyncRef.current = null;
      rig.dispose();
    };
  }, [variant]);

  useEffect(() => {
    sceneSyncRef.current?.();
  }, [gameState, viewerUid, isYourTurn, playableCardIds]);

  useEffect(() => {
    if (cameraPreset === 'overhead') {
      camTransitionRef.current.pos.set(0, 10.6, 0.35);
      camTransitionRef.current.target.set(0, 0, 0);
    } else if (cameraPreset === 'dramatic') {
      camTransitionRef.current.pos.set(0, 5.8, 7.6);
      camTransitionRef.current.target.set(0, 0.08, 0.15);
    } else {
      camTransitionRef.current.pos.set(0, 8.6, 5.2);
      camTransitionRef.current.target.set(0, 0.04, 0.18);
    }
    camTransitionRef.current.active = true;
    sceneSyncRef.current?.();
  }, [cameraPreset]);

  const activeSuitSymbol = SUIT_SYMBOLS[gameState.activeSuit];
  const activeSuitLabel = SUIT_LABELS[gameState.activeSuit];
  const isRedSuit = gameState.activeSuit === 'hearts' || gameState.activeSuit === 'diamonds';

  const opponents = gameState.seats.filter((s) => s.uid !== viewerUid);
  const slottedOpponents = mapOpponentsToSlots(opponents);
  const mySeat = gameState.seats.find((s) => s.uid === viewerUid);
  const viewerDisplayCount =
    gameState.status === 'waiting' && (!gameState.yourHand || gameState.yourHand.length === 0)
      ? 7
      : mySeat?.cardCount ?? gameState.yourHand.length;

  const renderSeatOverlay = (seat: SanitizedSeatState, slot: OpponentSlot) => {
    const activeTurn = gameState.status === 'in_progress' && gameState.currentTurnUid === seat.uid;
    const countVal = gameState.status === 'waiting' ? 7 : seat.cardCount;
    const posClass =
      slot === 'top'
        ? 'top-3 left-1/2 -translate-x-1/2'
        : slot === 'left'
        ? 'top-[42%] left-2 sm:left-3.5 -translate-y-1/2'
        : 'top-[42%] right-2 sm:right-3.5 -translate-y-1/2';

    return (
      <div
        key={seat.uid}
        className={`pointer-events-none absolute z-20 flex items-center gap-2 rounded-full border px-2.5 py-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.65)] ${
          activeTurn
            ? 'border-[#FBBF24] bg-[#221208]/95'
            : 'border-[#7C441D]/75 bg-[#160B05]/92'
        } ${posClass}`}
      >
        <div
          className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border text-[11px] font-extrabold shrink-0 ${
            activeTurn
              ? 'border-[#FBBF24] bg-[#854D0E] text-[#FEF08A]'
              : 'border-[#573419] bg-[#2C180B] text-amber-100'
          }`}
        >
          {getSeatInitials(seat.displayName)}
        </div>
        <div className="hidden sm:block leading-tight pr-0.5 max-w-[96px]">
          <p className="text-[11px] font-bold text-amber-50 truncate">{seat.displayName}</p>
          <p className="text-[10px] font-semibold text-amber-200/75">
            {seat.calledLastCard ? 'Kadi Moja!' : activeTurn ? 'Playing…' : `${countVal} cards`}
          </p>
        </div>
        <div className="flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#E5A93B] px-1.5 font-mono-tabular text-[11px] font-black text-[#1C0D02] shadow-inner">
          {countVal}
        </div>
      </div>
    );
  };

  if (webglError) {
    return (
      <div className="w-full h-[360px] rounded-xl border border-[#5B290E] bg-[#281207] flex items-center justify-center p-6 text-center text-xs text-amber-50">
        3D WebGL context unavailable on this device. Use the card hand bar below to play.
      </div>
    );
  }

  return (
    <div className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-[11px] font-medium text-amber-100/90">
          <span>
            Active Suit:{' '}
            <strong className={isRedSuit ? 'text-red-300' : 'text-[#FFD76A]'}>
              {activeSuitSymbol} {activeSuitLabel}
            </strong>
          </span>
          {gameState.pendingCutCard && (
            <>
              <span className="text-amber-300/50">·</span>
              <span>
                Display:{' '}
                <strong className="text-[#9CE800]">
                  {gameState.pendingCutCard.rank}
                  {SUIT_SYMBOLS[gameState.pendingCutCard.suit]}
                </strong>
              </span>
            </>
          )}
          <span className="text-amber-300/50">·</span>
          <span>
            {gameState.seats.length}-Player Table · Click Deck to draw or green-ringed Cards to play
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#241106] border border-[#74401B]/65 rounded-lg p-0.5">
            {(
              [
                ['default', 'HD View'],
                ['overhead', 'Top View'],
                ['dramatic', 'Low Angle'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCameraPreset(key)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  cameraPreset === key
                    ? 'bg-[#A1561F] text-white'
                    : 'text-amber-200/75 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {onToggleFullscreen && (
            <FullscreenToggleButton
              isFullscreen={isFullscreen}
              onToggle={onToggleFullscreen}
            />
          )}
        </div>
      </div>

      <div
        className={`relative w-full overflow-hidden rounded-[22px] border-2 border-[#5D2A0F] bg-[#1B0D05] shadow-[0_24px_54px_rgba(0,0,0,0.75)] ${
          isFullscreen
            ? 'h-[calc(100dvh-132px)] min-h-[560px]'
            : 'h-[560px] sm:h-[680px] lg:h-[760px] xl:h-[810px]'
        }`}
      >
        <div ref={mountRef} className="relative z-10 h-full w-full" />

        {/* Opponent Avatars & Card Count Medallions around Round Table */}
        {slottedOpponents.map(({ seat, slot }) => renderSeatOverlay(seat, slot))}

        {/* Bottom Center Gold Card Count Circle Above Player Hand */}
        <div
          className="pointer-events-none absolute bottom-[22%] left-1/2 -translate-x-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#3C1C08] bg-[#E5A93B] font-mono-tabular text-xs font-black text-[#1A0B03] shadow-[0_6px_14px_rgba(0,0,0,0.6)]"
          title="Your Cards"
        >
          {viewerDisplayCount}
        </div>
      </div>
    </div>
  );
};
