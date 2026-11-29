import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  buildLuxuryRoomEnvironment,
  createMahoganyTexture,
  createStudioRig,
  fitCameraFovForAspect,
  scheduleSoftwareGlFrame,
  type CameraPresetKey,
} from './studioScene';
import { FullscreenToggleButton } from '../FullscreenToggleButton';
import type { ChessColor, ChessLegalMoveTarget, ChessPiece, ChessPieceType } from '../../shared/types';

interface ThreeChessBoardProps {
  board: (ChessPiece | null)[][];
  orientBlack: boolean;
  selected: { row: number; col: number } | null;
  legalTargets: ChessLegalMoveTarget[];
  lastMove?: {
    from: { row: number; col: number };
    to: { row: number; col: number };
  } | null;
  inCheckColor: ChessColor | null;
  isYourTurn: boolean;
  gameStatus: 'waiting' | 'in_progress' | 'completed';
  onSquareClick: (row: number, col: number) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

const SQUARE_SIZE = 1.0;
const _vTarget = new THREE.Vector3();
const _vCamPos = new THREE.Vector3();

function squareToWorld(row: number, col: number): [number, number] {
  return [(col - 3.5) * SQUARE_SIZE, (row - 3.5) * SQUARE_SIZE];
}

function buildStauntonPieceGroup(
  type: ChessPieceType,
  color: ChessColor,
  whiteMat: THREE.Material,
  blackMat: THREE.Material,
  whiteTrimMat: THREE.Material,
  blackTrimMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = color === 'w' ? whiteMat : blackMat;
  const trimMat = color === 'w' ? whiteTrimMat : blackTrimMat;

  // Classic Staunton turned base + sculpted waist (no protruding green felt or brass clutter)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.365, 0.0),
    new THREE.Vector2(0.375, 0.045),
    new THREE.Vector2(0.345, 0.11),
    new THREE.Vector2(0.275, 0.165),
    new THREE.Vector2(0.295, 0.205),
    new THREE.Vector2(0.185, 0.275),
  ];

  const colHeight =
    type === 'p' ? 0.56 : type === 'r' ? 0.66 : type === 'n' ? 0.64 : type === 'b' ? 0.78 : type === 'q' ? 0.92 : 1.02;

  pts.push(
    new THREE.Vector2(type === 'p' ? 0.13 : 0.145, colHeight * 0.74),
    new THREE.Vector2(type === 'p' ? 0.195 : 0.225, colHeight * 0.80),
    new THREE.Vector2(type === 'p' ? 0.14 : 0.16, colHeight * 0.86),
    new THREE.Vector2(0.0, colHeight * 0.88)
  );

  const latheMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(pts, 36)), bodyMat);
  latheMesh.castShadow = true;
  latheMesh.receiveShadow = true;
  group.add(latheMesh);

  // Subtle carved matching collar ring
  const collar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.195, 0.015, 10, 32)),
    trimMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = colHeight * 0.80;
  group.add(collar);

  // Distinctive Staunton Crown per piece rank
  if (type === 'p') {
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 28, 22)), bodyMat);
    head.position.y = 0.63;
    head.castShadow = true;
    group.add(head);
  } else if (type === 'r') {
    const turret = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.20, 0.20, 28)),
      bodyMat
    );
    turret.position.y = 0.70;
    turret.castShadow = true;
    group.add(turret);

    for (let i = 0; i < 4; i += 1) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      const merlon = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.11, 0.09, 0.09)),
        bodyMat
      );
      merlon.position.set(Math.cos(angle) * 0.16, 0.84, Math.sin(angle) * 0.16);
      merlon.rotation.y = -angle;
      merlon.castShadow = true;
      group.add(merlon);
    }
  } else if (type === 'b') {
    const mitre = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.185, 28, 22)), bodyMat);
    mitre.scale.set(0.86, 1.36, 0.86);
    mitre.position.y = 0.84;
    mitre.castShadow = true;
    group.add(mitre);

    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 20, 16)), trimMat);
    finial.position.y = 1.11;
    finial.castShadow = true;
    group.add(finial);
  } else if (type === 'n') {
    const horseShape = new THREE.Shape();
    horseShape.moveTo(-0.14, 0);
    horseShape.lineTo(0.16, 0);
    horseShape.quadraticCurveTo(0.20, 0.24, 0.09, 0.42);
    horseShape.lineTo(0.21, 0.34);
    horseShape.lineTo(0.24, 0.43);
    horseShape.lineTo(0.06, 0.56);
    horseShape.lineTo(0.02, 0.65);
    horseShape.lineTo(-0.04, 0.56);
    horseShape.quadraticCurveTo(-0.20, 0.42, -0.18, 0.12);
    horseShape.closePath();

    const horseGeo = trackGeo(
      new THREE.ExtrudeGeometry(horseShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.028,
        bevelSegments: 4,
      })
    );
    horseGeo.center();
    const horse = new THREE.Mesh(horseGeo, bodyMat);
    horse.position.y = 0.72;
    horse.rotation.y = color === 'w' ? Math.PI / 2 : -Math.PI / 2;
    horse.castShadow = true;
    group.add(horse);
  } else if (type === 'q') {
    const cup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.25, 0.16, 0.20, 28)),
      bodyMat
    );
    cup.position.y = 0.92;
    cup.castShadow = true;
    group.add(cup);

    for (let i = 0; i < 6; i += 1) {
      const angle = (i * Math.PI * 2) / 6;
      const point = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 16, 14)), trimMat);
      point.position.set(Math.cos(angle) * 0.21, 1.04, Math.sin(angle) * 0.21);
      group.add(point);
    }

    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 24, 20)), bodyMat);
    orb.position.y = 1.06;
    orb.castShadow = true;
    group.add(orb);
  } else if (type === 'k') {
    const crown = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.17, 0.22, 28)),
      bodyMat
    );
    crown.position.y = 1.02;
    crown.castShadow = true;
    group.add(crown);

    const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.24, 0.06)), trimMat);
    crossV.position.y = 1.24;
    crossV.castShadow = true;
    group.add(crossV);

    const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.055, 0.06)), trimMat);
    crossH.position.y = 1.27;
    crossH.castShadow = true;
    group.add(crossH);
  }

  return group;
}

