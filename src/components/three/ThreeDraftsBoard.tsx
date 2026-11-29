import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  buildLuxuryRoomEnvironment,
  createStudioRig,
  fitCameraFovForAspect,
  scheduleSoftwareGlFrame,
  type CameraPresetKey,
} from './studioScene';
import { FullscreenToggleButton } from '../FullscreenToggleButton';
import type { DraftsLegalMoveTarget, DraftsPiece } from '../../shared/types';

interface ThreeDraftsBoardProps {
  board: (DraftsPiece | null)[][];
  orientBlack: boolean;
  activeSelection: { row: number; col: number } | null;
  legalTargets: DraftsLegalMoveTarget[];
  lastMove?: {
    from: { row: number; col: number };
    to: { row: number; col: number };
  } | null;
  viewerColor: 'red' | 'black';
  isYourTurn: boolean;
  gameStatus: 'waiting' | 'in_progress' | 'completed';
  legalMovesBySquare: Record<string, DraftsLegalMoveTarget[]>;
  onSquareClick: (row: number, col: number) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

const SQUARE_SIZE = 1.0;
const _vCamPos = new THREE.Vector3();
const _vTarget = new THREE.Vector3();

function squareToWorld(row: number, col: number): [number, number] {
  return [(col - 3.5) * SQUARE_SIZE, (row - 3.5) * SQUARE_SIZE];
}

function createWoodFrameTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  // Rich natural warm oak/teak outer cabinet frame
  const bg = ctx.createLinearGradient(0, 0, S, S);
  bg.addColorStop(0, '#A55E29');
  bg.addColorStop(0.5, '#8F4D1E');
  bg.addColorStop(1, '#793E16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Fine organic wood grain streaks along top/bottom rails and side rails
  for (let i = 0; i < 160; i += 1) {
    const y = (i / 160) * S;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(62, 26, 8, 0.22)' : 'rgba(224, 166, 108, 0.12)';
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.33, y + ((i % 9) - 4) * 3, S * 0.66, y - ((i % 7) - 3) * 3, S, y);
    ctx.stroke();
  }

  // Outer perimeter bevel trim
  ctx.strokeStyle = 'rgba(54, 24, 6, 0.72)';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, S - 14, S - 14);

  // Signature centered inverted V-chevron wooden inlay at the top rail (matching reference)
  ctx.save();
  const topH = 112;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(S, 0);
  ctx.lineTo(S, topH);
  ctx.lineTo(S / 2 + 210, topH);
  ctx.lineTo(S / 2, topH + 34);
  ctx.lineTo(S / 2 - 210, topH);
  ctx.lineTo(0, topH);
  ctx.closePath();
  const railGrad = ctx.createLinearGradient(0, 0, 0, topH + 34);
  railGrad.addColorStop(0, '#C9894D');
  railGrad.addColorStop(0.55, '#DFAD73');
  railGrad.addColorStop(1, '#9E5E28');
  ctx.fillStyle = railGrad;
  ctx.fill();
  ctx.strokeStyle = '#5D2C0F';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Horizontal grain accents inside top crest rail
  ctx.strokeStyle = 'rgba(110, 56, 18, 0.28)';
  ctx.lineWidth = 2;
  for (let g = 18; g < topH; g += 16) {
    ctx.beginPath();
    ctx.moveTo(20, g);
    ctx.lineTo(S - 20, g);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp light cream inner border line framing the 8x8 playing grid (matching reference)
  const innerMargin = 104;
  ctx.strokeStyle = '#EFE6D2';
  ctx.lineWidth = 22;
  ctx.strokeRect(innerMargin, innerMargin, S - innerMargin * 2, S - innerMargin * 2);

  ctx.strokeStyle = '#7C3E18';
  ctx.lineWidth = 4;
  ctx.strokeRect(innerMargin - 11, innerMargin - 11, S - (innerMargin - 11) * 2, S - (innerMargin - 11) * 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy || 1;
  return tex;
}

function createDraftsWoodSquareTexture(
  maxAnisotropy: number,
  baseHex: string,
  grainDarkHex: string,
  grainLightHex: string
): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.5, grainLightHex);
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Fine vertical oak/chestnut wood grain striations matching reference squares
  for (let i = 0; i < 64; i += 1) {
    const x = (i / 64) * S + ((i * 13) % 7);
    ctx.strokeStyle = i % 3 === 0 ? grainDarkHex : grainLightHex;
    ctx.globalAlpha = i % 3 === 0 ? 0.16 : 0.14;
    ctx.lineWidth = 1.2 + (i % 3) * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + ((i % 5) - 2) * 4,
      S * 0.35,
      x - ((i % 5) - 2) * 4,
      S * 0.7,
      x + ((i % 3) - 1) * 2,
      S
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Crisp subtle edge bevel inside square
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, S - 4, S - 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy || 1;
  return tex;
}

