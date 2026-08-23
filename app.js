import thailandMap from "./map-data.js";
import { COLOR_PRESETS, PROVINCES, REGIONS } from "./provinces.js";

const STORAGE_KEY = "taem-thai-state-v1";
const EXPORT_SCALE = 3;
const provinceById = new Map(PROVINCES.map((province) => [province.id, province]));
const mapProvinceIds = new Set(thailandMap.locations.filter((location) => location.id !== "lksg").map((location) => location.id));

const refs = {
  selectView: document.querySelector("#select-view"),
  resultView: document.querySelector("#result-view"),
  regions: document.querySelector("#regions-container"),
  search: document.querySelector("#province-search"),
  emptySearch: document.querySelector("#empty-search"),
  selectedCount: document.querySelector("#selected-count"),
  progressBar: document.querySelector("#progress-bar"),
  progressCopy: document.querySelector("#progress-copy"),
  dockCount: document.querySelector("#dock-count"),
  confirm: document.querySelector("#confirm-button"),
  clear: document.querySelector("#clear-button"),
  selectAll: document.querySelector("#select-all-button"),
  reset: document.querySelector("#reset-button"),
  edit: document.querySelector("#edit-button"),
  palette: document.querySelector("#palette-options"),
  map: document.querySelector("#thailand-map"),
  tooltip: document.querySelector("#map-tooltip"),
  resultCount: document.querySelector("#result-count"),
  panelCount: document.querySelector("#panel-count"),
  percentage: document.querySelector("#result-percentage"),
  panelMessage: document.querySelector("#panel-message"),
  regionStats: document.querySelector("#region-stats"),
  visitedList: document.querySelector("#visited-list"),
  year: document.querySelector("#result-year"),
  downloadPortrait: document.querySelector("#download-portrait"),
  downloadSquare: document.querySelector("#download-square"),
  share: document.querySelector("#share-button"),
  toast: document.querySelector("#toast"),
};

let state = loadState();
let toastTimer;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const validIds = Array.isArray(saved.selected)
      ? saved.selected.filter((id) => provinceById.has(id))
      : [];
    const validPreset = COLOR_PRESETS.some((preset) => preset.id === saved.preset)
      ? saved.preset
      : "forest";
    return { selected: new Set(validIds), preset: validPreset };
  } catch {
    return { selected: new Set(), preset: "forest" };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    selected: [...state.selected],
    preset: state.preset,
  }));
}

function currentPreset() {
  return COLOR_PRESETS.find((preset) => preset.id === state.preset) || COLOR_PRESETS[0];
}

function applyPreset() {
  const preset = currentPreset();
  document.documentElement.style.setProperty("--accent", preset.color);
  document.documentElement.style.setProperty("--accent-soft", preset.soft);
}

function progressMessage(count) {
  if (count === 0) return "การเดินทางเพิ่งเริ่มต้น";
  if (count < 10) return "เริ่มเก็บเรื่องราวแล้ว";
  if (count < 30) return "ทุกจังหวัดคือหนึ่งความทรงจำ";
  if (count < 50) return "เดินทางมาไกลมาก";
  if (count < 77) return "ใกล้ครบทั่วไทยแล้ว";
  return "ครบทั้ง 77 จังหวัดแล้ว!";
}

function renderRegions(query = "") {
  const normalizedQuery = query.trim().toLocaleLowerCase("th");
  let visibleCount = 0;

  refs.regions.innerHTML = REGIONS.map((region) => {
    const allRegionProvinces = PROVINCES.filter((province) => province.region === region.id);
    const visibleProvinces = allRegionProvinces.filter((province) => {
      if (!normalizedQuery) return true;
      return `${province.th} ${province.en}`.toLocaleLowerCase("th").includes(normalizedQuery);
    });
    visibleCount += visibleProvinces.length;
    if (!visibleProvinces.length) return "";

    const selectedInRegion = allRegionProvinces.filter((province) => state.selected.has(province.id)).length;
    const allSelected = selectedInRegion === allRegionProvinces.length;
    const provinceOptions = visibleProvinces.map((province) => `
      <label class="province-option${normalizedQuery ? " search-match" : ""}">
        <input type="checkbox" value="${province.id}" ${state.selected.has(province.id) ? "checked" : ""} />
        <span class="check" aria-hidden="true"></span>
        <span>${province.th}</span>
      </label>
    `).join("");

    return `
      <article class="region-card" style="--region-accent:${region.accent}">
        <div class="region-header">
          <span class="region-code" aria-hidden="true">${region.icon}</span>
          <div class="region-title">
            <strong>${region.name}</strong>
            <small>${region.english} · ${selectedInRegion}/${allRegionProvinces.length} จังหวัด</small>
          </div>
          <button class="region-select" type="button" data-region="${region.id}">
            ${allSelected ? "ยกเลิกทั้งหมด" : "เลือกทั้งภาค"}
          </button>
        </div>
        <div class="province-grid">${provinceOptions}</div>
      </article>
    `;
  }).join("");

  refs.emptySearch.hidden = visibleCount > 0;
  refs.regions.querySelectorAll('input[type="checkbox"]').forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) state.selected.add(input.value);
      else state.selected.delete(input.value);
      updateSelection();
    });
  });

  refs.regions.querySelectorAll(".region-select").forEach((button) => {
    button.addEventListener("click", () => {
      const ids = PROVINCES.filter((province) => province.region === button.dataset.region).map((province) => province.id);
      const allSelected = ids.every((id) => state.selected.has(id));
      ids.forEach((id) => allSelected ? state.selected.delete(id) : state.selected.add(id));
      updateSelection();
    });
  });
}