function createChessWoodSquareTexture(
  maxAnisotropy: number,
  baseHex: string,
  grainHex: string,
  highlightHex: string,
  labelBottom?: string,
  labelLeft?: string,
  labelColor = '#EDE2CA'
): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.5, highlightHex);
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Subtle horizontal wood veneer striations matching tournament reference board
  for (let i = 0; i < 42; i += 1) {
    const y = (i / 42) * S;
    ctx.strokeStyle = i % 2 === 0 ? grainHex : highlightHex;
    ctx.globalAlpha = i % 2 === 0 ? 0.16 : 0.08;
    ctx.lineWidth = 1.4 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(S * 0.3, y + ((i % 7) - 3) * 4, S * 0.7, y - ((i % 7) - 3) * 4, S, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  if (labelLeft) {
    ctx.fillStyle = labelColor;
    ctx.font = 'bold 68px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(labelLeft, 24, 22);
  }
  if (labelBottom) {
    ctx.fillStyle = labelColor;
    ctx.font = 'bold 68px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(labelBottom, S - 24, S - 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy || 1;
  return tex;
}

export const ThreeChessBoard: React.FC<ThreeChessBoardProps> = ({
  board,
  orientBlack,
  selected,
  legalTargets,
  lastMove,
  inCheckColor,
  isYourTurn,
  gameStatus,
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
    pos: new THREE.Vector3(0, 10.6, 4.2),
    target: new THREE.Vector3(0, 0.1, 0),
  });
  const latestPropsRef = useRef({
    board,
    orientBlack,
    selected,
    legalTargets,
    lastMove,
    inCheckColor,
    isYourTurn,
    gameStatus,
  });
  latestPropsRef.current = {
    board,
    orientBlack,
    selected,
    legalTargets,
    lastMove,
    inCheckColor,
    isYourTurn,
    gameStatus,
  };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let rig: ReturnType<typeof createStudioRig>;
    try {
      rig = createStudioRig(el, {
        backgroundHex: 0x0b0e12,
        fogHex: 0x0b0e12,
        fogDensity: 0.004,
        fov: 40,
        minAspect: 1.05,
        shadowBounds: 7.5,
        initialCamera: [0, 10.6, orientBlack ? -4.2 : 4.2],
        initialTarget: [0, 0.1, 0],
        minDistance: 5.5,
        maxDistance: 20,
        roomTheme: 'chess',
        antiGlareBoard: true,
        toneMappingExposure: 0.96,
        hemiIntensity: 0.85,
        keyIntensity: 1.05,
        rimIntensity: 0.35,
        environmentIntensity: 0.2,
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
      theme: 'chess',
      tableBottomY: -0.44,
      floorY: -1.85,
      pedestalScale: 1.05,
    });

    // Dark mahogany/chestnut tournament border matching reference chess board
    const mahoganyTex = trackTexture(createMahoganyTexture(maxAniso, '#5E270C', '#381304'));
    const cabinetMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: mahoganyTex,
        roughness: 0.48,
        metalness: 0.04,
      })
    );

    const lightWoodBaseTex = trackTexture(
      createChessWoodSquareTexture(maxAniso, '#E6D8BD', '#C5B391', '#EFE4CE')
    );
    const darkWoodBaseTex = trackTexture(
      createChessWoodSquareTexture(maxAniso, '#111317', '#23272F', '#181B21')
    );

    const lightSqMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: lightWoodBaseTex,
        roughness: 0.56,
        metalness: 0.02,
      })
    );
    const darkSqMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: darkWoodBaseTex,
        roughness: 0.58,
        metalness: 0.04,
      })
    );
    const selectedSqMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xdab23a,
        emissive: 0x705409,
        emissiveIntensity: 0.4,
        roughness: 0.35,
      })
    );
    const lastLightSqMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: lightWoodBaseTex,
        color: 0xf4e89a,
        roughness: 0.5,
      })
    );
    const lastDarkSqMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        map: darkWoodBaseTex,
        color: 0x4b5563,
        roughness: 0.5,
      })
    );
    const checkSqMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xc82828,
        emissive: 0x801010,
        emissiveIntensity: 0.55,
        roughness: 0.35,
      })
    );

    // Classic Champagne-Ivory & Obsidian-Slate Staunton Pieces
    const whitePieceMat = trackMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0xd6ccb8,
        roughness: 0.34,
        metalness: 0.03,
        clearcoat: 0.25,
        clearcoatRoughness: 0.26,
      })
    );
    const blackPieceMat = trackMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0x262b34,
        roughness: 0.32,
        metalness: 0.1,
        clearcoat: 0.32,
        clearcoatRoughness: 0.24,
      })
    );
    const whiteTrimMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xc4b89f,
        roughness: 0.38,
        metalness: 0.04,
      })
    );
    const blackTrimMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x353c47,
        roughness: 0.34,
        metalness: 0.12,
      })
    );

    // Sleek dark mahogany cabinet rim matching reference border
    const cabinetBase = new THREE.Mesh(
      trackGeometry(new THREE.BoxGeometry(8.62, 0.44, 8.62)),
      cabinetMat
    );
    cabinetBase.position.y = -0.22;
    cabinetBase.castShadow = true;
    cabinetBase.receiveShadow = true;
    scene.add(cabinetBase);

    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const squareDefaultMats: THREE.Material[][] = [];
    const squareMeshes: THREE.Mesh[][] = [];
    const squareGeo = trackGeometry(new THREE.BoxGeometry(SQUARE_SIZE * 0.996, 0.036, SQUARE_SIZE * 0.996));
    const clickables: THREE.Object3D[] = [];

    for (let r = 0; r < 8; r += 1) {
      const rowArr: THREE.Mesh[] = [];
      const matArr: THREE.Material[] = [];
      for (let c = 0; c < 8; c += 1) {
        const isLight = (r + c) % 2 === 0;
        const leftLabel = c === 0 ? String(8 - r) : undefined;
        const bottomLabel = r === 7 ? files[c] : undefined;
        let baseMat: THREE.Material = isLight ? lightSqMat : darkSqMat;
        if (leftLabel || bottomLabel) {
          const tex = trackTexture(
            isLight
              ? createChessWoodSquareTexture(
                  maxAniso,
                  '#E6D8BD',
                  '#C5B391',
                  '#EFE4CE',
                  bottomLabel,
                  leftLabel,
                  '#231F1A'
                )
              : createChessWoodSquareTexture(
                  maxAniso,
                  '#111317',
                  '#23272F',
                  '#181B21',
                  bottomLabel,
                  leftLabel,
                  '#EDE2CA'
                )
          );
          baseMat = trackMaterial(
            new THREE.MeshStandardMaterial({
              map: tex,
              roughness: isLight ? 0.56 : 0.58,
              metalness: isLight ? 0.02 : 0.04,
            })
          );
        }
        const sq = new THREE.Mesh(squareGeo, baseMat);
        const [wx, wz] = squareToWorld(r, c);
        sq.position.set(wx, 0.02, wz);
        sq.receiveShadow = true;
        sq.userData = { row: r, col: c };
        scene.add(sq);
        clickables.push(sq);
        rowArr.push(sq);
        matArr.push(baseMat);
      }
      squareMeshes.push(rowArr);
      squareDefaultMats.push(matArr);
    }

    const markersGroup = new THREE.Group();
    scene.add(markersGroup);
    const moveDiscGeo = trackGeometry(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 24));
    const captureRingGeo = trackGeometry(new THREE.TorusGeometry(0.38, 0.042, 14, 32));
    const moveDiscMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x9ce800,
        emissive: 0x3b6600,
        emissiveIntensity: 0.6,
        roughness: 0.25,
      })
    );
    const captureRingMat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xffd76a,
        emissive: 0x9a6d0a,
        emissiveIntensity: 0.7,
        roughness: 0.2,
      })
    );

    const piecesGroup = new THREE.Group();
    scene.add(piecesGroup);

    const syncBoard = () => {
      const {
        board: b,
        selected: sel,
        legalTargets: targets,
        lastMove: lm,
        inCheckColor: chk,
      } = latestPropsRef.current;

      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          const sq = squareMeshes[r][c];
          const isLight = (r + c) % 2 === 0;
          const piece = b[r][c];
          const isSel = sel?.row === r && sel?.col === c;
          const isLastFrom = lm?.from.row === r && lm?.from.col === c;
          const isLastTo = lm?.to.row === r && lm?.to.col === c;
          const isCheckedKing = piece?.type === 'k' && piece.color === chk;

          if (isSel) sq.material = selectedSqMat;
          else if (isCheckedKing) sq.material = checkSqMat;
          else if (isLastFrom || isLastTo) sq.material = isLight ? lastLightSqMat : lastDarkSqMat;
          else sq.material = squareDefaultMats[r][c];
        }
      }

      markersGroup.clear();
      for (const t of targets) {
        const [wx, wz] = squareToWorld(t.toRow, t.toCol);
        const targetOccupied = Boolean(b[t.toRow]?.[t.toCol]);
        if (targetOccupied) {
          const ring = new THREE.Mesh(captureRingGeo, captureRingMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(wx, 0.065, wz);
          ring.userData = { row: t.toRow, col: t.toCol };
          markersGroup.add(ring);
        } else {
          const disc = new THREE.Mesh(moveDiscGeo, moveDiscMat);
          disc.position.set(wx, 0.06, wz);
          disc.userData = { row: t.toRow, col: t.toCol };
          markersGroup.add(disc);
        }
      }

      piecesGroup.clear();
      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          const piece = b[r][c];
          if (!piece) continue;
          const pGroup = buildStauntonPieceGroup(
            piece.type,
            piece.color,
            whitePieceMat,
            blackPieceMat,
            whiteTrimMat,
            blackTrimMat,
            trackGeometry
          );
          const [wx, wz] = squareToWorld(r, c);
          const isSel = sel?.row === r && sel?.col === c;
          const targetY = isSel ? 0.22 : 0.038;
          pGroup.position.set(wx, targetY, wz);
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
  }, [board, selected, legalTargets, lastMove, inCheckColor, isYourTurn, gameStatus]);

  useEffect(() => {
    const sideSign = orientBlack ? -1 : 1;
    if (cameraPreset === 'overhead') {
      camTransitionRef.current.pos.set(0, 12.6, sideSign * 1.1);
    } else if (cameraPreset === 'dramatic') {
      camTransitionRef.current.pos.set(sideSign * 5.2, 5.2, sideSign * 8.4);
    } else {
      camTransitionRef.current.pos.set(0, 10.6, sideSign * 4.2);
    }
    camTransitionRef.current.target.set(0, 0.1, 0);
    camTransitionRef.current.active = true;
    sceneSyncRef.current?.();
  }, [orientBlack, cameraPreset]);

  if (webglError) {
    return (
      <div className="w-full aspect-square max-w-[560px] rounded-xl border border-[#5E270C]/60 bg-[#111317] flex items-center justify-center p-6 text-center text-xs text-neutral-300">
        3D WebGL context unavailable on this device. Switch to standard browser hardware acceleration to inspect the 3D chessboard.
      </div>
    );
  }

  return (
    <div className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-[11px] font-medium text-neutral-300">
          3D Staunton Board · Drag to orbit, scroll to zoom, click piece &amp; square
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
                    ? 'bg-[#5E270C] text-[#FFD76A]'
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
        className={`relative w-full overflow-hidden rounded-xl border-2 border-[#5E270C]/80 bg-[#0B0E12] shadow-[0_24px_48px_rgba(0,0,0,0.85)] ${
          isFullscreen ? 'h-[calc(100dvh-170px)] min-h-[540px]' : 'h-[480px] sm:h-[580px] lg:h-[620px]'
        }`}
      >
        <div ref={mountRef} className="relative z-10 h-full w-full" />
      </div>
    </div>
  );
};
