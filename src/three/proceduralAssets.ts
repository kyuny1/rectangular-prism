import * as THREE from 'three';
import { GRID_SIZE } from '../utils/cubeMath';

// Create procedural warm birch/maple wood grain texture (SRGBColorSpace)
export function createWoodTexture(
  baseHex: string,
  grainHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Subtle organic horizontal wood grain fibers
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.08) * 0.5 + 0.5;
      ctx.fillStyle = grainHex;
      ctx.globalAlpha = 0.04 + wave * 0.06;
      ctx.fillRect(0, y, size, 1 + (y % 3 === 0 ? 1 : 0));
    }

    // Fine vertical pore variation & subtle border shading
    ctx.globalAlpha = 0.05;
    for (let i = 0; i < 45; i++) {
      const rx = (i * 53) % size;
      const ry = (i * 97) % size;
      ctx.fillStyle = grainHex;
      ctx.fillRect(rx, ry, 28, 1);
    }

    // Gentle beveled inner edge framing for crisp block readability
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = grainHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

// Create procedural 4x4 classroom grid surface texture with 1 cm ruler marks & "앞" indicator
export function createBoardGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Clean pale birch drafting mat
    ctx.fillStyle = '#F7F3EB';
    ctx.fillRect(0, 0, size, size);

    // Subtle wood fiber texture on the board
    ctx.fillStyle = '#C9B89C';
    for (let i = 0; i < size; i += 4) {
      ctx.globalAlpha = 0.04 + (Math.sin(i * 0.05) + 1) * 0.015;
      ctx.fillRect(0, i, size, 2);
    }
    ctx.globalAlpha = 1;

    const cell = size / GRID_SIZE;

    // Alternating faint checkerboard shading for crystal-clear cell counting
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        if ((row + col) % 2 === 1) {
          ctx.fillStyle = 'rgba(180, 160, 130, 0.10)';
          ctx.fillRect(col * cell, row * cell, cell, cell);
        }
      }
    }

    // Crisp grid lines (with subtle 5-unit midpoint accent for 10x10 counting ease)
    for (let i = 0; i <= GRID_SIZE; i++) {
      const pos = i * cell;
      const isMid = GRID_SIZE >= 8 && i === Math.floor(GRID_SIZE / 2);
      ctx.strokeStyle = isMid ? '#9A886D' : '#BEB098';
      ctx.lineWidth = isMid ? 4 : 2.5;

      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(size, pos);
      ctx.stroke();
    }

    // Subtle center dot in each cell for target alignment
    ctx.fillStyle = 'rgba(120, 105, 85, 0.25)';
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        ctx.beginPath();
        ctx.arc(
          col * cell + cell / 2,
          row * cell + cell / 2,
          3.2,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }

    // 1 cm measurement tick numerals along front (bottom edge)
    ctx.fillStyle = '#64748B';
    ctx.font = '600 22px "IBM Plex Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < GRID_SIZE; i++) {
      ctx.fillText(`${i + 1}`, i * cell + cell / 2, size - 18);
    }
    // Left-edge row numbers (1..10 from back to front)
    ctx.textAlign = 'left';
    for (let i = 0; i < GRID_SIZE; i++) {
      ctx.fillText(`${i + 1}`, 10, i * cell + cell / 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

// Create front label plate ("앞" / front direction marker)
export function createFrontBadgeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 28px "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('앞 (정면)', 128, 33);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

// Soft radial contact shadow under the wooden workbench board
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.14,
      size / 2,
      size / 2,
      size * 0.5,
    );
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.32)');
    grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.12)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Beveled wooden unit cube (0.985 size with crisp tactile chamfers)
export function createBeveledUnitCubeGeometry(): THREE.BufferGeometry {
  const size = 0.88;
  const bevel = 0.05;
  const half = size / 2;

  const shape = new THREE.Shape();
  const r = 0.04;
  shape.moveTo(-half + r, -half);
  shape.lineTo(half - r, -half);
  shape.quadraticCurveTo(half, -half, half, -half + r);
  shape.lineTo(half, half - r);
  shape.quadraticCurveTo(half, half, half - r, half);
  shape.lineTo(-half + r, half);
  shape.quadraticCurveTo(-half, half, -half, half - r);
  shape.lineTo(-half, -half + r);
  shape.quadraticCurveTo(-half, -half, -half + r, -half);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: size,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 3,
  });

  // Center at (0,0,0), total span is ~0.98 along X, Y, Z
  geo.center();

  // Re-normalize UV coordinates to 0..1 per face so wood grain fits neatly
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) + 0.5, uv.getY(i) + 0.5);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