function updateSelection() {
  const count = state.selected.size;
  refs.selectedCount.textContent = count;
  refs.dockCount.textContent = count;
  refs.progressBar.style.width = `${(count / 77) * 100}%`;
  refs.progressCopy.textContent = progressMessage(count);
  refs.confirm.disabled = count === 0;
  saveState();
  renderRegions(refs.search.value);
}

function showView(name) {
  const showResult = name === "result";
  refs.selectView.hidden = showResult;
  refs.resultView.hidden = !showResult;
  document.body.classList.toggle("showing-result", showResult);
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (showResult) {
    renderResult();
    history.replaceState(null, "", "#map");
  } else {
    history.replaceState(null, "", location.pathname + location.search);
    requestAnimationFrame(() => refs.search.focus({ preventScroll: true }));
  }
}

function renderPalette() {
  refs.palette.innerHTML = COLOR_PRESETS.map((preset) => `
    <button
      class="color-choice${preset.id === state.preset ? " active" : ""}"
      type="button"
      data-preset="${preset.id}"
      style="--color:${preset.color}"
      aria-label="โทนสี ${preset.name}"
      title="${preset.name}"
    ></button>
  `).join("");

  refs.palette.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.preset = button.dataset.preset;
      applyPreset();
      saveState();
      renderResult();
    });
  });
}

function renderMap() {
  const preset = currentPreset();
  refs.map.innerHTML = "";

  thailandMap.locations.forEach((location) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", location.path);
    path.dataset.id = location.id;

    if (location.id === "lksg") {
      path.classList.add("lake");
      path.setAttribute("aria-hidden", "true");
    } else {
      const province = provinceById.get(location.id);
      const visited = state.selected.has(location.id);
      path.setAttribute("fill", visited ? preset.color : "#d8ddd8");
      path.setAttribute("role", "button");
      path.setAttribute("tabindex", "0");
      path.setAttribute("aria-label", `${province?.th || location.name} ${visited ? "เคยไปแล้ว" : "ยังไม่ได้ไป"}`);

      const showTooltip = (event) => {
        refs.tooltip.textContent = `${province?.th || location.name} · ${visited ? "เคยไปแล้ว" : "ยังไม่ได้ไป"}`;
        refs.tooltip.hidden = false;
        if ("clientX" in event) {
          refs.tooltip.style.left = `${event.clientX}px`;
          refs.tooltip.style.top = `${event.clientY}px`;
        }
      };
      path.addEventListener("pointerenter", showTooltip);
      path.addEventListener("pointermove", showTooltip);
      path.addEventListener("pointerleave", () => { refs.tooltip.hidden = true; });
      path.addEventListener("focus", () => {
        refs.tooltip.textContent = `${province?.th || location.name} · ${visited ? "เคยไปแล้ว" : "ยังไม่ได้ไป"}`;
        refs.tooltip.hidden = false;
        const rect = path.getBoundingClientRect();
        refs.tooltip.style.left = `${rect.left + rect.width / 2}px`;
        refs.tooltip.style.top = `${rect.top}px`;
      });
      path.addEventListener("blur", () => { refs.tooltip.hidden = true; });

      const toggleFromMap = () => {
        if (state.selected.has(location.id)) state.selected.delete(location.id);
        else state.selected.add(location.id);
        saveState();
        renderResult();
        showToast(`${province?.th || location.name} ${state.selected.has(location.id) ? "ถูกเพิ่มแล้ว" : "ถูกนำออกแล้ว"}`);
      };
      path.addEventListener("click", toggleFromMap);
      path.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggleFromMap();
        }
      });
    }
    refs.map.appendChild(path);
  });
}

