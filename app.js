/* ==========================================================================
   LEGO Batman: Legacy of the Dark Knight — Interactive Guide Controller
   - LocalStorage progress persistence + JSON export/import
   - Instant multi-section search with highlight & jump navigation
   - Mobile/Tablet/Desktop tab routing with hash sync
   - Spoiler shield, Theme toggle, Glossary modal
   ========================================================================== */

(() => {
  "use strict";

  const DATA = window.GUIDE_DATA;
  if (!DATA) return;

  const STORAGE_KEY = "lego_batman_lotdk_progress_v1";
  const THEME_KEY = "lego_batman_lotdk_theme_v1";
  const SPOILER_KEY = "lego_batman_lotdk_spoiler_v1";

  const VALID_TABS = ["overview", "missions", "collectibles", "sides", "controls", "lore"];

  const state = {
    checked: loadChecked(),
    activeTab: "overview",
    chapterFilter: "all",
    redBrickFilter: "all",
    batcaveFilter: "all",
    loreFilter: "all",
  };

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadChecked() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveChecked() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.checked));
    } catch {
      /* ignore storage quota errors */
    }
  }

  function isChecked(id) {
    return Boolean(state.checked[id]);
  }

  function toggleChecked(id, value) {
    if (value) {
      state.checked[id] = true;
    } else {
      delete state.checked[id];
    }
    saveChecked();
    updateProgressUI();
  }

  /* ------------------------------------------------------------------------
     Render Functions
     ------------------------------------------------------------------------ */
  function renderMissions() {
    const container = document.getElementById("missions-container");
    if (!container) return;

    const filteredChapters =
      state.chapterFilter === "all"
        ? DATA.chapters
        : DATA.chapters.filter((ch) => ch.id === state.chapterFilter);

    container.innerHTML = filteredChapters
      .map((ch, idx) => {
        const total = ch.missions.length;
        const done = ch.missions.filter((m) => isChecked(m.id)).length;
        const openAttr = state.chapterFilter !== "all" || idx < 2 ? " open" : "";
        const spoilerCls = ch.spoiler ? " spoiler-sensitive" : "";

        const missionsHtml = ch.missions
          .map((m) => {
            const checked = isChecked(m.id);
            const badges = m.collectibles
              .map((c) => {
                let cls = "neutral";
                if (c.includes("레드 브릭")) cls = "red";
                else if (c.includes("트로피")) cls = "gold";
                else if (c.includes("웨인테크")) cls = "cyan";
                else if (c.includes("해금") || c.includes("합류")) cls = "emerald";
                return `<span class="badge ${cls}">${esc(c)}</span>`;
              })
              .join("");

            return `
              <article class="mission-item${checked ? " checked" : ""}${spoilerCls}" id="${esc(m.id)}" data-item-id="${esc(m.id)}">
                <div class="mission-head">
                  <label class="check-wrap" aria-label="${esc(m.nameKo)} 완료 표시">
                    <input type="checkbox" class="check-input" data-check-id="${esc(m.id)}" ${checked ? "checked" : ""}>
                  </label>
                  <div class="mission-info">
                    <h3 class="mission-name">${esc(m.nameKo)}<span class="en-term">${esc(m.nameEn)}</span></h3>
                    <div class="mission-substeps">진행: ${esc(m.substeps)}</div>
                    <div class="mission-collect-tags">${badges}</div>
                    <p class="mission-guide">${esc(m.guide)}</p>
                    <div class="mission-tip"><strong>💡 공략 팁:</strong> ${esc(m.tip)}</div>
                  </div>
                </div>
              </article>
            `;
          })
          .join("");

        return `
          <details class="chapter-block" data-chapter-id="${esc(ch.id)}"${openAttr}>
            <summary class="chapter-summary">
              <div class="chapter-summary-left">
                <div class="chapter-kicker">
                  <span class="badge gold">${esc(ch.tag)}</span>
                  <span class="badge ${done === total ? "emerald" : "neutral"}">${done} / ${total} 완료</span>
                  ${ch.spoiler ? '<span class="badge violet">후반 스포일러</span>' : ""}
                </div>
                <span class="chapter-title">${esc(ch.titleKo)}</span>
              </div>
              <span class="chapter-chevron" aria-hidden="true">▾</span>
            </summary>
            <div class="chapter-body">
              <p class="chapter-intro">${esc(ch.themeNote)}</p>
              <div class="mission-list">${missionsHtml}</div>
            </div>
          </details>
        `;
      })
      .join("");
  }

  function renderBosses() {
    const container = document.getElementById("bosses-container");
    if (!container) return;

    container.innerHTML = DATA.bosses
      .map((b) => {
        const spoilerCls = b.spoiler ? " spoiler-sensitive" : "";
        return `
          <article class="boss-card${spoilerCls}" id="${esc(b.id)}">
            <div class="boss-head">
              <div>
                <h3 class="boss-name">${esc(b.nameKo)}<span class="en-term">${esc(b.nameEn)}</span></h3>
              </div>
              <div style="display:flex; gap:5px; flex-wrap:wrap; justify-content:flex-end;">
                <span class="badge cyan">${esc(b.chapter)}</span>
                <span class="badge gold">${esc(b.difficulty)}</span>
              </div>
            </div>
            <ul class="boss-points">
              ${b.points.map((p) => `<li>${esc(p)}</li>`).join("")}
            </ul>
          </article>
        `;
      })
      .join("");
  }

  function renderReferences() {
    const grid = document.getElementById("references-grid");
    if (!grid || !DATA.referenceLinks) return;

    grid.innerHTML = DATA.referenceLinks
      .map(
        (ref) => `
        <a class="ref-card" href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">
          <div class="ref-card-top">
            <span class="badge ${esc(ref.color)}">${esc(ref.badge)}</span>
            <span class="ref-card-ext" aria-hidden="true">↗</span>
          </div>
          <div class="ref-card-name">${esc(ref.name)}</div>
          <p class="ref-card-desc">${esc(ref.desc)}</p>
          <span class="ref-card-domain">${esc(ref.domain)}</span>
        </a>
      `
      )
      .join("");
  }

  function renderUpgradeSystem() {
    const gbEl = document.getElementById("goldbrick-checklist-container");
    const orderEl = document.getElementById("skill-build-order-container");
    const wtTiersEl = document.getElementById("workbench-tiers-list");
    const bmWbBody = document.getElementById("batman-workbench-body");
    const combatEl = document.getElementById("skill-tree-combat");
    const exploreEl = document.getElementById("skill-tree-exploration");
    const wbLocBody = document.getElementById("workbench-locations-body");

    if (gbEl && DATA.goldBrickChecklist) {
      gbEl.innerHTML = DATA.goldBrickChecklist
        .map((item) => {
          const checked = isChecked(item.id);
          return `
            <article class="batcave-item${checked ? " checked" : ""}" id="${esc(item.id)}" data-item-id="${esc(item.id)}">
              <label class="check-wrap" aria-label="${esc(item.title)} 체크">
                <input type="checkbox" class="check-input" data-check-id="${esc(item.id)}" ${checked ? "checked" : ""}>
              </label>
              <div style="min-width:0; flex:1;">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:3px;">
                  <span class="badge gold">${esc(item.stage)}</span>
                  <span class="badge emerald">${esc(item.reward)}</span>
                </div>
                <div class="batcave-title">${esc(item.title)}</div>
                <p class="batcave-desc">${esc(item.howTo)}</p>
              </div>
            </article>
          `;
        })
        .join("");
    }

    if (orderEl && DATA.skillBuildOrder) {
      orderEl.innerHTML = DATA.skillBuildOrder
        .map(
          (step) => `
          <article class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
              <h3 style="margin:0; font-size:0.96rem; font-weight:900;">${esc(step.phase)}</h3>
              <span class="badge ${esc(step.color)}">${esc(step.timing)}</span>
            </div>
            <ul class="char-gadget-list">
              ${step.order.map((line) => `<li>${esc(line)}</li>`).join("")}
            </ul>
          </article>
        `
        )
        .join("");
    }

    if (wtTiersEl && DATA.workbenchTiers) {
      wtTiersEl.innerHTML = DATA.workbenchTiers
        .map(
          (t) => `
          <article class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
              <strong style="font-size:0.9rem;">${esc(t.tier)}</strong>
              <span class="badge ${esc(t.color)}">${esc(t.badge)}</span>
            </div>
            <p style="margin:0; font-size:0.81rem; color:var(--text-secondary);">${esc(t.desc)}</p>
          </article>
        `
        )
        .join("");
    }

    if (bmWbBody && DATA.batmanWorkbench16) {
      bmWbBody.innerHTML = DATA.batmanWorkbench16
        .map((item) => {
          const pColor =
            item.priority === "1순위"
              ? "emerald"
              : item.priority === "2순위"
              ? "gold"
              : item.priority === "기본"
              ? "neutral"
              : "cyan";
          return `
            <tr>
              <td><span class="badge ${pColor}">${esc(item.priority)}</span></td>
              <td><span class="badge neutral">${esc(item.tool)}</span></td>
              <td><strong>${esc(item.name)}</strong></td>
              <td><span class="badge gold">${esc(item.cost)}</span></td>
              <td>${esc(item.desc)}</td>
            </tr>
          `;
        })
        .join("");
    }

    const renderSkillList = (list) =>
      list
        .map(
          (sk) => `
          <div style="padding:7px 0; border-bottom:1px solid var(--border-subtle);">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <strong style="font-size:0.85rem;">${esc(sk.name)}</strong>
              <span class="badge gold">${esc(sk.tier || "1 브릭")}</span>
            </div>
            <p style="margin:2px 0 0; font-size:0.8rem; color:var(--text-secondary);">${esc(sk.desc)}</p>
          </div>
        `
        )
        .join("");

    if (combatEl && DATA.skillTreeCombat) {
      combatEl.innerHTML = renderSkillList(DATA.skillTreeCombat);
    }
    if (exploreEl && DATA.skillTreeExploration) {
      exploreEl.innerHTML = renderSkillList(DATA.skillTreeExploration);
    }

    if (wbLocBody && DATA.workbenchLocations) {
      wbLocBody.innerHTML = DATA.workbenchLocations
        .map(
          (w) => `
          <tr>
            <td><strong>${esc(w.name)}</strong></td>
            <td><span class="badge cyan">${esc(w.area)}</span></td>
            <td>${esc(w.detail)}</td>
          </tr>
        `
        )
        .join("");
    }
  }

  function renderCollectibleTotals() {
    const grid = document.getElementById("collectible-totals-grid");
    if (!grid) return;
    grid.innerHTML = DATA.collectibleTotals
      .map(
        (t) => `
        <div class="metric-tile">
          <span class="metric-num">${esc(t.num)}</span>
          <span class="metric-label">${esc(t.label)}</span>
          <span class="metric-note">${esc(t.note)}</span>
        </div>
      `
      )
      .join("");
  }

  function renderRedBricks() {
    const container = document.getElementById("redbricks-container");
    if (!container) return;

    const list =
      state.redBrickFilter === "all"
        ? DATA.redBricks
        : DATA.redBricks.filter((rb) => rb.type === state.redBrickFilter);

    container.innerHTML = list
      .map((rb) => {
        const checked = isChecked(rb.id);
        return `
          <article class="brick-card${checked ? " checked" : ""}" id="${esc(rb.id)}" data-item-id="${esc(rb.id)}">
            <label class="check-wrap" aria-label="${esc(rb.nameKo)} 레드 브릭 체크">
              <input type="checkbox" class="check-input" data-check-id="${esc(rb.id)}" ${checked ? "checked" : ""}>
            </label>
            <div style="min-width:0; flex:1;">
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span class="brick-swatch" aria-hidden="true"></span>
                <h3 class="brick-title">${esc(rb.nameKo)}<span class="en-term">${esc(rb.nameEn)}</span></h3>
                <span class="badge ${rb.type === "story" ? "red" : "gold"}">${esc(rb.cost)}</span>
              </div>
              <div class="brick-loc">📍 ${esc(rb.location)}</div>
              <p class="brick-eff">${esc(rb.effect)}</p>
              ${rb.howTo ? `<div class="collect-how"><strong>🔍 획득 공략:</strong> ${esc(rb.howTo)}</div>` : ""}
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderStoryCollectibleTable() {
    const body = document.getElementById("story-collect-body");
    if (!body || !DATA.storyCollectibleTable) return;
    body.innerHTML = DATA.storyCollectibleTable
      .map(
        (row) => `
        <tr>
          <td><span class="badge gold">${esc(row.chapter)}</span></td>
          <td><strong>${esc(row.mission)}</strong></td>
          <td><span class="badge red">${esc(row.redBrick)}</span></td>
          <td>${esc(row.trophyTheme)}</td>
          <td>${esc(row.caches)}</td>
          <td>${esc(row.freePlayKey)}</td>
        </tr>
      `
      )
      .join("");
  }

  function renderDistricts() {
    const container = document.getElementById("districts-container");
    if (!container) return;

    container.innerHTML = DATA.districts
      .map((d) => {
        const checked = isChecked(d.id);
        return `
          <article class="district-card${checked ? " checked" : ""}" id="${esc(d.id)}" data-item-id="${esc(d.id)}">
            <div class="district-top">
              <div class="district-title-row">
                <label class="check-wrap" aria-label="${esc(d.nameKo)} 구역 타워/수집 완료 체크">
                  <input type="checkbox" class="check-input" data-check-id="${esc(d.id)}" ${checked ? "checked" : ""}>
                </label>
                <div>
                  <h3 class="district-name">${esc(d.nameKo)}</h3>
                  <span class="en-term" style="margin-left:0;">${esc(d.nameEn)}</span>
                </div>
              </div>
              <div style="display:flex; gap:5px; flex-wrap:wrap; justify-content:flex-end;">
                <span class="badge gold">목표 ${d.points}개</span>
                ${d.batSymbols > 0 ? `<span class="badge red">심볼 ${d.batSymbols}</span>` : ""}
              </div>
            </div>
            ${d.trophySet ? `<p class="district-meta"><strong>🏆 구역 트로피 세트:</strong> ${esc(d.trophySet)}</p>` : ""}
            <p class="district-meta"><strong>📡 통신 타워:</strong> ${esc(d.tower)}</p>
            <p class="district-meta"><strong>⭐ 핵심 포인트:</strong> ${esc(d.highlights)}</p>
          </article>
        `;
      })
      .join("");

    const symGrid = document.getElementById("bat-symbol-grid");
    if (symGrid) {
      symGrid.innerHTML = DATA.districts
        .filter((d) => d.batSymbols > 0)
        .map(
          (d) => `
          <div class="bat-symbol-chip">
            <span>${esc(d.nameKo)}</span>
            <strong style="color:var(--gold);">${d.batSymbols}개</strong>
          </div>
        `
        )
        .join("");
    }
  }

  function renderBatcaveCollectibles() {
    const container = document.getElementById("batcave-container");
    if (!container || !DATA.batcaveCollectibles) return;

    const list =
      state.batcaveFilter === "all"
        ? DATA.batcaveCollectibles
        : DATA.batcaveCollectibles.filter((item) => item.group === state.batcaveFilter);

    container.innerHTML = list
      .map((item) => {
        const checked = isChecked(item.id);
        const tag = item.group === "cache" ? "웨인테크" : "미니키트";
        const tagCls = item.group === "cache" ? "cyan" : "gold";
        return `
          <article class="batcave-item${checked ? " checked" : ""}" id="${esc(item.id)}" data-item-id="${esc(item.id)}">
            <label class="check-wrap" aria-label="배트케이브 수집품 ${esc(item.num)} 체크">
              <input type="checkbox" class="check-input" data-check-id="${esc(item.id)}" ${checked ? "checked" : ""}>
            </label>
            <div style="min-width:0; flex:1;">
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span class="badge ${tagCls}">#${esc(item.num)} ${tag}</span>
                <span class="batcave-title">${esc(item.title)}</span>
              </div>
              <p class="batcave-desc">${esc(item.desc)}</p>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderPuzzleDeepGuides() {
    const wtEl = document.getElementById("waynetech-archetypes-list");
    const rrEl = document.getElementById("riddler-rooms-list");

    if (wtEl && DATA.wayneTechArchetypes) {
      wtEl.innerHTML = DATA.wayneTechArchetypes
        .map(
          (item) => `
          <div style="margin-bottom:10px;">
            <strong style="font-size:0.88rem; color:var(--text-primary);">${esc(item.title)}</strong>
            <p style="margin:3px 0 0; font-size:0.82rem; color:var(--text-secondary);">${esc(item.desc)}</p>
          </div>
        `
        )
        .join("");
    }

    if (rrEl && DATA.riddlerRoomSteps) {
      rrEl.innerHTML = DATA.riddlerRoomSteps
        .map(
          (item) => `
          <div style="margin-bottom:10px;">
            <strong style="font-size:0.88rem; color:var(--text-primary);">${esc(item.step)}</strong>
            <p style="margin:3px 0 0; font-size:0.82rem; color:var(--text-secondary);">${esc(item.desc)}</p>
          </div>
        `
        )
        .join("");
    }
  }

  function renderSides() {
    const container = document.getElementById("sides-container");
    if (!container) return;

    container.innerHTML = DATA.sideMissions
      .map(
        (s) => `
        <article class="card" id="${esc(s.id)}">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px;">
            <div>
              <h3 style="margin:0; font-size:1.02rem; font-weight:900;">${esc(s.nameKo)}</h3>
              <div style="font-size:0.78rem; color:var(--cyan); font-weight:700; margin-top:2px;">${esc(s.nameEn)} · ${esc(s.giver)}</div>
            </div>
            <span class="badge ${esc(s.color)}">${esc(s.badge)}</span>
          </div>
          <ul class="char-gadget-list">
            ${s.details.map((line) => `<li>${esc(line)}</li>`).join("")}
          </ul>
        </article>
      `
      )
      .join("");
  }

  function renderControlsAndTech() {
    const vaderMapBody = document.getElementById("vader-mapping-body");
    const vaderDefBody = document.getElementById("vader-default-body");
    const rxBody = document.getElementById("rx9060xt-body");
    const footBody = document.getElementById("controls-foot-body");
    const vehBody = document.getElementById("controls-vehicle-body");
    const gfxBody = document.getElementById("pc-graphics-body");
    const charWrap = document.getElementById("characters-container");
    const diffWrap = document.getElementById("difficulties-container");

    if (vaderMapBody && DATA.vader5ProMapping) {
      vaderMapBody.innerHTML = DATA.vader5ProMapping
        .map(
          (m) => `
          <tr>
            <td><kbd>${esc(m.button)}</kbd></td>
            <td><span class="badge gold">${esc(m.mapTo)}</span></td>
            <td>${esc(m.why)}</td>
          </tr>
        `
        )
        .join("");
    }

    if (vaderDefBody && DATA.vader5ProDefault) {
      vaderDefBody.innerHTML = DATA.vader5ProDefault
        .map(
          (r) => `
          <tr>
            <td><strong>${esc(r.action)}</strong></td>
            <td><kbd>${esc(r.btn)}</kbd></td>
            <td>${esc(r.vehicle)}</td>
            <td>${esc(r.note)}</td>
          </tr>
        `
        )
        .join("");
    }

    if (rxBody && DATA.rx9060xtSettings) {
      rxBody.innerHTML = DATA.rx9060xtSettings
        .map(
          (g) => `
          <tr>
            <td><strong>${esc(g.setting)}</strong></td>
            <td><span class="badge emerald">${esc(g.v16)}</span></td>
            <td><span class="badge cyan">${esc(g.v8)}</span></td>
            <td>${esc(g.note)}</td>
          </tr>
        `
        )
        .join("");
    }

    if (footBody) {
      footBody.innerHTML = DATA.pcControlsFoot
        .map(
          (r) => `
          <tr>
            <td><strong>${esc(r.action)}</strong></td>
            <td><kbd>${esc(r.key)}</kbd></td>
            <td>${esc(r.note)}</td>
          </tr>
        `
        )
        .join("");
    }

    if (vehBody) {
      vehBody.innerHTML = DATA.pcControlsVehicle
        .map(
          (r) => `
          <tr>
            <td><strong>${esc(r.action)}</strong></td>
            <td><kbd>${esc(r.key)}</kbd></td>
            <td>${esc(r.note)}</td>
          </tr>
        `
        )
        .join("");
    }

    if (gfxBody) {
      gfxBody.innerHTML = DATA.pcGraphics
        .map(
          (g) => `
          <tr>
            <td><strong>${esc(g.setting)}</strong></td>
            <td><span class="badge cyan">${esc(g.rec)}</span></td>
            <td>${esc(g.reason)}</td>
          </tr>
        `
        )
        .join("");
    }

    if (charWrap) {
      charWrap.innerHTML = DATA.characters
        .map(
          (c) => `
          <article class="char-card">
            <div class="char-header">
              <div>
                <h3 class="char-name">${esc(c.nameKo)}<span class="en-term">${esc(c.nameEn)}</span></h3>
                <div style="font-size:0.79rem; color:var(--cyan); font-weight:700; margin-top:2px;">${esc(c.role)}</div>
              </div>
              <span class="badge gold">${esc(c.unlock)}</span>
            </div>
            <ul class="char-gadget-list">
              ${c.gadgets.map((g) => `<li>${esc(g)}</li>`).join("")}
            </ul>
            <div class="mission-tip" style="margin-top:auto;">
              <strong>🔧 작업대 우선 업그레이드:</strong> ${esc(c.mustUpgrade)}
            </div>
          </article>
        `
        )
        .join("");
    }

    if (diffWrap) {
      diffWrap.innerHTML = DATA.difficulties
        .map((d, idx) => {
          const bColor = idx === 0 ? "emerald" : idx === 1 ? "cyan" : idx === 2 ? "gold" : "red";
          return `
            <article class="card">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
                <h3 style="margin:0; font-size:1rem; font-weight:900;">${esc(d.nameKo)}<span class="en-term">${esc(d.nameEn)}</span></h3>
                <span class="badge ${bColor}">${esc(d.lives)}</span>
              </div>
              <div style="font-size:0.8rem; color:var(--gold); font-weight:700; margin-bottom:6px;">적 구성: ${esc(d.enemies)}</div>
              <p style="margin:0; font-size:0.85rem; color:var(--text-secondary);">${esc(d.desc)}</p>
            </article>
          `;
        })
        .join("");
    }
  }

  function renderLore() {
    const container = document.getElementById("lore-container");
    if (!container) return;

    const list =
      state.loreFilter === "all"
        ? DATA.loreItems
        : DATA.loreItems.filter((item) => item.category === state.loreFilter);

    container.innerHTML = list
      .map((item) => {
        const checked = isChecked(item.id);
        return `
          <article class="lore-card${checked ? " checked" : ""}" id="${esc(item.id)}" data-item-id="${esc(item.id)}">
            <div class="lore-top">
              <div style="display:flex; align-items:flex-start; gap:8px;">
                <label class="check-wrap" aria-label="${esc(item.titleKo)} 발견 빙고 체크">
                  <input type="checkbox" class="check-input" data-check-id="${esc(item.id)}" ${checked ? "checked" : ""}>
                </label>
                <div>
                  <h3 class="lore-title">${esc(item.titleKo)}</h3>
                  <div class="lore-source">📍 ${esc(item.source)}</div>
                </div>
              </div>
              <span class="badge gold">${esc(item.badge)}</span>
            </div>
            <p class="lore-desc">${esc(item.desc)}</p>
          </article>
        `;
      })
      .join("");

    const castBody = document.getElementById("voice-cast-body");
    if (castBody && DATA.voiceCast) {
      castBody.innerHTML = DATA.voiceCast
        .map(
          (v) => `
          <tr>
            <td><strong>${esc(v.role)}</strong></td>
            <td><span class="badge gold">${esc(v.actor)}</span></td>
            <td>${esc(v.note)}</td>
          </tr>
        `
        )
        .join("");
    }

    const mediaBody = document.getElementById("chapter-media-body");
    if (mediaBody && DATA.chapterMediaMap) {
      mediaBody.innerHTML = DATA.chapterMediaMap
        .map(
          (m) => `
          <tr>
            <td><span class="badge cyan">${esc(m.chapter)}</span></td>
            <td><strong>${esc(m.works)}</strong></td>
            <td>${esc(m.fun)}</td>
          </tr>
        `
        )
        .join("");
    }
  }

  function renderGlossary(query = "") {
    const listEl = document.getElementById("glossary-list");
    if (!listEl) return;
    const q = query.trim().toLowerCase();
    const items = DATA.glossary.filter(
      (g) =>
        !q ||
        g.ko.toLowerCase().includes(q) ||
        g.en.toLowerCase().includes(q) ||
        g.note.toLowerCase().includes(q)
    );

    if (!items.length) {
      listEl.innerHTML = '<p style="color:var(--text-muted); text-align:center; padding:18px 0;">일치하는 용어가 없습니다.</p>';
      return;
    }

    listEl.innerHTML = items
      .map(
        (g) => `
        <div class="glossary-item">
          <div>
            <span class="glossary-ko">${esc(g.ko)}</span>
            <span class="glossary-en">${esc(g.en)}</span>
          </div>
          <p class="glossary-note">${esc(g.note)}</p>
        </div>
      `
      )
      .join("");
  }

  /* ------------------------------------------------------------------------
     Progress Calculation & UI Sync
     ------------------------------------------------------------------------ */
  function updateProgressUI() {
    const allMissions = DATA.chapters.flatMap((c) => c.missions);
    const doneMissions = allMissions.filter((m) => isChecked(m.id)).length;
    const doneRedBricks = DATA.redBricks.filter((rb) => isChecked(rb.id)).length;
    const doneDistricts = DATA.districts.filter((d) => isChecked(d.id)).length;
    const gbList = DATA.goldBrickChecklist || [];
    const doneGb = gbList.filter((gb) => isChecked(gb.id)).length;
    const batcaveList = DATA.batcaveCollectibles || [];
    const doneBatcave = batcaveList.filter((bc) => isChecked(bc.id)).length;
    const doneLore = DATA.loreItems.filter((l) => isChecked(l.id)).length;

    const totalAll =
      allMissions.length +
      DATA.redBricks.length +
      DATA.districts.length +
      gbList.length +
      batcaveList.length +
      DATA.loreItems.length;
    const doneAll = doneMissions + doneRedBricks + doneDistricts + doneGb + doneBatcave + doneLore;
    const pct = totalAll > 0 ? Math.round((doneAll / totalAll) * 100) : 0;

    const setTxt = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setTxt("tracker-overall-pct", `${pct}%`);
    setTxt("count-missions", `${doneMissions} / ${allMissions.length}`);
    setTxt("count-redbricks", `${doneRedBricks} / ${DATA.redBricks.length}`);
    setTxt("count-districts", `${doneDistricts} / ${DATA.districts.length}`);
    setTxt("count-goldbricks", `${doneGb} / ${gbList.length}`);
    setTxt("count-batcave", `${doneBatcave} / ${batcaveList.length}`);
    setTxt("count-lore", `${doneLore} / ${DATA.loreItems.length}`);

    const bar = document.getElementById("tracker-overall-bar");
    const strip = document.getElementById("header-progress-fill");
    const aria = document.getElementById("tracker-overall-aria");
    if (bar) bar.style.width = `${pct}%`;
    if (strip) strip.style.width = `${pct}%`;
    if (aria) aria.setAttribute("aria-valuenow", String(pct));

    // Update chapter completion badges in DOM without re-collapsing open details
    DATA.chapters.forEach((ch) => {
      const detailsEl = document.querySelector(`details[data-chapter-id="${ch.id}"]`);
      if (!detailsEl) return;
      const done = ch.missions.filter((m) => isChecked(m.id)).length;
      const total = ch.missions.length;
      const badge = detailsEl.querySelector(".chapter-kicker .badge:nth-child(2)");
      if (badge) {
        badge.textContent = `${done} / ${total} 완료`;
        badge.className = `badge ${done === total ? "emerald" : "neutral"}`;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Tab Navigation
     ------------------------------------------------------------------------ */
  function switchTab(tabId, { pushHash = true, scrollTop = true } = {}) {
    if (!VALID_TABS.includes(tabId)) tabId = "overview";
    state.activeTab = tabId;

    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `panel-${tabId}`);
    });

    document.querySelectorAll("[data-tab]").forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.setAttribute("aria-selected", String(active));
    });

    if (pushHash && location.hash !== `#${tabId}`) {
      history.replaceState(null, "", `#${tabId}`);
    }
    if (scrollTop) {
      window.scrollTo(0, 0);
    }
  }

  /* ------------------------------------------------------------------------
     Global Cross-Site Search
     ------------------------------------------------------------------------ */
  function buildSearchIndex() {
    const idx = [];
    DATA.chapters.forEach((ch) => {
      ch.missions.forEach((m) => {
        idx.push({
          tab: "missions",
          targetId: m.id,
          category: `미션 · ${ch.tag}`,
          title: `${m.nameKo} (${m.nameEn})`,
          text: `${m.substeps} ${m.collectibles.join(" ")} ${m.guide} ${m.tip}`,
          chapterId: ch.id,
        });
      });
    });
    DATA.bosses.forEach((b) => {
      idx.push({
        tab: "missions",
        targetId: b.id,
        category: `보스 · ${b.chapter}`,
        title: `${b.nameKo} (${b.nameEn})`,
        text: b.points.join(" "),
      });
    });
    DATA.redBricks.forEach((rb) => {
      idx.push({
        tab: "collectibles",
        targetId: rb.id,
        category: "레드 브릭",
        title: `${rb.nameKo} (${rb.nameEn})`,
        text: `${rb.location} ${rb.cost} ${rb.effect} ${rb.howTo || ""}`,
      });
    });
    DATA.districts.forEach((d) => {
      idx.push({
        tab: "collectibles",
        targetId: d.id,
        category: "고담 구역 · 통신 타워",
        title: `${d.nameKo} (${d.nameEn})`,
        text: `${d.trophySet || ""} ${d.tower} ${d.highlights}`,
      });
    });
    (DATA.batcaveCollectibles || []).forEach((bc) => {
      idx.push({
        tab: "collectibles",
        targetId: bc.id,
        category: `배트케이브 #${bc.num}`,
        title: bc.title,
        text: bc.desc,
      });
    });
    (DATA.wayneTechArchetypes || []).forEach((w) => {
      idx.push({
        tab: "collectibles",
        targetId: "puzzle-deep-section",
        category: "웨인테크 해법",
        title: w.title,
        text: w.desc,
      });
    });
    (DATA.riddlerRoomSteps || []).forEach((r) => {
      idx.push({
        tab: "collectibles",
        targetId: "puzzle-deep-section",
        category: "리들러 퍼즐 룸",
        title: r.step,
        text: r.desc,
      });
    });
    (DATA.referenceLinks || []).forEach((ref) => {
      idx.push({
        tab: "overview",
        targetId: "references-section",
        category: "참고 사이트",
        title: ref.name,
        text: `${ref.domain} ${ref.desc}`,
      });
    });
    (DATA.goldBrickChecklist || []).forEach((g) => {
      idx.push({
        tab: "collectibles",
        targetId: g.id,
        category: `골드 브릭 · ${g.stage}`,
        title: `${g.title} (${g.reward})`,
        text: `골드 브릭 스킬 브릭 획득 공략 ${g.howTo}`,
      });
    });
    (DATA.skillBuildOrder || []).forEach((b) => {
      idx.push({
        tab: "collectibles",
        targetId: "skill-tech-section",
        category: "효율 스킬 테크",
        title: `${b.phase} (${b.timing})`,
        text: `스킬 테크 순서 추천 ${b.order.join(" ")}`,
      });
    });
    (DATA.batmanWorkbench16 || []).forEach((w) => {
      idx.push({
        tab: "collectibles",
        targetId: "workbench-tech-section",
        category: `작업대 · ${w.priority}`,
        title: `${w.name} [${w.cost}]`,
        text: `배트맨 작업대 웨인테크 칩 ${w.tool} ${w.desc}`,
      });
    });
    (DATA.skillTreeCombat || []).concat(DATA.skillTreeExploration || []).forEach((sk) => {
      idx.push({
        tab: "collectibles",
        targetId: "upgrade-guide-section",
        category: "공용 스킬 트리",
        title: sk.name,
        text: `골드 브릭 스킬 브릭 ${sk.desc}`,
      });
    });
    (DATA.workbenchLocations || []).forEach((w) => {
      idx.push({
        tab: "collectibles",
        targetId: "upgrade-guide-section",
        category: "작업대 · 웨인테크 칩",
        title: `${w.name} (${w.area})`,
        text: w.detail,
      });
    });
    (DATA.vader5ProMapping || []).forEach((m) => {
      idx.push({
        tab: "controls",
        targetId: "input-mode-tabs",
        category: "Vader 5 Pro 매핑",
        title: `${m.button} → ${m.mapTo}`,
        text: `vader pro5 베이더5프로 컨트롤러 백패들 ${m.why}`,
      });
    });
    (DATA.rx9060xtSettings || []).forEach((g) => {
      idx.push({
        tab: "controls",
        targetId: "gpu-section",
        category: "RX 9060 XT 그래픽",
        title: g.setting,
        text: `9060xt AMD FSR 4 Adrenalin ${g.v16} ${g.v8} ${g.note}`,
      });
    });
    DATA.sideMissions.forEach((s) => {
      idx.push({
        tab: "sides",
        targetId: s.id,
        category: "사이드 미션",
        title: `${s.nameKo} (${s.nameEn})`,
        text: `${s.giver} ${s.details.join(" ")}`,
      });
    });
    DATA.characters.forEach((c) => {
      idx.push({
        tab: "controls",
        targetId: "characters-container",
        category: "캐릭터 · 장비",
        title: `${c.nameKo} (${c.nameEn})`,
        text: `${c.unlock} ${c.role} ${c.gadgets.join(" ")} ${c.mustUpgrade}`,
      });
    });
    DATA.pcControlsFoot.concat(DATA.pcControlsVehicle).forEach((k) => {
      idx.push({
        tab: "controls",
        targetId: "panel-controls",
        category: "PC 조작키",
        title: `${k.action} [${k.key}]`,
        text: k.note,
      });
    });
    DATA.loreItems.forEach((l) => {
      idx.push({
        tab: "lore",
        targetId: l.id,
        category: `로어 · ${l.badge}`,
        title: l.titleKo,
        text: `${l.source} ${l.desc}`,
      });
    });
    (DATA.voiceCast || []).forEach((v) => {
      idx.push({
        tab: "lore",
        targetId: "voice-cast-section",
        category: "성우진 트리비아",
        title: `${v.role} — ${v.actor}`,
        text: v.note,
      });
    });
    (DATA.chapterMediaMap || []).forEach((m) => {
      idx.push({
        tab: "lore",
        targetId: "media-guide-section",
        category: "원작 추천 가이드",
        title: `${m.chapter}: ${m.works}`,
        text: m.fun,
      });
    });
    DATA.glossary.forEach((g) => {
      idx.push({
        tab: "glossary",
        targetId: "",
        category: "한·영 용어사전",
        title: `${g.ko} (${g.en})`,
        text: g.note,
      });
    });
    return idx;
  }

  const SEARCH_INDEX = buildSearchIndex();

  function highlightMatch(text, query) {
    const safe = esc(text);
    if (!query) return safe;
    const escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(`(${escapedQ})`, "gi"), '<mark class="hl">$1</mark>');
  }

  function setupSearch() {
    const input = document.getElementById("global-search");
    const clearBtn = document.getElementById("search-clear");
    const panel = document.getElementById("search-results-panel");
    const list = document.getElementById("search-result-list");
    const countEl = document.getElementById("search-results-count");
    if (!input || !panel || !list) return;

    const runSearch = () => {
      const q = input.value.trim();
      clearBtn.classList.toggle("visible", q.length > 0);
      if (q.length < 1) {
        panel.classList.remove("open");
        list.innerHTML = "";
        return;
      }

      const ql = q.toLowerCase();
      const hits = SEARCH_INDEX.filter(
        (item) =>
          item.title.toLowerCase().includes(ql) ||
          item.text.toLowerCase().includes(ql) ||
          item.category.toLowerCase().includes(ql)
      ).slice(0, 18);

      countEl.textContent = `검색 결과 ${hits.length}건`;
      panel.classList.add("open");

      if (!hits.length) {
        list.innerHTML = '<div style="padding:12px; color:var(--text-muted); font-size:0.86rem;">일치하는 항목이 없습니다. 한글이나 영문 키워드로 다시 검색해 보세요.</div>';
        return;
      }

      list.innerHTML = hits
        .map(
          (h, i) => `
          <button type="button" class="search-result-item" data-hit-idx="${i}">
            <div class="search-result-meta">
              <span class="badge gold">${esc(h.category)}</span>
            </div>
            <div class="search-result-title">${highlightMatch(h.title, q)}</div>
            <p class="search-result-desc">${highlightMatch(h.text.slice(0, 115) + (h.text.length > 115 ? "…" : ""), q)}</p>
          </button>
        `
        )
        .join("");

      list.querySelectorAll(".search-result-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          const hit = hits[Number(btn.dataset.hitIdx)];
          if (!hit) return;
          panel.classList.remove("open");

          if (hit.tab === "glossary") {
            openGlossary(q);
            return;
          }

          if (hit.tab === "missions" && state.chapterFilter !== "all") {
            state.chapterFilter = "all";
            setActiveChip("#chapter-filters", "all", "chapter");
            renderMissions();
          }
          if (hit.tab === "collectibles" && state.redBrickFilter !== "all") {
            state.redBrickFilter = "all";
            setActiveChip("#redbrick-filters", "all", "rb");
            renderRedBricks();
          }
          if (hit.tab === "collectibles" && state.batcaveFilter !== "all") {
            state.batcaveFilter = "all";
            setActiveChip("#batcave-filters", "all", "bc");
            renderBatcaveCollectibles();
          }
          if (hit.tab === "lore" && state.loreFilter !== "all") {
            state.loreFilter = "all";
            setActiveChip("#lore-filters", "all", "lore");
            renderLore();
          }

          switchTab(hit.tab, { scrollTop: false });

          requestAnimationFrame(() => {
            if (hit.chapterId) {
              const det = document.querySelector(`details[data-chapter-id="${hit.chapterId}"]`);
              if (det) det.open = true;
            }
            const el = hit.targetId ? document.getElementById(hit.targetId) : null;
            if (el) {
              el.classList.add("revealed");
              el.scrollIntoView({ behavior: "smooth", block: "center" });
              el.style.outline = "2px solid var(--gold)";
              setTimeout(() => {
                el.style.outline = "";
              }, 1600);
            }
          });
        });
      });
    };

    input.addEventListener("input", runSearch);
    clearBtn.addEventListener("click", () => {
      input.value = "";
      runSearch();
      input.focus();
    });
  }

  function setActiveChip(containerSel, value, dataKey) {
    document.querySelectorAll(`${containerSel} .chip`).forEach((c) => {
      c.classList.toggle("active", c.dataset[dataKey] === value);
    });
  }

  /* ------------------------------------------------------------------------
     Theme, Spoiler Shield, Glossary Modal, Export/Import
     ------------------------------------------------------------------------ */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "dark";
    applyTheme(saved);
    document.getElementById("btn-theme")?.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem(THEME_KEY, next);
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const icon = document.getElementById("theme-icon");
    const label = document.getElementById("theme-label");
    if (icon) icon.textContent = theme === "dark" ? "🌙" : "☀️";
    if (label) label.textContent = theme === "dark" ? "다크" : "라이트";
  }

  function initSpoilerShield() {
    const saved = localStorage.getItem(SPOILER_KEY);
    const enabled = saved === null ? true : saved === "true";
    applySpoiler(enabled);

    document.getElementById("btn-spoiler")?.addEventListener("click", () => {
      const next = !document.body.classList.contains("spoiler-shield");
      applySpoiler(next);
      localStorage.setItem(SPOILER_KEY, String(next));
    });

    // Tap blurred spoiler block to reveal individually
    document.addEventListener("click", (e) => {
      if (!document.body.classList.contains("spoiler-shield")) return;
      const target = e.target.closest(".spoiler-sensitive");
      if (target && !target.classList.contains("revealed")) {
        target.classList.add("revealed");
      }
    });
  }

  function applySpoiler(enabled) {
    document.body.classList.toggle("spoiler-shield", enabled);
    const btn = document.getElementById("btn-spoiler");
    if (btn) btn.setAttribute("aria-pressed", String(enabled));
  }

  function openGlossary(initialQuery = "") {
    const modal = document.getElementById("glossary-modal");
    const filter = document.getElementById("glossary-filter");
    if (!modal) return;
    if (filter) filter.value = initialQuery;
    renderGlossary(initialQuery);
    if (typeof modal.showModal === "function") {
      modal.showModal();
    } else {
      modal.setAttribute("open", "");
    }
  }

  function initGlossaryModal() {
    const modal = document.getElementById("glossary-modal");
    const openBtn = document.getElementById("btn-glossary");
    const closeBtn = document.getElementById("btn-close-glossary");
    const filter = document.getElementById("glossary-filter");

    openBtn?.addEventListener("click", () => openGlossary(""));
    closeBtn?.addEventListener("click", () => modal?.close());
    modal?.addEventListener("click", (e) => {
      if (e.target === modal) modal.close();
    });
    filter?.addEventListener("input", () => renderGlossary(filter.value));
  }

  function initTrackerIO() {
    const exportBtn = document.getElementById("btn-export");
    const importBtn = document.getElementById("btn-import");
    const fileInput = document.getElementById("import-file-input");
    const resetBtn = document.getElementById("btn-reset");

    exportBtn?.addEventListener("click", () => {
      const payload = {
        app: "LEGO Batman Legacy of the Dark Knight Korean Guide",
        exportedAt: new Date().toISOString(),
        checked: state.checked,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "lego-batman-progress.json";
      a.click();
      URL.revokeObjectURL(url);
    });

    importBtn?.addEventListener("click", () => fileInput?.click());
    fileInput?.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (parsed && parsed.checked && typeof parsed.checked === "object") {
            state.checked = parsed.checked;
            saveChecked();
            renderAll();
            alert("진행 내역을 성공적으로 불러왔습니다!");
          } else {
            alert("올바른 공략 백업 JSON 파일이 아닙니다.");
          }
        } catch {
          alert("파일을 읽는 중 오류가 발생했습니다.");
        }
      };
      reader.readAsText(file);
      fileInput.value = "";
    });

    resetBtn?.addEventListener("click", () => {
      if (!confirm("저장된 모든 미션·수집품·빙고 체크 내역을 초기화할까요?")) return;
      state.checked = {};
      saveChecked();
      renderAll();
    });
  }

  /* ------------------------------------------------------------------------
     Global Event Listeners
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Tab switching
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll("[data-tab-link]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        switchTab(link.dataset.tabLink);
      });
    });

    // Checkbox delegation
    document.addEventListener("change", (e) => {
      const input = e.target;
      if (!(input instanceof HTMLInputElement) || !input.dataset.checkId) return;
      const id = input.dataset.checkId;
      toggleChecked(id, input.checked);
      const card = input.closest("[data-item-id]");
      if (card) card.classList.toggle("checked", input.checked);
    });

    // Chapter filter chips
    document.getElementById("chapter-filters")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn || !btn.dataset.chapter) return;
      state.chapterFilter = btn.dataset.chapter;
      setActiveChip("#chapter-filters", state.chapterFilter, "chapter");
      renderMissions();
    });

    document.getElementById("btn-expand-chapters")?.addEventListener("click", () => {
      document.querySelectorAll("#missions-container details").forEach((d) => {
        d.open = true;
      });
    });

    document.getElementById("btn-collapse-chapters")?.addEventListener("click", () => {
      document.querySelectorAll("#missions-container details").forEach((d) => {
        d.open = false;
      });
    });

    // Red brick filter chips
    document.getElementById("redbrick-filters")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn || !btn.dataset.rb) return;
      state.redBrickFilter = btn.dataset.rb;
      setActiveChip("#redbrick-filters", state.redBrickFilter, "rb");
      renderRedBricks();
    });

    // Input device switcher (Vader 5 Pro vs Keyboard & Mouse)
    document.getElementById("input-mode-tabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn || !btn.dataset.inputMode) return;
      const mode = btn.dataset.inputMode;
      setActiveChip("#input-mode-tabs", mode, "inputMode");
      const vaderPanel = document.getElementById("controls-vader-panel");
      const kbmPanel = document.getElementById("controls-kbm-panel");
      if (vaderPanel) vaderPanel.style.display = mode === "vader" ? "block" : "none";
      if (kbmPanel) kbmPanel.style.display = mode === "kbm" ? "block" : "none";
    });

    // Batcave collectible filter chips
    document.getElementById("batcave-filters")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn || !btn.dataset.bc) return;
      state.batcaveFilter = btn.dataset.bc;
      setActiveChip("#batcave-filters", state.batcaveFilter, "bc");
      renderBatcaveCollectibles();
    });

    // Lore filter chips
    document.getElementById("lore-filters")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn || !btn.dataset.lore) return;
      state.loreFilter = btn.dataset.lore;
      setActiveChip("#lore-filters", state.loreFilter, "lore");
      renderLore();
    });

    // Back-to-top button
    const fab = document.getElementById("fab-top");
    window.addEventListener(
      "scroll",
      () => {
        fab?.classList.toggle("visible", window.scrollY > 360);
      },
      { passive: true }
    );
    fab?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

    // URL hash navigation
    window.addEventListener("hashchange", () => {
      const hash = location.hash.replace("#", "");
      if (VALID_TABS.includes(hash) && hash !== state.activeTab) {
        switchTab(hash, { pushHash: false });
      }
    });
  }

  function renderAll() {
    renderReferences();
    renderMissions();
    renderBosses();
    renderCollectibleTotals();
    renderUpgradeSystem();
    renderRedBricks();
    renderStoryCollectibleTable();
    renderDistricts();
    renderBatcaveCollectibles();
    renderPuzzleDeepGuides();
    renderSides();
    renderControlsAndTech();
    renderLore();
    updateProgressUI();
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  initTheme();
  initSpoilerShield();
  initGlossaryModal();
  initTrackerIO();
  setupSearch();
  bindEvents();
  renderAll();

  const initialHash = location.hash.replace("#", "");
  if (VALID_TABS.includes(initialHash)) {
    switchTab(initialHash, { pushHash: false, scrollTop: false });
  }
})();
