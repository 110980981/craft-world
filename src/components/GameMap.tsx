import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { UIState, EntityInfo } from '../hooks/useGame.js';
import { BUILTIN_RESOURCES } from '../definitions/ResourceDef.js';
import { BUILTIN_BUILDINGS } from '../definitions/BuildingDef.js';
import { BUILTIN_RECIPES } from '../definitions/RecipeDef.js';

const TILE = 48;
const HALF_TILE = TILE / 2;

interface ContextAction {
  label: string;
  action: () => void;
}

interface ContextMenu {
  visible: boolean;
  screenX: number;
  screenY: number;
  items: ContextAction[];
}

interface Props {
  state: UIState;
  onMove: (x: number, y: number) => void;
  onGather: (entityId: number) => void;
  onInteract: (entityId: number) => void;
  onRemoveBuilding: (entityId: number) => void;
  onCraft: (recipeId: string) => void;
  onPlaceBuilding: (blueprintId: string, x: number, y: number) => void;
}

export default function GameMap({ state, onMove, onGather, onInteract, onRemoveBuilding, onCraft, onPlaceBuilding }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef(0);
  const [ctxMenu, setCtxMenu] = useState<ContextMenu>({ visible: false, screenX: 0, screenY: 0, items: [] });
  const [showBuildSub, setShowBuildSub] = useState(false);
  const buildTargetRef = useRef({ x: 0, y: 0 });

  // Hash function for tile color
  const tileHash = (x: number, y: number) => ((x * 31 + y * 71) * 13) & 0xffff;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const camX = state.playerX * TILE - W / 2;
    const camY = state.playerY * TILE - H / 2;

    ctx.clearRect(0, 0, W, H);

    // ── Ground tiles ──
    const startTX = Math.floor(camX / TILE) - 1;
    const startTY = Math.floor(camY / TILE) - 1;
    const endTX = Math.ceil((camX + W) / TILE) + 1;
    const endTY = Math.ceil((camY + H) / TILE) + 1;

    for (let tx = startTX; tx <= endTX; tx++) {
      for (let ty = startTY; ty <= endTY; ty++) {
        const sx = tx * TILE - camX;
        const sy = ty * TILE - camY;
        const h = tileHash(tx, ty) % 60;
        const shade = 80 + (h % 20);
        // Grass with variation, stone patches
        const isStone = (tileHash(tx + 100, ty + 200) % 100) < 8;
        ctx.fillStyle = isStone ? `rgb(${shade+20},${shade+15},${shade+5})` : `rgb(60,${shade+60},40)`;
        ctx.fillRect(sx, sy, TILE, TILE);
        // Subtle grid
        ctx.strokeStyle = 'rgba(0,0,0,0.06)';
        ctx.strokeRect(sx, sy, TILE, TILE);
      }
    }

    // ── Entities ──
    for (const e of state.entities) {
      const sx = e.x * TILE - camX;
      const sy = e.y * TILE - camY;
      if (sx < -TILE || sx > W + TILE || sy < -TILE || sy > H + TILE) continue;

      if (e.type === 'resource') {
        drawResource(ctx, e, sx, sy);
      } else if (e.type === 'building') {
        drawBuilding(ctx, e, sx, sy);
      }
    }

    // ── Player ──
    const px = state.playerX * TILE - camX;
    const py = state.playerY * TILE - camY;
    ctx.save();
    ctx.shadowBlur = 12;
    ctx.shadowColor = 'rgba(255,255,255,0.3)';
    ctx.fillStyle = '#3498db';
    ctx.beginPath();
    ctx.arc(px + HALF_TILE, py + HALF_TILE, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('你', px + HALF_TILE, py + HALF_TILE);
  }, [state]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Resize
  useEffect(() => {
    const onResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const parent = canvas.parentElement!;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
      draw();
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [draw]);

  // Convert screen to world coords
  const screenToWorld = useCallback((screenX: number, screenY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const camX = state.playerX * TILE - canvas.width / 2;
    const camY = state.playerY * TILE - canvas.height / 2;
    return {
      x: (screenX - rect.left + camX) / TILE,
      y: (screenY - rect.top + camY) / TILE,
    };
  }, [state.playerX, state.playerY]);

  // Hit test - find entity at world coords
  const hitTest = useCallback((wx: number, wy: number): EntityInfo | null => {
    for (const e of state.entities) {
      const dx = wx - e.x;
      const dy = wy - e.y;
      if (dx * dx + dy * dy < 1.5) return e;
    }
    return null;
  }, [state.entities]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX;
    const screenY = e.clientY;
    const { x: wx, y: wy } = screenToWorld(screenX, screenY);

    const hit = hitTest(wx, wy);
    buildTargetRef.current = { x: Math.round(wx), y: Math.round(wy) };
    setShowBuildSub(false);

    if (hit) {
      const items: ContextAction[] = [];

      if (hit.type === 'resource') {
        items.push({ label: `采集${BUILTIN_RESOURCES[hit.resourceId ?? '']?.name ?? hit.resourceId}`, action: () => onGather(hit.id) });
      } else if (hit.type === 'building') {
        items.push({ label: `互动`, action: () => onInteract(hit.id) });
        items.push({ label: `拆除`, action: () => onRemoveBuilding(hit.id) });
      }

      setCtxMenu({ visible: true, screenX, screenY, items });
    } else {
      // Ground click → move
      const items: ContextAction[] = [
        { label: '移动到这里', action: () => onMove(Math.round(wx), Math.round(wy)) },
        { label: '建造...', action: () => setShowBuildSub(true) },
      ];
      setCtxMenu({ visible: true, screenX, screenY, items });
    }
  }, [screenToWorld, hitTest, onMove, onGather, onInteract, onRemoveBuilding]);

  const closeMenu = () => {
    setCtxMenu({ visible: false, screenX: 0, screenY: 0, items: [] });
    setShowBuildSub(false);
  };

  // Keyboard movement
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const step = 1;
      let dx = 0, dy = 0;
      switch (ev.key) {
        case 'w': case 'W': case 'ArrowUp': dy = -step; break;
        case 's': case 'S': case 'ArrowDown': dy = step; break;
        case 'a': case 'A': case 'ArrowLeft': dx = -step; break;
        case 'd': case 'D': case 'ArrowRight': dx = step; break;
        default: return;
      }
      ev.preventDefault();
      onMove(state.playerX + dx, state.playerY + dy);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.playerX, state.playerY, onMove]);

  return (
    <div className="map-wrapper" onClick={closeMenu}>
      <canvas ref={canvasRef} className="game-canvas" onClick={e => { e.stopPropagation(); handleClick(e); }} />

      {/* Context menu */}
      {ctxMenu.visible && !showBuildSub && (
        <div
          className="ctx-menu"
          style={{ left: ctxMenu.screenX, top: ctxMenu.screenY }}
          onClick={e => e.stopPropagation()}
        >
          {ctxMenu.items.map((item, i) => (
            <button key={i} className="ctx-btn" onClick={() => { item.action(); closeMenu(); }}>
              {item.label}
            </button>
          ))}
          <button className="ctx-btn ctx-cancel" onClick={closeMenu}>取消</button>
        </div>
      )}

      {/* Build submenu */}
      {ctxMenu.visible && showBuildSub && (
        <div
          className="ctx-menu build-menu"
          style={{ left: ctxMenu.screenX, top: ctxMenu.screenY }}
          onClick={e => e.stopPropagation()}
        >
          <div className="ctx-title">选择建筑</div>
          {Object.values(BUILTIN_BUILDINGS).map(def => {
            const missing = Object.entries(def.cost).some(
              ([id, amt]) => (state.inventory[id] ?? 0) < amt
            );
            return (
              <button
                key={def.id}
                className={`ctx-btn ${missing ? 'ctx-disabled' : ''}`}
                disabled={missing}
                onClick={() => {
                  onPlaceBuilding(def.id, buildTargetRef.current.x, buildTargetRef.current.y);
                  closeMenu();
                }}
              >
                {def.name}
                <span className="ctx-cost">
                  {Object.entries(def.cost).map(([id, amt]) =>
                    ` ${BUILTIN_RESOURCES[id]?.name ?? id}x${amt}`
                  )}
                </span>
              </button>
            );
          })}
          <button className="ctx-btn ctx-cancel" onClick={closeMenu}>取消</button>
        </div>
      )}
    </div>
  );
}