function renderRegionStats() {
  refs.regionStats.innerHTML = REGIONS.map((region) => {
    const provinces = PROVINCES.filter((province) => province.region === region.id);
    const selected = provinces.filter((province) => state.selected.has(province.id)).length;
    return `
      <div class="region-stat" style="--region-accent:${region.accent}">
        <div><span>${region.name}</span><span>${selected}/${provinces.length}</span></div>
        <div class="mini-track"><i style="width:${(selected / provinces.length) * 100}%"></i></div>
      </div>
    `;
  }).join("");
}

function renderResult() {
  const count = state.selected.size;
  const percentage = Math.round((count / 77) * 100);
  applyPreset();
  refs.resultCount.textContent = count;
  refs.panelCount.textContent = count;
  refs.percentage.textContent = `${percentage}%`;
  refs.panelMessage.textContent = progressMessage(count);
  refs.year.textContent = new Date().getFullYear() + 543;
  refs.visitedList.innerHTML = PROVINCES
    .filter((province) => state.selected.has(province.id))
    .map((province) => `<span class="visited-chip">${province.th}</span>`)
    .join("");
  renderPalette();
  renderMap();
  renderRegionStats();
  updateSelectionSummaryOnly();
}

function updateSelectionSummaryOnly() {
  const count = state.selected.size;
  refs.selectedCount.textContent = count;
  refs.dockCount.textContent = count;
  refs.progressBar.style.width = `${(count / 77) * 100}%`;
  refs.progressCopy.textContent = progressMessage(count);
  refs.confirm.disabled = count === 0;
}

