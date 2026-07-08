const STORAGE_KEY = "wishfit.v6";
const CATEGORIES = ["Outer", "Top", "Bottom", "Acc"];

const state = loadState();

const els = {
  addItemBtn: document.getElementById("addItemBtn"),
  categoryTabs: document.getElementById("categoryTabs"),
  itemGrid: document.getElementById("itemGrid"),
  itemDialog: document.getElementById("itemDialog"),
  itemForm: document.getElementById("itemForm"),
  itemLinkInput: document.getElementById("itemLinkInput"),
  itemPhotoInput: document.getElementById("itemPhotoInput"),
  itemPhotoPickBtn: document.getElementById("itemPhotoPickBtn"),
  itemPhotoPreviewList: document.getElementById("itemPhotoPreviewList"),
  itemBrandInput: document.getElementById("itemBrandInput"),
  itemNameInput: document.getElementById("itemNameInput"),
  itemColorInput: document.getElementById("itemColorInput"),
  itemPriceInput: document.getElementById("itemPriceInput"),
  itemSaveBtn: document.getElementById("itemSaveBtn"),
  itemCategoryBtn: document.getElementById("itemCategoryBtn"),
  itemCategoryList: document.getElementById("itemCategoryList"),
  closeItemBtn: document.getElementById("closeItemBtn"),
  detailDialog: document.getElementById("detailDialog"),
  detailForm: document.getElementById("detailForm"),
  detailLoginTypeBtn: document.getElementById("detailLoginTypeBtn"),
  detailLoginTypeList: document.getElementById("detailLoginTypeList"),
  detailAuthFields: document.getElementById("detailAuthFields"),
  detailSiteIdInput: document.getElementById("detailSiteIdInput"),
  detailPasswordInput: document.getElementById("detailPasswordInput"),
  detailSaveBtn: document.getElementById("detailSaveBtn"),
  closeDetailBtn: document.getElementById("closeDetailBtn"),
  detailPrevBtn: document.getElementById("detailPrevBtn"),
  detailNextBtn: document.getElementById("detailNextBtn"),
  detailViewerImage: document.getElementById("detailViewerImage"),
  detailViewerThumbs: document.getElementById("detailViewerThumbs"),
  detailViewerCounter: document.getElementById("detailViewerCounter"),
  cropOverlay: document.getElementById("cropOverlay"),
  cropStage: document.getElementById("cropStage"),
  cropImage: document.getElementById("cropImage"),
  cropScaleInput: document.getElementById("cropScaleInput"),
  cropSaveBtn: document.getElementById("cropSaveBtn"),
  closeCropBtn: document.getElementById("closeCropBtn"),
  cropForm: document.getElementById("cropForm"),
  itemTemplate: document.getElementById("itemTemplate"),
};

let activeCategory = "Outer";
let draftCategory = "Outer";
let categoryListOpen = false;
let detailLoginTypeListOpen = false;
let detailItemId = null;
let detailPhotoIndex = 0;
let editItemId = null;
let draftPhotoOriginalDataUrl = "";
let draftPhotoDataUrl = "";
let draftPhotoFile = null;
let draftPhotoSource = "";
let draftPhotos = [];
let cardPhotoIndexState = {};
let cardSwipeState = {
  active: false,
  pointerId: null,
  startX: 0,
  startY: 0,
};
let cropSettings = { scale: 1, x: 0, y: 0 };
let cropDragState = {
  active: false,
  pointerId: null,
  startX: 0,
  startY: 0,
  startCropX: 0,
  startCropY: 0,
};