// Composite classroom wooden tray workbench (multi-part THREE.Group, grounded bottom-center)
export function createWorkbenchGroup(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): {
  group: THREE.Group;
  raycastSurface: THREE.Mesh;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const boardTex = createBoardGridTexture(maxAnisotropy);
  const frameWoodTex = createWoodTexture('#D6BA96', '#8C6B43', maxAnisotropy);
  const frontBadgeTex = createFrontBadgeTexture(maxAnisotropy);
  const shadowTex = createContactShadowTexture();
  disposables.push(boardTex, frameWoodTex, frontBadgeTex, shadowTex);

  const boardSpan = GRID_SIZE;
  const railWidth = 0.34;
  const outerSpan = boardSpan + railWidth * 2;
  const railOffset = boardSpan / 2 + railWidth / 2;

  // 1. Soft radial contact shadow plane at y = -0.26
  const shadowSize = outerSpan * 1.42;
  const shadowGeo = new THREE.PlaneGeometry(shadowSize, shadowSize);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = -0.255;
  group.add(shadowMesh);
  disposables.push(shadowGeo, shadowMat);

  // 2. Primary birch tray plinth (base)
  const baseGeo = new THREE.BoxGeometry(outerSpan, 0.22, outerSpan);
  const baseMat = new THREE.MeshStandardMaterial({
    map: frameWoodTex,
    roughness: 0.62,
    metalness: 0.04,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = -0.13;
  baseMesh.receiveShadow = !isSoftwareGl;
  baseMesh.castShadow = !isSoftwareGl;
  group.add(baseMesh);
  disposables.push(baseGeo, baseMat);

  // 3. Outer subtle raised trim rails (4 parts) with contrasting rougher finish
  const railMat = new THREE.MeshStandardMaterial({
    color: '#B8956A',
    roughness: 0.78,
    metalness: 0.02,
  });
  disposables.push(railMat);

  const railLongGeo = new THREE.BoxGeometry(outerSpan + 0.04, 0.07, railWidth);
  const railSideGeo = new THREE.BoxGeometry(railWidth, 0.07, boardSpan + 0.04);
  disposables.push(railLongGeo, railSideGeo);

  const northRail = new THREE.Mesh(railLongGeo, railMat);
  northRail.position.set(0, -0.015, -railOffset);
  northRail.receiveShadow = !isSoftwareGl;

  const southRail = new THREE.Mesh(railLongGeo, railMat);
  southRail.position.set(0, -0.015, railOffset);
  southRail.receiveShadow = !isSoftwareGl;

  const westRail = new THREE.Mesh(railSideGeo, railMat);
  westRail.position.set(-railOffset, -0.015, 0);
  westRail.receiveShadow = !isSoftwareGl;

  const eastRail = new THREE.Mesh(railSideGeo, railMat);
  eastRail.position.set(railOffset, -0.015, 0);
  eastRail.receiveShadow = !isSoftwareGl;

  group.add(northRail, southRail, westRail, eastRail);

  // 4. Recessed 10x10 grid mat sitting cleanly at y = 0.00 (blocks rest at y = 0.5)
  const gridGeo = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE);
  const gridMat = new THREE.MeshStandardMaterial({
    map: boardTex,
    roughness: 0.85,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const gridMesh = new THREE.Mesh(gridGeo, gridMat);
  gridMesh.rotation.x = -Math.PI / 2;
  gridMesh.position.y = 0.002;
  gridMesh.receiveShadow = !isSoftwareGl;
  gridMesh.userData.isBoard = true;
  group.add(gridMesh);
  disposables.push(gridGeo, gridMat);

  // 5. Front direction accent plate ("앞 (정면)") mounted on the +Z rail
  const badgeGeo = new THREE.BoxGeometry(1.6, 0.045, 0.3);
  const badgeSideMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.35,
    metalness: 0.25,
  });
  const badgeTopMat = new THREE.MeshStandardMaterial({
    map: frontBadgeTex,
    roughness: 0.4,
    metalness: 0.1,
  });
  const badgeMesh = new THREE.Mesh(badgeGeo, [
    badgeSideMat,
    badgeSideMat,
    badgeTopMat,
    badgeSideMat,
    badgeSideMat,
    badgeSideMat,
  ]);
  badgeMesh.position.set(0, 0.025, railOffset);
  group.add(badgeMesh);
  disposables.push(badgeGeo, badgeSideMat, badgeTopMat);

  // 6. 4 corner non-slip slate rubber feet under the tray
  const footGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.04, 16);
  const footMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.9,
    metalness: 0.05,
  });
  const footPos = boardSpan / 2 - 0.1;
  const footOffsets = [
    [-footPos, -footPos],
    [footPos, -footPos],
    [-footPos, footPos],
    [footPos, footPos],
  ];
  for (const [fx, fz] of footOffsets) {
    const foot = new THREE.Mesh(footGeo, footMat);
    foot.position.set(fx, -0.24, fz);
    group.add(foot);
  }
  disposables.push(footGeo, footMat);

  return { group, raycastSurface: gridMesh, disposables };
}