function createConcentricWoodPuckTexture(
  maxAnisotropy: number,
  centerHex: string,
  midHex: string,
  grooveHex: string,
  rimHighlightHex: string
): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  const cx = S / 2;
  const cy = S / 2;

  const baseGrad = ctx.createRadialGradient(cx - 24, cy - 28, 12, cx, cy, S * 0.5);
  baseGrad.addColorStop(0, rimHighlightHex);
  baseGrad.addColorStop(0.55, centerHex);
  baseGrad.addColorStop(1, midHex);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, S, S);

  // Subtle natural wood grain across the puck top
  for (let i = 0; i < 40; i += 1) {
    const y = (i / 40) * S;
    ctx.strokeStyle = grooveHex;
    ctx.globalAlpha = 0.09;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.33, y + 6, S * 0.66, y - 6, S, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Classic turned concentric wooden ridges matching reference image checkermen
  const rings = [0.43, 0.34, 0.25, 0.15];
  rings.forEach((r, idx) => {
    ctx.strokeStyle = grooveHex;
    ctx.lineWidth = idx === 0 ? 10 : 8;
    ctx.beginPath();
    ctx.arc(cx, cy, S * r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = rimHighlightHex;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, S * (r - 0.022), 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy || 1;
  return tex;
}

function buildCheckerPieceGroup(
  color: 'red' | 'black',
  isKing: boolean,
  canSelect: boolean,
  creamMat: THREE.Material,
  copperMat: THREE.Material,
  creamTopMat: THREE.Material,
  copperTopMat: THREE.Material,
  brassMat: THREE.Material,
  limeMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const group = new THREE.Group();
  // Bottom ('red') = creamy birch wood; Top ('black') = burnt terracotta-orange wood (matches reference image)
  const discMat = color === 'red' ? creamMat : copperMat;
  const topCapMat = color === 'red' ? creamTopMat : copperTopMat;

  const stackLayers = isKing ? 2 : 1;
  for (let i = 0; i < stackLayers; i += 1) {
    const baseY = i * 0.18;
    // Smooth turned wooden checker puck with beveled concentric ridge silhouette
    const pts = [
      new THREE.Vector2(0.0, baseY),
      new THREE.Vector2(0.37, baseY),
      new THREE.Vector2(0.395, baseY + 0.035),
      new THREE.Vector2(0.395, baseY + 0.145),
      new THREE.Vector2(0.355, baseY + 0.178),
      new THREE.Vector2(0.28, baseY + 0.178),
      new THREE.Vector2(0.255, baseY + 0.155),
      new THREE.Vector2(0.18, baseY + 0.155),
      new THREE.Vector2(0.16, baseY + 0.174),
      new THREE.Vector2(0.09, baseY + 0.174),
      new THREE.Vector2(0.075, baseY + 0.158),
      new THREE.Vector2(0.0, baseY + 0.158),
    ];
    const disc = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(pts, 40)), discMat);
    disc.castShadow = true;
    disc.receiveShadow = true;
    group.add(disc);

    // Concentric turned-wood top face cap
    const topPlate = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.34, 36)), topCapMat);
    topPlate.rotation.x = -Math.PI / 2;
    topPlate.position.y = baseY + 0.179;
    topPlate.receiveShadow = true;
    group.add(topPlate);
  }

  // Flying King Golden Crown Emblem
  if (isKing) {
    const crownBaseY = 0.36;
    const crownRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.13, 0.11, 24)),
      brassMat
    );
    crownRing.position.y = crownBaseY + 0.055;
    crownRing.castShadow = true;
    group.add(crownRing);

    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI * 2) / 6;
      const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 12, 10)), brassMat);
      orb.position.set(Math.cos(a) * 0.15, crownBaseY + 0.125, Math.sin(a) * 0.15);
      group.add(orb);
    }

    const finialGem = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.052, 14, 12)),
      discMat
    );
    finialGem.position.y = crownBaseY + 0.115;
    group.add(finialGem);
  }

  if (canSelect) {
    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.425, 0.025, 10, 32)), limeMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.024;
    group.add(halo);
  }

  return group;
}