function uid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || !Array.isArray(parsed.items)) return { items: [] };
    return { items: parsed.items.map(normalizeItem) };
  } catch {
    return { items: [] };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function normalizePhotos(photos) {
  if (Array.isArray(photos)) {
    return photos.map((value) => String(value || "")).filter(Boolean);
  }
  if (typeof photos === "string" && photos) {
    return [photos];
  }
  return [];
}

function normalizeItem(item) {
  const photos = normalizePhotos(item?.photos);
  const legacyPhoto = String(item?.photo || "");
  const mergedPhotos = photos.length ? photos : legacyPhoto ? [legacyPhoto] : [];
  const primaryPhoto = mergedPhotos[0] || "";
  return {
    id: item?.id || uid(),
    category: CATEGORIES.includes(item?.category) ? item.category : "Outer",
    link: String(item?.link || ""),
    photo: primaryPhoto,
    photos: mergedPhotos,
    brand: String(item?.brand || ""),
    name: String(item?.name || ""),
    color: String(item?.color || ""),
    price: String(item?.price || ""),
    siteId: String(item?.siteId || ""),
    password: String(item?.password || ""),
    loginMethod: item?.loginMethod === "other" ? "other" : "kakao",
    updatedAt: Number(item?.updatedAt || Date.now()),
  };
}

function formatPrice(value) {
  const digits = String(value ?? "").replace(/[^\d]/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function setDraftPhotos(photos) {
  draftPhotos = normalizePhotos(photos);
  renderDraftPhotoPreview();
}

function getItemPhotos(item) {
  return item?.photos?.length ? item.photos : item?.photo ? [item.photo] : [];
}

function getCardPhotoIndex(itemId) {
  const stored = Number(cardPhotoIndexState[itemId] || 0);
  return Number.isFinite(stored) && stored >= 0 ? stored : 0;
}

function setCardPhotoIndex(itemId, index) {
  cardPhotoIndexState[itemId] = index;
}

function renderDraftPhotoPreview() {
  els.itemPhotoPreviewList.innerHTML = "";
  if (!draftPhotos.length) return;

  for (let index = 0; index < draftPhotos.length; index += 1) {
    const photo = draftPhotos[index];
    const thumb = document.createElement("button");
    thumb.type = "button";
    thumb.className = `photo-thumb${index === 0 ? " is-primary" : ""}`;
    thumb.dataset.index = String(index);
    thumb.innerHTML = `<img alt="" src="${photo.replaceAll('"', "%22")}" />`;
    thumb.addEventListener("click", () => {
      if (index === 0) return;
      const next = draftPhotos.slice();
      const [picked] = next.splice(index, 1);
      next.unshift(picked);
      setDraftPhotos(next);
    });
    els.itemPhotoPreviewList.appendChild(thumb);
  }
}

function openDialog(dialog) {
  dialog.showModal();
  document.body.classList.add("modal-open");
}

function closeDialog(dialog) {
  if (dialog.open) dialog.close();
  document.body.classList.remove("modal-open");
  if (dialog === els.detailDialog) {
    detailItemId = null;
    setDetailLoginTypeListOpen(false);
  }
  if (dialog === els.itemDialog) {
    setCategoryListOpen(false);
    editItemId = null;
    draftPhotoOriginalDataUrl = "";
    draftPhotoDataUrl = "";
    draftPhotoFile = null;
    draftPhotoSource = "";
    draftPhotos = [];
    renderDraftPhotoPreview();
    cropDragState.active = false;
    cropDragState.pointerId = null;
    if (els.cropOverlay.open) els.cropOverlay.close();
  }
}

function setActiveCategory(category, syncHash = true) {
  const nextCategory = CATEGORIES.includes(category) ? category : "Outer";
  if (activeCategory === nextCategory) {
    if (syncHash && location.hash.slice(1) !== nextCategory) {
      history.replaceState(null, "", `#${nextCategory}`);
    }
    return;
  }
  activeCategory = nextCategory;
  renderTabs();
  renderItems();
  if (syncHash) {
    history.replaceState(null, "", `#${nextCategory}`);
  }
}

function setDraftCategory(category) {
  draftCategory = CATEGORIES.includes(category) ? category : "Outer";
  updateCategoryButton();
}

function setCategoryListOpen(open) {
  categoryListOpen = Boolean(open);
  els.itemCategoryList.hidden = !categoryListOpen;
  els.itemCategoryBtn.setAttribute("aria-expanded", String(categoryListOpen));
}

function setDetailLoginTypeListOpen(open) {
  detailLoginTypeListOpen = Boolean(open);
  els.detailLoginTypeList.hidden = !detailLoginTypeListOpen;
  els.detailLoginTypeBtn.setAttribute("aria-expanded", String(detailLoginTypeListOpen));
}

function currentItem() {
  return state.items.find((item) => item.id === detailItemId) || null;
}

function editingItem() {
  return state.items.find((item) => item.id === editItemId) || null;
}

function closeAllItemMenus() {
  for (const menu of document.querySelectorAll(".item-action-menu")) {
    menu.hidden = true;
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("file read failed"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = src;
  });
}

async function cropDataUrl(source, settings) {
  const img = await loadImage(source);
  const outputW = 1200;
  const outputH = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = outputW;
  canvas.height = outputH;

  const baseScale = Math.max(outputW / img.naturalWidth, outputH / img.naturalHeight);
  const scale = baseScale * settings.scale;
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const offsetX = (settings.x / 100) * Math.max(drawW - outputW, 0) * 0.5;
  const offsetY = (settings.y / 100) * Math.max(drawH - outputH, 0) * 0.5;
  const drawX = outputW / 2 - drawW / 2 + offsetX;
  const drawY = outputH / 2 - drawH / 2 + offsetY;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, outputW, outputH);
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  return canvas.toDataURL("image/jpeg", 0.88);
}

async function compressPhotoDataUrl(source) {
  const img = await loadImage(source);
  const maxW = 1200;
  const maxH = 1600;
  const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
  const outputW = Math.max(1, Math.round(img.naturalWidth * scale));
  const outputH = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = outputW;
  canvas.height = outputH;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, outputW, outputH);
  ctx.drawImage(img, 0, 0, outputW, outputH);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function renderTabs() {
  for (const button of els.categoryTabs.querySelectorAll(".tab-btn")) {
    button.classList.toggle("active", button.dataset.category === activeCategory);
  }
}

function updateCategoryButton() {
  els.itemCategoryBtn.textContent = draftCategory;
  for (const button of els.itemCategoryList.querySelectorAll(".category-option")) {
    button.classList.toggle("active", button.dataset.category === draftCategory);
  }
}

function updateDetailLoginTypeButton() {
  const value = els.detailLoginTypeBtn.dataset.value || "kakao";
  els.detailLoginTypeBtn.textContent = value === "other" ? "기타" : "카카오톡 로그인";
  for (const button of els.detailLoginTypeList.querySelectorAll(".category-option")) {
    button.classList.toggle("active", button.dataset.loginType === value);
  }
  els.detailAuthFields.hidden = value !== "other";
}

function renderCropPreview() {
  if (!draftPhotoSource) return;
  const stageRect = els.cropStage.getBoundingClientRect();
  const imgW = els.cropImage.naturalWidth;
  const imgH = els.cropImage.naturalHeight;
  if (!stageRect.width || !stageRect.height || !imgW || !imgH) {
    els.cropImage.src = draftPhotoSource;
    return;
  }

  const baseScale = Math.max(stageRect.width / imgW, stageRect.height / imgH);
  const displayW = imgW * baseScale * cropSettings.scale;
  const displayH = imgH * baseScale * cropSettings.scale;
  const overflowX = Math.max(displayW - stageRect.width, 0);
  const overflowY = Math.max(displayH - stageRect.height, 0);
  const offsetX = (cropSettings.x / 100) * overflowX * 0.5;
  const offsetY = (cropSettings.y / 100) * overflowY * 0.5;

  els.cropImage.style.width = `${displayW}px`;
  els.cropImage.style.height = `${displayH}px`;
  els.cropImage.style.left = `calc(50% + ${offsetX}px)`;
  els.cropImage.style.top = `calc(50% + ${offsetY}px)`;
  els.cropImage.style.transform = "translate(-50%, -50%)";
}

function clampCropSettings() {
  const stageRect = els.cropStage.getBoundingClientRect();
  const imgW = els.cropImage.naturalWidth;
  const imgH = els.cropImage.naturalHeight;
  if (!stageRect.width || !stageRect.height || !imgW || !imgH) return;
  const baseScale = Math.max(stageRect.width / imgW, stageRect.height / imgH);
  const displayW = imgW * baseScale * cropSettings.scale;
  const displayH = imgH * baseScale * cropSettings.scale;
  const overflowX = Math.max(displayW - stageRect.width, 0);
  const overflowY = Math.max(displayH - stageRect.height, 0);
  if (!overflowX) cropSettings.x = 0;
  if (!overflowY) cropSettings.y = 0;
  cropSettings.x = clamp(cropSettings.x, -100, 100);
  cropSettings.y = clamp(cropSettings.y, -100, 100);
}

function syncCropPreview() {
  clampCropSettings();
  renderCropPreview();
}

function openAddDialog() {
  editItemId = null;
  draftCategory = activeCategory;
  els.itemForm.reset();
  draftPhotoOriginalDataUrl = "";
  draftPhotoDataUrl = "";
  draftPhotoFile = null;
  draftPhotoSource = "";
  setDraftPhotos([]);
  setDraftCategory(draftCategory);
  setCategoryListOpen(false);
  openDialog(els.itemDialog);
  els.itemLinkInput.focus();
}

function openEditDialog(itemId) {
  const item = state.items.find((entry) => entry.id === itemId);
  if (!item) return;

  editItemId = itemId;
  draftCategory = item.category;
  setDraftCategory(draftCategory);
  setCategoryListOpen(false);
  els.itemForm.reset();
  els.itemLinkInput.value = item.link;
  els.itemBrandInput.value = item.brand;
  els.itemNameInput.value = item.name;
  els.itemColorInput.value = item.color;
  els.itemPriceInput.value = item.price;
  draftPhotoOriginalDataUrl = item.photo;
  draftPhotoDataUrl = item.photo;
  draftPhotoSource = item.photo;
  setDraftPhotos(item.photos);
  openDialog(els.itemDialog);
  els.itemLinkInput.focus();
}

function deleteItem(itemId) {
  state.items = state.items.filter((item) => item.id !== itemId);
  if (detailItemId === itemId) {
    detailItemId = null;
    closeDialog(els.detailDialog);
  }
  if (editItemId === itemId) {
    editItemId = null;
  }
  saveState();
  renderItems();
}

function openDetailDialog(itemId) {
  const item = state.items.find((entry) => entry.id === itemId);
  if (!item) return;

  detailItemId = itemId;
  detailPhotoIndex = 0;
  renderDetailViewer();
  openDialog(els.detailDialog);
  els.detailViewerImage.focus?.();
}

function renderDetailViewer() {
  const item = currentItem();
  if (!item) return;

  const photos = item.photos.length ? item.photos : item.photo ? [item.photo] : [];
  const safeIndex = photos.length ? ((detailPhotoIndex % photos.length) + photos.length) % photos.length : 0;
  detailPhotoIndex = safeIndex;

  const currentPhoto = photos[safeIndex] || "";
  els.detailViewerImage.src = currentPhoto;
  els.detailViewerImage.alt = item.name || item.brand || "";

  els.detailViewerCounter.textContent = photos.length ? `${safeIndex + 1} / ${photos.length}` : "";
  els.detailPrevBtn.disabled = photos.length <= 1;
  els.detailNextBtn.disabled = photos.length <= 1;

  els.detailViewerThumbs.innerHTML = "";
  for (let index = 0; index < photos.length; index += 1) {
    const thumb = document.createElement("button");
    thumb.type = "button";
    thumb.className = `viewer-thumb${index === safeIndex ? " is-active" : ""}`;
    thumb.innerHTML = `<img alt="" src="${photos[index].replaceAll('"', "%22")}" />`;
    thumb.addEventListener("click", () => {
      detailPhotoIndex = index;
      renderDetailViewer();
    });
    els.detailViewerThumbs.appendChild(thumb);
  }
}

function shiftDetailPhoto(delta) {
  const item = currentItem();
  if (!item || !item.photos.length) return;
  detailPhotoIndex = (detailPhotoIndex + delta + item.photos.length) % item.photos.length;
  renderDetailViewer();
}

function renderItems() {
  els.itemGrid.innerHTML = "";

  const items = state.items
    .filter((item) => item.category === activeCategory)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  for (const item of items) {
    const node = els.itemTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.id = item.id;

    const photoWrap = node.querySelector(".card-photo-wrap");
    const photo = node.querySelector(".item-photo");
  const brand = node.querySelector(".item-brand");
  const name = node.querySelector(".item-name");
  const color = node.querySelector(".item-color");
  const price = node.querySelector(".item-price");
    const cartBtn = node.querySelector(".cart-btn");
    const menuBtn = node.querySelector(".item-menu-btn");
    const actionMenu = node.querySelector(".item-action-menu");
    const actionEdit = node.querySelector(".item-action-edit");
    const actionDelete = node.querySelector(".item-action-delete");

    const photos = getItemPhotos(item);
    const photoIndex = photos.length ? getCardPhotoIndex(item.id) % photos.length : 0;
    photo.src = photos[photoIndex] || "";
    photo.alt = item.name || item.brand || "";
    photo.addEventListener("error", () => {
      photo.removeAttribute("src");
      photo.hidden = true;
    });
    photo.addEventListener("load", () => {
      photo.hidden = false;
    });

  brand.textContent = item.brand;
  name.innerHTML = escapeHtml(item.name);
  color.textContent = item.color;
  price.textContent = item.price;

    photoWrap.addEventListener("pointerdown", (event) => {
      if (photos.length <= 1) return;
      cardSwipeState.active = true;
      cardSwipeState.pointerId = event.pointerId;
      cardSwipeState.startX = event.clientX;
      cardSwipeState.startY = event.clientY;
      photoWrap.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    photoWrap.addEventListener("pointerup", (event) => {
      if (!cardSwipeState.active || cardSwipeState.pointerId !== event.pointerId) return;
      const deltaX = event.clientX - cardSwipeState.startX;
      const deltaY = event.clientY - cardSwipeState.startY;
      if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) && photos.length > 1) {
        const direction = deltaX < 0 ? 1 : -1;
        const nextIndex = (photoIndex + direction + photos.length) % photos.length;
        setCardPhotoIndex(item.id, nextIndex);
        photo.src = photos[nextIndex] || "";
      }
      cardSwipeState.active = false;
      cardSwipeState.pointerId = null;
      if (photoWrap.hasPointerCapture(event.pointerId)) {
        photoWrap.releasePointerCapture(event.pointerId);
      }
    });

    photoWrap.addEventListener("pointercancel", (event) => {
      if (cardSwipeState.pointerId !== event.pointerId) return;
      cardSwipeState.active = false;
      cardSwipeState.pointerId = null;
    });

    cartBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      if (item.link) window.location.href = item.link;
    });

    menuBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpen = !actionMenu.hidden;
      closeAllItemMenus();
      actionMenu.hidden = isOpen;
    });

    actionEdit.addEventListener("click", (event) => {
      event.stopPropagation();
      closeAllItemMenus();
      openEditDialog(item.id);
    });

    actionDelete.addEventListener("click", (event) => {
      event.stopPropagation();
      closeAllItemMenus();
      if (window.confirm("??移대뱶瑜???젣?좉퉴??")) {
        deleteItem(item.id);
      }
    });

    els.itemGrid.appendChild(node);
  }
}

