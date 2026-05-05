import React, { useEffect, useRef, useState } from 'react';
import { useGame } from './hooks/useGame.js';
import GameMap from './components/GameMap.js';
import { BUILTIN_RESOURCES } from './definitions/ResourceDef.js';
import { BUILTIN_RECIPES } from './definitions/RecipeDef.js';
import { BUILTIN_BUILDINGS } from './definitions/BuildingDef.js';

type Tab = '背包' | '制作' | '建筑' | '日志';

export default function App() {
  const { state, initGame, stopGame, movePlayer, gatherEntity, interactBuilding, removeBuilding, craft, placeBuildingAt } = useGame();
  const [tab, setTab] = useState<Tab>('背包');
  const [sideOpen, setSideOpen] = useState(true);
  const sideRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initGame();
    return () => stopGame();
  }, [initGame, stopGame]);

  const fmt = (n: number) => Math.floor(n);

  return (
    <div className="app-layout">
      {/* 顶部状态栏 */}
      <header className="top-bar">
        <h1 className="logo">CraftWorld</h1>
        <div className="top-stats">
          <span className="stat-chip hp">❤ {fmt(state.hp)}</span>
          <span className="stat-chip hunger">🍖 {fmt(state.hunger)}</span>
          <span className="stat-chip time">⏱ {fmt(state.time)}s</span>
          <span className="stat-chip pos">📍 {fmt(state.playerX)},{fmt(state.playerY)}</span>
        </div>
        <button className="toggle-sidebar" onClick={() => setSideOpen(o => !o)}>
          {sideOpen ? '▶' : '◀'}
        </button>
      </header>

      {/* 主区域 */}
      <div className="main-area">
        {/* 2D 地图 */}
        <div className="map-container">
          <GameMap
            state={state}
            onMove={movePlayer}
            onGather={gatherEntity}
            onInteract={interactBuilding}
            onRemoveBuilding={removeBuilding}
            onCraft={craft}
            onPlaceBuilding={placeBuildingAt}
          />
        </div>

        {/* 侧边栏 */}
        <aside ref={sideRef} className={`sidebar ${sideOpen ? 'open' : 'closed'}`}>
          <nav className="tab-bar">
            {(['背包', '制作', '建筑', '日志'] as Tab[]).map(t => (
              <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </nav>

          <div className="tab-content">
            {tab === '背包' && (
              <div className="panel-scroll">
                <h3>资源</h3>
                {Object.keys(state.inventory).length === 0
                  ? <div className="empty-hint">采集一些资源吧！</div>
                  : Object.entries(state.inventory).map(([id, amt]) => (
                    <div key={id} className="res-row">
                      <span className="res-icon">{iconFor(id)}</span>
                      <span className="res-name">{BUILTIN_RESOURCES[id]?.name ?? id}</span>
                      <span className="res-amt">{fmt(amt)}</span>
                    </div>
                  ))}

                <h3>附近资源</h3>
                {state.entities.filter(e => e.type === 'resource' && (e.amount ?? 0) > 0).length === 0
                  ? <div className="empty-hint">附近没有资源</div>
                  : state.entities.filter(e => e.type === 'resource' && (e.amount ?? 0) > 0).map(e => (
                    <div key={e.id} className="res-row">
                      <span className="res-icon">{iconFor(e.resourceId ?? '')}</span>
                      <span className="res-name">{BUILTIN_RESOURCES[e.resourceId ?? '']?.name ?? e.resourceId}</span>
                      <span className="res-amt">{fmt(e.amount ?? 0)}</span>
                      <button className="mini-btn" onClick={() => gatherEntity(e.id)}>采</button>
                    </div>
                  ))}
              </div>
            )}

            {tab === '制作' && (
              <div className="panel-scroll">
                {state.craftingQueue.length > 0 && (
                  <>
                    <h3>制作队列</h3>
                    {state.craftingQueue.map((j, i) => (
                      <div key={i} className="craft-progress">
                        <span>{BUILTIN_RECIPES[j.recipeId]?.name ?? j.recipeId}</span>
                        <div className="pbar"><div className="pfill" style={{ width: `${j.progress * 100}%` }} /></div>
                      </div>
                    ))}
                  </>
                )}
                <h3>配方</h3>
                {Object.values(BUILTIN_RECIPES).map(r => {
                  const ok = Object.entries(r.inputs).every(([id, a]) => (state.inventory[id] ?? 0) >= a);
                  return (
                    <div key={r.id} className={`recipe-row ${ok ? '' : 'no-mat'}`}>
                      <div className="recipe-header">{r.name}</div>
                      <div className="recipe-io">
                        {Object.entries(r.inputs).map(([id, a]) => (
                          <span key={id} className={`io-item ${(state.inventory[id] ?? 0) >= a ? 'have' : 'need'}`}>
                            {BUILTIN_RESOURCES[id]?.name ?? id}×{a}
                          </span>
                        ))}
                        <span className="io-arrow">→</span>
                        {Object.entries(r.outputs).map(([id, a]) => (
                          <span key={id} className="io-item prod">{BUILTIN_RESOURCES[id]?.name ?? id}×{a}</span>
                        ))}
                        <span className="io-time">{r.duration}s</span>
                      </div>
                      <button className="mini-btn" disabled={!ok} onClick={() => craft(r.id)}>制作</button>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === '建筑' && (
              <div className="panel-scroll">
                {state.entities.filter(e => e.type === 'building').length === 0
                  ? <div className="empty-hint">暂无建筑</div>
                  : state.entities.filter(e => e.type === 'building').map(e => (
                    <div key={e.id} className="bld-row">
                      <span className="bld-name">{BUILTIN_BUILDINGS[e.blueprintId ?? '']?.name ?? e.blueprintId}</span>
                      <span className="bld-hp">❤{fmt(e.hp ?? 0)}</span>
                      <span className="bld-pos">({fmt(e.x)},{fmt(e.y)})</span>
                      <button className="mini-btn danger" onClick={() => removeBuilding(e.id)}>拆</button>
                    </div>
                  ))}
                <h3>可建造</h3>
                {Object.values(BUILTIN_BUILDINGS).map(def => {
                  const ok = Object.entries(def.cost).every(([id, a]) => (state.inventory[id] ?? 0) >= a);
                  return (
                    <div key={def.id} className={`recipe-row ${ok ? '' : 'no-mat'}`}>
                      <span>{def.name}</span>
                      <span className="bld-cost">
                        {Object.entries(def.cost).map(([id, a]) => (
                          <span key={id} className={`io-item ${(state.inventory[id] ?? 0) >= a ? 'have' : 'need'}`}>
                            {BUILTIN_RESOURCES[id]?.name ?? id}×{a}
                          </span>
                        ))}
                      </span>
                      <button className="mini-btn" disabled={!ok} onClick={() => placeBuildingAt(def.id, state.playerX, state.playerY - 2)}>建</button>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === '日志' && (
              <div className="panel-scroll log-panel">
                {state.log.length === 0
                  ? <div className="empty-hint">暂无日志</div>
                  : [...state.log].reverse().map((msg, i) => (
                    <div key={i} className="log-line">{msg}</div>
                  ))}
              </div>
            )}
          </div>

          {/* 控制提示 */}
          <div className="help-tip">
            <span>WASD/方向键移动</span>
            <span>左键点击交互</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

function iconFor(id: string): string {
  switch (id) {
    case 'wood': return '🪵';
    case 'stone': return '🪨';
    case 'iron_ore': return '⛏️';
    case 'iron_ingot': return '🔩';
    case 'coal': return '🪨';
    case 'berry': return '🫐';
    case 'plank': return '📋';
    case 'pickaxe': return '⛏️';
    default: return '📦';
  }
}