function showToast(message) {
  clearTimeout(toastTimer);
  refs.toast.textContent = message;
  refs.toast.classList.add("show");
  toastTimer = setTimeout(() => refs.toast.classList.remove("show"), 2300);
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

async function createShareBlob(format = "portrait") {
  const portrait = format === "portrait";
  const width = 1080;
  const height = portrait ? 1350 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width * EXPORT_SCALE;
  canvas.height = height * EXPORT_SCALE;
  const ctx = canvas.getContext("2d");
  ctx.scale(EXPORT_SCALE, EXPORT_SCALE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const preset = currentPreset();
  const count = state.selected.size;
  const percentage = Math.round((count / 77) * 100);

  await document.fonts.ready;
  ctx.fillStyle = "#f4f1e9";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(255,255,255,.64)";
  roundRect(ctx, 48, 48, width - 96, height - 96, 38);
  ctx.strokeStyle = "rgba(24,53,45,.12)";
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 165, width - 96, 1);

  ctx.fillStyle = "#18352d";
  ctx.font = "700 27px Sarabun, Tahoma, sans-serif";
  ctx.fillText("แต้มไทย", 86, 112);
  ctx.fillStyle = "#6c7771";
  ctx.font = "600 15px Sarabun, Tahoma, sans-serif";
  ctx.letterSpacing = "3px";
  ctx.fillText("MY THAILAND MAP", 86, 139);
  ctx.letterSpacing = "0px";

  ctx.textAlign = "right";
  ctx.fillStyle = preset.color;
  ctx.font = "600 23px Sarabun, Tahoma, sans-serif";
  ctx.fillText(`${count} / 77 จังหวัด`, width - 86, 123);
  ctx.textAlign = "left";

  const mapHeight = portrait ? 875 : 680;
  const mapWidth = mapHeight * (560 / 1025);
  const mapX = (width - mapWidth) / 2;
  const mapY = portrait ? 210 : 180;
  const paths = thailandMap.locations.map((location) => {
    const fill = location.id === "lksg"
      ? "#e4ebe8"
      : state.selected.has(location.id) ? preset.color : "#d8ddd8";
    return `<path d="${location.path}" fill="${fill}" stroke="#fbfaf6" stroke-width="1.6"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 1025" width="${Math.round(mapWidth * EXPORT_SCALE)}" height="${Math.round(mapHeight * EXPORT_SCALE)}">${paths}</svg>`;
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const mapUrl = URL.createObjectURL(svgBlob);
  const mapImage = new Image();
  await new Promise((resolve, reject) => {
    mapImage.onload = resolve;
    mapImage.onerror = reject;
    mapImage.src = mapUrl;
  });
  ctx.shadowColor = "rgba(38,56,48,.12)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 14;
  ctx.drawImage(mapImage, mapX, mapY, mapWidth, mapHeight);
  ctx.shadowColor = "transparent";
  URL.revokeObjectURL(mapUrl);

  const statY = portrait ? 1160 : 910;
  ctx.fillStyle = preset.soft;
  roundRect(ctx, 86, statY, 218, 82, 19);
  ctx.fillStyle = preset.color;
  ctx.font = "700 38px Sarabun, Tahoma, sans-serif";
  ctx.fillText(String(count), 108, statY + 49);
  ctx.fillStyle = "#50635b";
  ctx.font = "500 17px Sarabun, Tahoma, sans-serif";
  ctx.fillText("จังหวัดที่เคยไป", 164, statY + 48);

  ctx.fillStyle = "#18352d";
  ctx.font = "600 30px Sarabun, Tahoma, sans-serif";
  ctx.fillText(`ฉันเดินทางแล้ว ${percentage}% ของประเทศไทย`, 340, statY + 38);
  ctx.fillStyle = "#6c7771";
  ctx.font = "400 18px Sarabun, Tahoma, sans-serif";
  ctx.fillText(progressMessage(count), 340, statY + 69);

  ctx.fillStyle = "#8a938e";
  ctx.font = "400 13px Sarabun, Tahoma, sans-serif";
  ctx.fillText("Map geometry: MapSVG · CC BY 4.0", 86, height - 70);
  ctx.textAlign = "right";
  ctx.fillText(`สร้างด้วย แต้มไทย · ${new Date().getFullYear() + 543}`, width - 86, height - 70);

  return await new Promise((resolve) => canvas.toBlob(resolve, "image/png", 1));
}

async function downloadImage(format, button) {
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = "กำลังสร้างภาพ...";
  try {
    const blob = await createShareBlob(format);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `taem-thai-${format}-3x-${state.selected.size}-provinces.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("บันทึกภาพความละเอียดสูง 3× เรียบร้อยแล้ว");
  } catch (error) {
    console.error(error);
    showToast("สร้างภาพไม่สำเร็จ กรุณาลองอีกครั้ง");
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

async function shareImage() {
  const originalText = refs.share.textContent;
  refs.share.disabled = true;
  refs.share.textContent = "กำลังเตรียมภาพ...";
  try {
    const blob = await createShareBlob("portrait");
    const file = new File([blob], "taem-thai.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        title: "แต้มไทย ของฉัน",
        text: `ฉันเคยไปแล้ว ${state.selected.size} จาก 77 จังหวัด`,
        files: [file],
      });
    } else {
      await downloadImage("portrait", refs.share);
    }
  } catch (error) {
    if (error?.name !== "AbortError") showToast("ยังแชร์ไม่ได้ กรุณาบันทึกภาพแทน");
  } finally {
    refs.share.disabled = false;
    refs.share.textContent = originalText;
  }
}

refs.search.addEventListener("input", () => renderRegions(refs.search.value));
refs.selectAll.addEventListener("click", () => {
  PROVINCES.forEach((province) => state.selected.add(province.id));
  updateSelection();
});
refs.clear.addEventListener("click", () => {
  state.selected.clear();
  updateSelection();
});
refs.confirm.addEventListener("click", () => showView("result"));
refs.edit.addEventListener("click", () => showView("select"));
refs.reset.addEventListener("click", () => {
  if (!state.selected.size || window.confirm("ล้างจังหวัดที่เลือกทั้งหมดและเริ่มใหม่หรือไม่?")) {
    state.selected.clear();
    state.preset = "forest";
    refs.search.value = "";
    applyPreset();
    updateSelection();
    showView("select");
    showToast("เริ่มแผนที่ใหม่แล้ว");
  }
});
refs.downloadPortrait.addEventListener("click", () => downloadImage("portrait", refs.downloadPortrait));
refs.downloadSquare.addEventListener("click", () => downloadImage("square", refs.downloadSquare));
refs.share.addEventListener("click", shareImage);

refs.share.hidden = typeof navigator.share !== "function";
applyPreset();
renderRegions();
updateSelectionSummaryOnly();

if (PROVINCES.length !== 77 || mapProvinceIds.size !== 77 || [...mapProvinceIds].some((id) => !provinceById.has(id))) {
  console.warn("Province data validation failed", { provinceCount: PROVINCES.length, mapCount: mapProvinceIds.size });
}

if (location.hash === "#map" && state.selected.size) showView("result");