async function preparePhotoFromFile(file) {
  draftPhotoFile = file;
  draftPhotoOriginalDataUrl = await readFileAsDataUrl(file);
  draftPhotoSource = draftPhotoOriginalDataUrl;
  draftPhotoDataUrl = draftPhotoOriginalDataUrl;
  cropSettings = { scale: 1, x: 0, y: 0 };
  els.cropScaleInput.value = "1";
  els.cropImage.onload = () => {
    syncCropPreview();
  };
  els.cropOverlay.showModal();
  els.cropImage.src = draftPhotoSource;
  requestAnimationFrame(() => syncCropPreview());
}

async function appendComposedPhoto(source) {
  const finalPhoto = await compressPhotoDataUrl(source);
  draftPhotos = [...draftPhotos, finalPhoto];
  renderDraftPhotoPreview();
}

async function handlePhotoFiles(files) {
  const list = Array.from(files || []).filter(Boolean);
  if (!list.length) return;

  if (list.length === 1) {
    await preparePhotoFromFile(list[0]);
    return;
  }

  for (const file of list) {
    const dataUrl = await readFileAsDataUrl(file);
    await appendComposedPhoto(dataUrl);
  }
}

async function addOrUpdateItem() {
  const link = els.itemLinkInput.value.trim();
  const brand = els.itemBrandInput.value.trim();
  const name = els.itemNameInput.value.trim();
  const color = els.itemColorInput.value.trim();
  const price = formatPrice(els.itemPriceInput.value);
  if (!link || !brand || !name || !price) return;
  const sources = draftPhotos.length ? draftPhotos : (draftPhotoDataUrl || draftPhotoSource ? [draftPhotoDataUrl || draftPhotoSource] : []);
  const finalPhotos = [];
  for (const source of sources) {
    finalPhotos.push(await compressPhotoDataUrl(source));
  }
  if (!finalPhotos.length) return;

  const existing = editingItem();

  const item = normalizeItem({
    id: editItemId || uid(),
    category: draftCategory,
    link,
    photo: finalPhotos[0],
    photos: finalPhotos,
    brand,
    name,
    color,
    price,
    siteId: existing?.siteId || "",
    password: existing?.password || "",
    loginMethod: existing?.loginMethod || "kakao",
    updatedAt: Date.now(),
  });

  if (editItemId) {
    state.items = state.items.map((entry) => (entry.id === editItemId ? item : entry));
  } else {
    state.items.unshift(item);
  }

  try {
    saveState();
  } catch (error) {
    window.alert("사진이 너무 커서 저장이 막혔어요. 사진을 다시 선택해 주세요.");
    return;
  }
  renderItems();
}