// ── Drawing helpers ──

function drawResource(ctx: CanvasRenderingContext2D, e: EntityInfo, sx: number, sy: number) {
  const cx = sx + HALF_TILE;
  const cy = sy + HALF_TILE;
  ctx.save();

  switch (e.resourceId) {
    case 'wood': {
      // Pine tree
      ctx.fillStyle = '#5d4e37';
      ctx.fillRect(cx - 4, cy + 6, 8, 12);
      ctx.fillStyle = '#2d8a4e';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx - 16, cy + 6);
      ctx.lineTo(cx + 16, cy + 6);
      ctx.fill();
      ctx.fillStyle = '#3aa85e';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 24);
      ctx.lineTo(cx - 12, cy - 2);
      ctx.lineTo(cx + 12, cy - 2);
      ctx.fill();
      break;
    }
    case 'stone': {
      ctx.fillStyle = '#7f8c8d';
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 8);
      ctx.lineTo(cx - 8, cy - 8);
      ctx.lineTo(cx + 6, cy - 12);
      ctx.lineTo(cx + 14, cy - 2);
      ctx.lineTo(cx + 10, cy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#95a5a6';
      ctx.beginPath();
      ctx.ellipse(cx + 2, cy - 2, 4, 6, 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'iron_ore': {
      ctx.fillStyle = '#6c7a89';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d35400';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e67e22';
      ctx.beginPath();
      ctx.arc(cx + 3, cy + 2, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'berry': {
      ctx.fillStyle = '#27ae60';
      ctx.beginPath();
      ctx.arc(cx - 4, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e74c3c';
      ctx.beginPath();
      ctx.arc(cx - 8, cy - 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 6, cy + 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'coal': {
      ctx.fillStyle = '#2c3e50';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a252f';
      ctx.beginPath();
      ctx.arc(cx - 3, cy - 2, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      ctx.fillStyle = '#f1c40f';
      ctx.fillRect(sx + 8, sy + 8, TILE - 16, TILE - 16);
    }
  }

  ctx.restore();
}

function drawBuilding(ctx: CanvasRenderingContext2D, e: EntityInfo, sx: number, sy: number) {
  const cx = sx + HALF_TILE;
  const cy = sy + HALF_TILE;
  ctx.save();

  const def = BUILTIN_BUILDINGS[e.blueprintId ?? ''];
  const w = (def?.width ?? 2) * TILE;
  const h = (def?.height ?? 2) * TILE;

  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(cx - w / 2 + 3, cy - h / 2 + 3, w, h);

  switch (e.blueprintId) {
    case 'workbench': {
      ctx.fillStyle = '#8e44ad';
      ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
      ctx.fillStyle = '#9b59b6';
      ctx.fillRect(cx - 10, cy - 8, 20, 16);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('工', cx, cy + 1);
      break;
    }
    case 'furnace': {
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(cx - 8, cy - h / 2 + 4, 16, h - 8);
      ctx.fillStyle = '#f39c12';
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'chest': {
      ctx.fillStyle = '#6c3483';
      ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
      ctx.fillStyle = '#f1c40f';
      ctx.fillRect(cx - 2, cy - 3, 4, 6);
      break;
    }
    case 'auto_collector': {
      ctx.fillStyle = '#1abc9c';
      ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
      ctx.strokeStyle = '#16a085';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - w / 2 + 4, cy - h / 2 + 4, w - 8, h - 8);
      ctx.fillStyle = '#fff';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('↻', cx, cy);
      break;
    }
    default: {
      ctx.fillStyle = '#7f8c8d';
      ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    }
  }

  ctx.restore();
}