export const ThreeDraftsBoard: React.FC<ThreeDraftsBoardProps> = ({
  board,
  orientBlack,
  activeSelection,
  legalTargets,
  lastMove,
  viewerColor,
  isYourTurn,
  gameStatus,
  legalMovesBySquare,
  onSquareClick,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSquareClickRef = useRef(onSquareClick);
  onSquareClickRef.current = onSquareClick;

  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey>('default');
  const [webglError, setWebglError] = useState(false);

  const sceneSyncRef = useRef<(() => void) | null>(null);
  const camTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(0, 10.6, 3.4),
    target: new THREE.Vector3(0, 0.06, 0),
  });

  const latestPropsRef = useRef({
    board,
    orientBlack,
    activeSelection,
    legalTargets,
    lastMove,
    viewerColor,
    isYourTurn,
    gameStatus,
    legalMovesBySquare,
  });
  latestPropsRef.current = {
    board,
    orientBlack,
    activeSelection,
    legalTargets,
    lastMove,
    viewerColor,
    isYourTurn,
    gameStatus,
    legalMovesBySquare,
  };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let rig: ReturnType<typeof createStudioRig>;
    try {
      rig = createStudioRig(el, {
        backgroundHex: 0x160f08,
        fogHex: 0x160f08,
        fogDensity: 0.004,
        fov: 40,
        minAspect: 1.05,
        shadowBounds: 7.5,
        initialCamera: [0, 10.6, orientBlack ? -3.4 : 3.4],
        initialTarget: [0, 0.06, 0],
        minDistance: 5.5,
        maxDistance: 20,
        roomTheme: 'drafts',
        antiGlareBoard: true,
        toneMappingExposure: 0.94,
        hemiIntensity: 0.8,
        keyIntensity: 0.88,
        rimIntensity: 0.25,
        environmentIntensity: 0.14,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const { scene, camera, renderer, controls, isSoftwareGl, trackGeometry, trackMaterial, trackTexture } = rig;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const bgRoom = buildLuxuryRoomEnvironment(rig, {
      theme: 'drafts',
      tableBottomY: -0.42,
      floorY: -1.85,
      pedestalScale: 1.05,
    });

    const woodFrameTex = trackTexture(createWoodFrameTexture(maxAniso));
    const creamSquareTex = trackTexture(
      createDraftsWoodSquareTexture(maxAniso, '#DECBA2', '#9D7B4A', '#EBE0C4')
    );
    const brownSquareTex = trackTexture(
      createDraftsWoodSquareTexture(maxAniso, '#8C3C1D', '#4F1B08', '#9C4826')
    );
    const creamTopTex = trackTexture(
      createConcentricWoodPuckTexture(maxAniso, '#DFCEAA', '#C1AC81', '#8F774B', '#F3E8CE')
    );
    const copperTopTex = trackTexture(
      createConcentricWoodPuckTexture(maxAniso, '#C65E24', '#983C12', '#682407', '#E3884F')
    );

    const cabinetMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x7e4219,
        roughness: 0.62,
        metalness: 0.02,
      })
    );
    const rimTopMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: woodFrameTex,
        roughness: 0.58,
        metalness: 0.02,
      })
    );
    const brassMat = trackMaterial(
      new THREE.MeshPhysicalMaterial({ color: 0xd4af37, roughness: 0.24, metalness: 0.85, clearcoat: 0.35 })
    );
    const lightSqMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: creamSquareTex,
        roughness: 0.66,
        metalness: 0.01,
      })
    );
    const darkSqMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: brownSquareTex,
        roughness: 0.66,
        metalness: 0.02,
      })
    );
    const selectedSqMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xd9a82b,
        emissive: 0x6b4b08,
        emissiveIntensity: 0.35,
        roughness: 0.45,
      })
    );
    const lastDarkSqMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: brownSquareTex,
        color: 0xc26c38,
        roughness: 0.55,
      })
    );
    const creamCheckerMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xd9c69f,
        roughness: 0.52,
        metalness: 0.02,
      })
    );
    const copperCheckerMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xc15821,
        roughness: 0.5,
        metalness: 0.03,
      })
    );
    const creamTopMat = trackMaterial(
      new THREE.MeshStandardMaterial({ map: creamTopTex, roughness: 0.54, metalness: 0.02 })
    );
    const copperTopMat = trackMaterial(
      new THREE.MeshStandardMaterial({ map: copperTopTex, roughness: 0.52, metalness: 0.02 })
    );
    const limeMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x9ce800,
        emissive: 0x4b7700,
        emissiveIntensity: 0.65,
        roughness: 0.28,
      })
    );
    const captureGoldMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xffd76a,
        emissive: 0x8f6608,
        emissiveIntensity: 0.7,
        roughness: 0.24,
      })
    );

    const cabinet = new THREE.Mesh(trackGeometry(new THREE.BoxGeometry(8.98, 0.42, 8.98)), cabinetMat);
    cabinet.position.y = -0.21;
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    scene.add(cabinet);

    const rimTop = new THREE.Mesh(trackGeometry(new THREE.PlaneGeometry(8.94, 8.94)), rimTopMat);
    rimTop.rotation.x = -Math.PI / 2;
    rimTop.position.y = 0.002;
    rimTop.receiveShadow = true;
    scene.add(rimTop);

    const squareMeshes: THREE.Mesh[][] = [];
    const squareGeo = trackGeometry(new THREE.BoxGeometry(SQUARE_SIZE * 0.996, 0.036, SQUARE_SIZE * 0.996));
    const clickables: THREE.Object3D[] = [];

    for (let r = 0; r < 8; r += 1) {
      const rowArr: THREE.Mesh[] = [];
      for (let c = 0; c < 8; c += 1) {
        const isDark = (r + c) % 2 === 1;
        const sq = new THREE.Mesh(squareGeo, isDark ? darkSqMat : lightSqMat);
        const [wx, wz] = squareToWorld(r, c);
        sq.position.set(wx, 0.02, wz);
        sq.receiveShadow = true;
        sq.userData = { row: r, col: c };
        scene.add(sq);
        clickables.push(sq);
        rowArr.push(sq);
      }
      squareMeshes.push(rowArr);
    }

    const markersGroup = new THREE.Group();
    scene.add(markersGroup);
    const moveDiscGeo = trackGeometry(new THREE.CylinderGeometry(0.17, 0.19, 0.03, 24));
    const piecesGroup = new THREE.Group();
    scene.add(piecesGroup);

    const syncBoard = () => {
      const {
        board: b,
        activeSelection: sel,
        legalTargets: targets,
        lastMove: lm,
        viewerColor: vColor,
        isYourTurn: yourTurn,
        gameStatus: gStatus,
        legalMovesBySquare: legalMap,
      } = latestPropsRef.current;

      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          const sq = squareMeshes[r][c];
          const isDark = (r + c) % 2 === 1;
          const isSel = sel?.row === r && sel?.col === c;
          const isLast =
            (lm?.from.row === r && lm?.from.col === c) || (lm?.to.row === r && lm?.to.col === c);
          if (isSel) sq.material = selectedSqMat;
          else if (isLast && isDark) sq.material = lastDarkSqMat;
          else sq.material = isDark ? darkSqMat : lightSqMat;
        }
      }

      markersGroup.clear();
      for (const t of targets) {
        const [wx, wz] = squareToWorld(t.toRow, t.toCol);
        const disc = new THREE.Mesh(moveDiscGeo, t.isCapture ? captureGoldMat : limeMat);
        disc.position.set(wx, 0.056, wz);
        disc.userData = { row: t.toRow, col: t.toCol };
        markersGroup.add(disc);
      }

      piecesGroup.clear();
      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          const piece = b[r][c];
          if (!piece) continue;
          const canSelect = Boolean(
            yourTurn &&
              gStatus === 'in_progress' &&
              piece.color === vColor &&
              legalMap[`${r},${c}`]?.length
          );
          const pGroup = buildCheckerPieceGroup(
            piece.color,
            piece.king,
            canSelect,
            creamCheckerMat,
            copperCheckerMat,
            creamTopMat,
            copperTopMat,
            brassMat,
            limeMat,
            trackGeometry
          );
          const [wx, wz] = squareToWorld(r, c);
          const isSel = sel?.row === r && sel?.col === c;
          pGroup.position.set(wx, isSel ? 0.16 : 0.039, wz);
          pGroup.traverse((child) => {
            child.userData = { row: r, col: c };
          });
          piecesGroup.add(pGroup);
        }
      }

      requestRender();
    };

    sceneSyncRef.current = syncBoard;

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
        const elapsed = clock.elapsedTime;
        let needsAnother = false;

        bgRoom.updateBackgroundGameplay(elapsed, dt);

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

      const hits = raycaster.intersectObjects([...piecesGroup.children, ...markersGroup.children, ...clickables], true);
      for (const h of hits) {
        const { row, col } = h.object.userData as { row?: number; col?: number };
        if (typeof row === 'number' && typeof col === 'number') {
          onSquareClickRef.current(row, col);
          break;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      const w = Math.max(320, el.clientWidth);
      const h = Math.max(260, el.clientHeight);
      fitCameraFovForAspect(camera, 40, w, h, 1.05);
      renderer.setSize(w, h, false);
      requestRender();
    });
    ro.observe(el);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    syncBoard();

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
  }, []);

  useEffect(() => {
    sceneSyncRef.current?.();
  }, [board, activeSelection, legalTargets, lastMove, isYourTurn, gameStatus, legalMovesBySquare]);

  useEffect(() => {
    const sideSign = orientBlack ? -1 : 1;
    if (cameraPreset === 'overhead') {
      camTransitionRef.current.pos.set(0, 12.6, sideSign * 0.9);
    } else if (cameraPreset === 'dramatic') {
      camTransitionRef.current.pos.set(sideSign * 5.0, 5.2, sideSign * 8.2);
    } else {
      camTransitionRef.current.pos.set(0, 10.6, sideSign * 3.4);
    }
    camTransitionRef.current.target.set(0, 0.06, 0);
    camTransitionRef.current.active = true;
    sceneSyncRef.current?.();
  }, [orientBlack, cameraPreset]);

  if (webglError) {
    return (
      <div className="w-full aspect-square max-w-[560px] rounded-xl border border-[#D4AF37]/40 bg-[#1B1008] flex items-center justify-center p-6 text-center text-xs text-neutral-300">
        3D WebGL context unavailable on this device. Enable hardware acceleration to display the 3D checkerboard.
      </div>
    );
  }

  return (
    <div className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-[11px] font-medium text-neutral-300">
          3D Uganda Drafts · Drag to orbit, scroll to zoom, click checker &amp; dark square
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#0C120E] border border-white/10 rounded-lg p-0.5">
            {(
              [
                ['default', '3D Angle'],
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
                    ? 'bg-[#8C3C1D] text-[#FFD76A]'
                    : 'text-neutral-400 hover:text-white'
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
        className={`relative w-full overflow-hidden rounded-xl border-2 border-[#A55E29]/70 bg-[#160F08] shadow-[0_24px_48px_rgba(0,0,0,0.85)] ${
          isFullscreen ? 'h-[calc(100dvh-170px)] min-h-[540px]' : 'h-[480px] sm:h-[580px] lg:h-[620px]'
        }`}
      >
        <div ref={mountRef} className="relative z-10 h-full w-full" />
      </div>
    </div>
  );
};