function updateDetailFromDialog() {
  const item = currentItem();
  if (!item) return;

  const next = normalizeItem({
    ...item,
    loginMethod: els.detailLoginTypeBtn.dataset.value === "other" ? "other" : "kakao",
    siteId: els.detailSiteIdInput.value.trim(),
    password: els.detailPasswordInput.value.trim(),
    updatedAt: Date.now(),
  });

  state.items = state.items.map((entry) => (entry.id === item.id ? next : entry));
  saveState();
  renderItems();
}

els.addItemBtn.addEventListener("click", openAddDialog);
els.itemPhotoPickBtn.addEventListener("click", () => els.itemPhotoInput.click());
els.detailPrevBtn.addEventListener("click", () => shiftDetailPhoto(-1));
els.detailNextBtn.addEventListener("click", () => shiftDetailPhoto(1));
els.closeItemBtn.addEventListener("click", () => closeDialog(els.itemDialog));
els.closeDetailBtn.addEventListener("click", () => closeDialog(els.detailDialog));
els.closeCropBtn.addEventListener("click", () => {
  if (els.cropOverlay.open) els.cropOverlay.close();
  cropDragState.active = false;
  cropDragState.pointerId = null;
  draftPhotoSource = draftPhotoOriginalDataUrl || draftPhotoSource;
  draftPhotoDataUrl = draftPhotoOriginalDataUrl || draftPhotoSource;
  syncCropPreview();
});

els.itemDialog.addEventListener("click", (event) => {
  if (event.target === els.itemDialog) closeDialog(els.itemDialog);
});

els.detailDialog.addEventListener("click", (event) => {
  if (event.target === els.detailDialog) closeDialog(els.detailDialog);
});

els.itemSaveBtn.addEventListener("click", async () => {
  await addOrUpdateItem();
  closeDialog(els.itemDialog);
});

els.itemForm.addEventListener("invalid", (event) => {
  event.preventDefault();
}, true);

els.detailSaveBtn.addEventListener("click", () => {
  updateDetailFromDialog();
  closeDialog(els.detailDialog);
});

els.itemPriceInput.addEventListener("input", (event) => {
  event.target.value = formatPrice(event.target.value);
});

els.itemPhotoInput.addEventListener("change", async () => {
  const files = els.itemPhotoInput.files;
  if (!files || !files.length) return;
  await handlePhotoFiles(files);
  els.itemPhotoInput.value = "";
});

els.cropSaveBtn.addEventListener("click", async () => {
  if (!draftPhotoSource) return;
  draftPhotoDataUrl = await cropDataUrl(draftPhotoSource, cropSettings);
  draftPhotoSource = draftPhotoDataUrl;
  draftPhotos = [...draftPhotos, draftPhotoDataUrl];
  renderDraftPhotoPreview();
  if (els.cropOverlay.open) els.cropOverlay.close();
});

els.cropScaleInput.addEventListener("input", (event) => {
  cropSettings.scale = Number(event.target.value);
  syncCropPreview();
});

function updateCropOffsetFromDrag(clientX, clientY) {
  const stageRect = els.cropStage.getBoundingClientRect();
  const imgW = els.cropImage.naturalWidth;
  const imgH = els.cropImage.naturalHeight;
  if (!stageRect.width || !stageRect.height || !imgW || !imgH) return;

  const baseScale = Math.max(stageRect.width / imgW, stageRect.height / imgH);
  const displayW = imgW * baseScale * cropSettings.scale;
  const displayH = imgH * baseScale * cropSettings.scale;
  const overflowX = Math.max(displayW - stageRect.width, 0);
  const overflowY = Math.max(displayH - stageRect.height, 0);

  if (overflowX > 0) {
    const maxOffsetX = overflowX * 0.5;
    const dragX = clientX - cropDragState.startX;
    cropSettings.x = clamp(cropDragState.startCropX + (dragX / maxOffsetX) * 100, -100, 100);
  } else {
    cropSettings.x = 0;
  }

  if (overflowY > 0) {
    const maxOffsetY = overflowY * 0.5;
    const dragY = clientY - cropDragState.startY;
    cropSettings.y = clamp(cropDragState.startCropY + (dragY / maxOffsetY) * 100, -100, 100);
  } else {
    cropSettings.y = 0;
  }

  syncCropPreview();
}

els.cropStage.addEventListener("pointerdown", (event) => {
  if (!draftPhotoSource || !els.cropOverlay.open) return;
  cropDragState.active = true;
  cropDragState.pointerId = event.pointerId;
  cropDragState.startX = event.clientX;
  cropDragState.startY = event.clientY;
  cropDragState.startCropX = cropSettings.x;
  cropDragState.startCropY = cropSettings.y;
  els.cropStage.setPointerCapture(event.pointerId);
  event.preventDefault();
});

els.cropStage.addEventListener("pointermove", (event) => {
  if (!cropDragState.active || cropDragState.pointerId !== event.pointerId) return;
  updateCropOffsetFromDrag(event.clientX, event.clientY);
  event.preventDefault();
});

function endCropDrag(event) {
  if (!cropDragState.active || cropDragState.pointerId !== event.pointerId) return;
  cropDragState.active = false;
  cropDragState.pointerId = null;
  if (els.cropStage.hasPointerCapture(event.pointerId)) {
    els.cropStage.releasePointerCapture(event.pointerId);
  }
}

els.cropStage.addEventListener("pointerup", endCropDrag);
els.cropStage.addEventListener("pointercancel", endCropDrag);

els.itemCategoryBtn.addEventListener("click", () => {
  setCategoryListOpen(!categoryListOpen);
});

els.categoryTabs.addEventListener("click", (event) => {
  const button = event.target.closest(".tab-btn");
  if (!button) return;
  setActiveCategory(button.dataset.category);
});

els.itemCategoryList.addEventListener("click", (event) => {
  const button = event.target.closest(".category-option");
  if (!button) return;
  setActiveCategory(button.dataset.category);
  setDraftCategory(button.dataset.category);
  setCategoryListOpen(false);
});

els.itemGrid.addEventListener("click", (event) => {
  if (!event.target.closest(".item-action-menu") && !event.target.closest(".item-menu-btn")) {
    closeAllItemMenus();
  }
});

els.detailLoginTypeBtn.addEventListener("click", () => {
  setDetailLoginTypeListOpen(!detailLoginTypeListOpen);
});

els.detailLoginTypeList.addEventListener("click", (event) => {
  const button = event.target.closest(".category-option");
  if (!button) return;
  els.detailLoginTypeBtn.dataset.value = button.dataset.loginType;
  updateDetailLoginTypeButton();
  setDetailLoginTypeListOpen(false);
  if (button.dataset.loginType === "kakao") {
    els.detailSiteIdInput.value = "";
    els.detailPasswordInput.value = "";
  }
});

document.addEventListener("click", (event) => {
  if (els.itemDialog.open) {
    const insideItemPicker =
      event.target === els.itemCategoryBtn || els.itemCategoryList.contains(event.target);
    if (!insideItemPicker && !els.itemDialog.contains(event.target)) {
      setCategoryListOpen(false);
    }
  }

  if (els.detailDialog.open) {
    const insideLoginPicker =
      event.target === els.detailLoginTypeBtn || els.detailLoginTypeList.contains(event.target);
    if (!insideLoginPicker && !els.detailDialog.contains(event.target)) {
      setDetailLoginTypeListOpen(false);
    }
  }

  if (!event.target.closest(".item-card")) {
    closeAllItemMenus();
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeDialog(els.itemDialog);
    closeDialog(els.detailDialog);
    if (els.cropOverlay.open) els.cropOverlay.close();
    return;
  }
  if (!els.detailDialog.open) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    shiftDetailPhoto(-1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    shiftDetailPhoto(1);
  }
});

window.addEventListener("load", () => {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  const initialCategory = location.hash.replace("#", "");
  if (CATEGORIES.includes(initialCategory)) {
    setActiveCategory(initialCategory, false);
  }
});

window.addEventListener("hashchange", () => {
  const nextCategory = location.hash.replace("#", "");
  if (CATEGORIES.includes(nextCategory)) {
    setActiveCategory(nextCategory, false);
  }
});

renderTabs();
updateCategoryButton();
updateDetailLoginTypeButton();
renderItems();


