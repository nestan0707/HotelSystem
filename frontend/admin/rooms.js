function formatRoomStatusLabel(status) {
    if (status === "temizlikte") return "KİRLİ";
    return formatStatus(status);
}

function updateOccupancyMetrics() {
    const total = adminRooms.length;
    const todayStr = formatDateKey(new Date());
    const occupiedByStatus = adminRooms.filter(r => r.status === "dolu").length;
    const activeReservationsToday = adminReservations.filter(r =>
        r.status !== "iptal" && r.checkInDate <= todayStr && r.checkOutDate > todayStr
    ).length;

    const occupiedCount = Math.max(occupiedByStatus, activeReservationsToday);
    const availableCount = Math.max(0, total - occupiedCount);
    const occupancyRate = total > 0 ? Math.round((occupiedCount / total) * 100) : 0;

    document.getElementById("stat-total-rooms").textContent = total;
    document.getElementById("stat-available-rooms").textContent = availableCount;
    document.getElementById("stat-occupancy-rate").textContent = `%${occupancyRate}`;
    document.getElementById("occupancy-bar-fill").style.width = `${occupancyRate}%`;
}

async function fileToCompressedPngDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = ev => {
            const img = new Image();
            img.onload = () => {
                const maxW = 640;
                const scale = img.width > maxW ? maxW / img.width : 1;
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL("image/jpeg", 0.72));
            };
            img.onerror = reject;
            img.src = ev.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function uploadOrEncodeFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return [];
    try {
        const fd = new FormData();
        files.forEach(f => fd.append("files", f));
        const uploadedUrls = await apiRequest("/rooms/upload-images", { method: "POST", body: fd });
        if (Array.isArray(uploadedUrls) && uploadedUrls.length) return uploadedUrls;
    } catch {}
    const dataUrls = [];
    for (const f of files) {
        dataUrls.push(await fileToCompressedPngDataUrl(f));
    }
    return dataUrls;
}

function handleNewRoomFilesPreview(e) {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    pendingNewRoomFiles = [...pendingNewRoomFiles, ...selected];
    e.target.value = "";
    renderNewRoomPreviewStrip();
}

function setMainPendingFile(index) {
    mainPhotoIndex = index;
    renderNewRoomPreviewStrip();
}

function removePendingFile(index) {
    pendingNewRoomFiles.splice(index, 1);
    if (mainPhotoIndex >= pendingNewRoomFiles.length) mainPhotoIndex = Math.max(0, pendingNewRoomFiles.length - 1);
    renderNewRoomPreviewStrip();
}

function renderNewRoomPreviewStrip() {
    const strip = document.getElementById("new-room-preview-strip");
    if (!strip) return;
    strip.innerHTML = pendingNewRoomFiles.map((file, idx) => {
        const isMain = idx === mainPhotoIndex;
        return `
            <div class="photo-preview-item" style="position:relative; border:2px solid ${isMain ? "#ea580c" : "#e2e8f0"}; border-radius:8px; padding:2px;">
                <img src="${URL.createObjectURL(file)}" alt="${file.name}" onclick="setMainPendingFile(${idx})" style="cursor:pointer; width:84px; height:60px; object-fit:cover; border-radius:6px; display:block;">
                <button type="button" onclick="setMainPendingFile(${idx})" style="position:absolute; bottom:4px; left:4px; right:4px; background:${isMain ? "#ea580c" : "rgba(15,23,42,0.75)"}; color:#fff; border:none; border-radius:4px; font-size:0.65rem; padding:2px 0; cursor:pointer;">
                    ${isMain ? "★ MAIN" : "Main Yap"}
                </button>
                <button type="button" onclick="removePendingFile(${idx})" style="position:absolute; top:-6px; right:-6px; background:#dc2626; color:#fff; border:none; border-radius:50%; width:18px; height:18px; font-size:12px; line-height:1; cursor:pointer;">&times;</button>
            </div>
        `;
    }).join("");
}

function slideAdminPhoto(roomId, step) {
    const room = adminRooms.find(r => r.id === roomId);
    if (!room) return;
    const images = getRoomImages(room);
    if (images.length <= 1) return;
    const nextIdx = ((adminSlideIndex[roomId] || 0) + step + images.length) % images.length;
    adminSlideIndex[roomId] = nextIdx;
    const imgEl = document.getElementById(`admin-room-img-${roomId}`);
    const badgeEl = document.getElementById(`admin-room-cnt-${roomId}`);
    if (imgEl) imgEl.src = images[nextIdx];
    if (badgeEl) badgeEl.textContent = `${nextIdx + 1}/${images.length}`;
}

function openRoomDetailModal(roomId) {
    const room = adminRooms.find(r => Number(r.id) === Number(roomId));
    if (!room) return;
    modalRoomId = roomId;
    modalSlideIdx = 0;
    document.getElementById("room-detail-title").textContent = `Oda ${room.roomNumber} - ${room.roomTypeName}`;
    renderRoomDetailModalContent(room);
    document.getElementById("room-detail-modal").classList.remove("hidden");
}

function closeRoomDetailModal() {
    document.getElementById("room-detail-modal").classList.add("hidden");
}

function slideModalRoomPhoto(step) {
    const room = adminRooms.find(r => Number(r.id) === Number(modalRoomId));
    if (!room) return;
    const images = getRoomImages(room);
    if (images.length <= 1) return;
    modalSlideIdx = (modalSlideIdx + step + images.length) % images.length;
    renderRoomDetailModalContent(room);
}

function setModalRoomPhoto(idx) {
    const room = adminRooms.find(r => Number(r.id) === Number(modalRoomId));
    if (!room) return;
    modalSlideIdx = idx;
    renderRoomDetailModalContent(room);
}

function renderRoomDetailModalContent(room) {
    const images = getRoomImages(room);
    const currentSrc = images[modalSlideIdx] || images[0];
    const hasMulti = images.length > 1;
    const thumbs = hasMulti
        ? `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">${images.map((src, i) => `<img src="${src}" onclick="setModalRoomPhoto(${i})" style="width:72px; height:48px; object-fit:cover; border-radius:6px; cursor:pointer; border:2px solid ${i === modalSlideIdx ? '#ea580c' : '#e2e8f0'};">`).join("")}</div>`
        : "";
    document.getElementById("room-detail-body").innerHTML = `
        <div style="position:relative; width:100%; height:300px; border-radius:10px; overflow:hidden; background:#0f172a;">
            <img src="${currentSrc}" alt="Oda ${room.roomNumber}" style="width:100%; height:100%; object-fit:cover;">
            ${hasMulti ? `
                <button type="button" onclick="slideModalRoomPhoto(-1)" style="position:absolute; left:10px; top:50%; transform:translateY(-50%); background:rgba(0,0,0,0.65); color:#fff; border:none; border-radius:50%; width:36px; height:36px; font-size:20px; cursor:pointer;">‹</button>
                <button type="button" onclick="slideModalRoomPhoto(1)" style="position:absolute; right:10px; top:50%; transform:translateY(-50%); background:rgba(0,0,0,0.65); color:#fff; border:none; border-radius:50%; width:36px; height:36px; font-size:20px; cursor:pointer;">›</button>
                <span style="position:absolute; bottom:10px; right:12px; background:rgba(0,0,0,0.75); color:#fff; font-size:0.78rem; padding:3px 10px; border-radius:12px;">${modalSlideIdx + 1} / ${images.length}</span>
            ` : ""}
        </div>
        ${thumbs}
        <div style="margin-top:16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:14px; font-size:0.9rem; line-height:1.7;">
            <div><strong>Oda Numarası:</strong> ${room.roomNumber} (${room.floor}. Kat)</div>
            <div><strong>Oda Tipi:</strong> ${room.roomTypeName}</div>
            <div><strong>Gecelik Fiyat:</strong> ${room.basePrice} TL</div>
            <div><strong>Durum:</strong> <span class="badge ${room.status}">${formatRoomStatusLabel(room.status)}</span></div>
            <div style="margin-top:6px;"><strong>Açıklama:</strong> ${getRoomDescription(room)}</div>
        </div>
    `;
}

function openEditRoomModal(roomId) {
    const room = adminRooms.find(r => Number(r.id) === Number(roomId));
    if (!room) return;
    editRoomId = room.id;
    editRoomImages = (room.imageUrl && room.imageUrl.trim() !== "") ? getRoomImages(room) : [];

    let modal = document.getElementById("edit-room-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "edit-room-modal";
        modal.className = "modal";
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div class="modal-content" style="max-width:620px; max-height:90vh; overflow-y:auto;">
            <div class="modal-header">
                <h3>Oda ${room.roomNumber} - Detayları Güncelle</h3>
                <button type="button" class="close-btn" onclick="closeEditRoomModal()">&times;</button>
            </div>
            <form id="edit-room-form" onsubmit="saveEditRoom(event)">
                <div class="form-row">
                    <label>Oda Açıklaması</label>
                    <textarea id="edit-room-desc" rows="3">${room.description || ""}</textarea>
                </div>
                <div class="form-row">
                    <label>Oda Durumu</label>
                    <select id="edit-room-status">
                        <option value="bos" ${room.status === "bos" ? "selected" : ""}>Müsait</option>
                        <option value="temizlikte" ${room.status === "temizlikte" ? "selected" : ""}>Kirli</option>
                        <option value="bakimda" ${room.status === "bakimda" ? "selected" : ""}>Bakımda</option>
                        <option value="dolu" ${room.status === "dolu" ? "selected" : ""}>Dolu</option>
                    </select>
                </div>
                <div class="form-row">
                    <label>Mevcut Fotoğraflar (★ Main = Kapak Fotoğrafı)</label>
                    <div id="edit-room-gallery" style="display:flex; flex-wrap:wrap; gap:10px; margin-top:6px;"></div>
                </div>
                <div class="form-row">
                    <label>Yeni Fotoğraf Ekle (PNG / JPG - Çoklu)</label>
                    <input type="file" id="edit-room-new-files" accept="image/png, image/jpeg, image/webp" multiple onchange="handleEditRoomNewFiles(event)">
                </div>
                <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px;">
                    <button type="button" class="btn outline-dark" onclick="closeEditRoomModal()">İptal</button>
                    <button type="submit" class="btn primary">Değişiklikleri Kaydet</button>
                </div>
            </form>
        </div>
    `;
    renderEditRoomGallery();
    modal.classList.remove("hidden");
}

function closeEditRoomModal() {
    const modal = document.getElementById("edit-room-modal");
    if (modal) modal.classList.add("hidden");
}

function renderEditRoomGallery() {
    const container = document.getElementById("edit-room-gallery");
    if (!container) return;
    if (!editRoomImages.length) {
        container.innerHTML = `<span class="muted-text">Henüz fotoğraf eklenmemiş.</span>`;
        return;
    }
    container.innerHTML = editRoomImages.map((src, idx) => {
        const isMain = idx === 0;
        return `
            <div style="position:relative; width:100px; height:72px; border:2px solid ${isMain ? "#ea580c" : "#cbd5e1"}; border-radius:8px; overflow:hidden;">
                <img src="${src}" style="width:100%; height:100%; object-fit:cover; display:block;">
                <button type="button" onclick="setEditRoomMainPhoto(${idx})" style="position:absolute; bottom:2px; left:2px; right:2px; background:${isMain ? "#ea580c" : "rgba(15,23,42,0.75)"}; color:#fff; border:none; border-radius:4px; font-size:0.65rem; padding:2px 0; cursor:pointer;">
                    ${isMain ? "★ MAIN" : "Main Yap"}
                </button>
                <button type="button" onclick="removeEditRoomPhoto(${idx})" style="position:absolute; top:2px; right:2px; background:#dc2626; color:#fff; border:none; border-radius:50%; width:18px; height:18px; font-size:12px; line-height:1; cursor:pointer;">&times;</button>
            </div>
        `;
    }).join("");
}

function setEditRoomMainPhoto(idx) {
    if (idx <= 0 || idx >= editRoomImages.length) return;
    const [main] = editRoomImages.splice(idx, 1);
    editRoomImages.unshift(main);
    renderEditRoomGallery();
}

function removeEditRoomPhoto(idx) {
    editRoomImages.splice(idx, 1);
    renderEditRoomGallery();
}

async function handleEditRoomNewFiles(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
        const newUrls = await uploadOrEncodeFiles(files);
        editRoomImages = [...editRoomImages, ...newUrls];
        e.target.value = "";
        renderEditRoomGallery();
        showToast(`${newUrls.length} yeni fotoğraf eklendi (Kaydet'e basmayı unutmayın)`, "success");
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function saveEditRoom(e) {
    e.preventDefault();
    const room = adminRooms.find(r => Number(r.id) === Number(editRoomId));
    if (!room) return;
    const description = document.getElementById("edit-room-desc").value.trim();
    const status = document.getElementById("edit-room-status").value;
    const imageUrl = editRoomImages.join("|||");

    try {
        await apiRequest(`/rooms/${editRoomId}`, {
            method: "PUT",
            body: JSON.stringify({ description, status, imageUrl })
        });
        closeEditRoomModal();
        recordClientLog("Oda", "UPDATE", `Oda ${room.roomNumber} detayları güncellendi`);
        showToast(`Oda ${room.roomNumber} güncellendi`, "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(`Güncelleme başarısız: ${err.message}`, "error");
    }
}

async function loadRoomTypes() {
    try {
        adminRoomTypes = await apiRequest("/room-types");
    } catch {
        adminRoomTypes = [];
    }
    const typeSelect = document.getElementById("new-room-type");
    if (typeSelect) {
        typeSelect.innerHTML = `<option value="">Oda Tipi Seçin</option>` +
            adminRoomTypes.map(rt => `<option value="${rt.id}">${rt.name} (${rt.capacity} Kişilik - ${rt.basePrice} TL)</option>`).join("");
    }
    const seasonSelect = document.getElementById("season-room-type");
    if (seasonSelect) {
        seasonSelect.innerHTML = `<option value="">Oda Tipi Seçin</option>` +
            adminRoomTypes.map(rt => `<option value="${rt.id}">${rt.name}</option>`).join("");
    }
}

async function loadAdminRooms() {
    adminRooms = await apiRequest("/rooms");
    let seasonalPrices = [];
    try {
        seasonalPrices = await apiRequest("/seasonal-prices");
    } catch {
        seasonalPrices = [];
    }
    const todayStr = formatDateKey(new Date());

    const getEffectivePrice = (room) => {
        const match = seasonalPrices.find(sp =>
            sp.roomType &&
            Number(sp.roomType.id) === Number(room.roomTypeId) &&
            sp.startDate <= todayStr &&
            sp.endDate >= todayStr
        );
        return match ? Number(match.nightlyPrice).toFixed(2) : room.basePrice;
    };

    const tbody = document.getElementById("admin-rooms-tbody");
    if (tbody) {
        tbody.innerHTML = adminRooms.map(r => {
            const images = getRoomImages(r);
            const hasMulti = images.length > 1;
            return `
                <tr>
                    <td>
                        <div onclick="openRoomDetailModal(${r.id})" style="position:relative; width:88px; height:56px; cursor:pointer;" title="Oda detaylarını aç">
                            <img id="admin-room-img-${r.id}" src="${images[0]}" alt="${r.roomTypeName}" style="width:100%; height:100%; object-fit:cover; border-radius:6px;">
                            ${hasMulti ? `
                                <button type="button" onclick="event.stopPropagation(); slideAdminPhoto(${r.id}, -1)" style="position:absolute; left:2px; top:50%; transform:translateY(-50%); background:rgba(0,0,0,0.6); color:#fff; border:none; border-radius:50%; width:18px; height:18px; cursor:pointer;">‹</button>
                                <button type="button" onclick="event.stopPropagation(); slideAdminPhoto(${r.id}, 1)" style="position:absolute; right:2px; top:50%; transform:translateY(-50%); background:rgba(0,0,0,0.6); color:#fff; border:none; border-radius:50%; width:18px; height:18px; cursor:pointer;">›</button>
                                <span id="admin-room-cnt-${r.id}" style="position:absolute; bottom:2px; right:4px; background:rgba(0,0,0,0.7); color:#fff; font-size:0.65rem; padding:1px 5px; border-radius:6px;">1/${images.length}</span>
                            ` : ""}
                        </div>
                    </td>
                    <td onclick="openRoomDetailModal(${r.id})" style="cursor:pointer; text-decoration:underline;"><strong>${r.roomNumber}</strong></td>
                    <td>${r.floor}. Kat</td>
                    <td>${r.roomTypeName}</td>
                    <td style="max-width:230px; font-size:0.82rem; color:#475569;">${getRoomDescription(r)}</td>
                    <td>${getEffectivePrice(r)} TL</td>
                    <td><span class="badge ${r.status}">${formatRoomStatusLabel(r.status)}</span></td>
                    <td>
                        <div style="display:flex; flex-direction:column; gap:6px;">
                            ${r.status === "temizlikte"
                                ? `<button type="button" class="btn success sm" onclick="changeRoomStatus(${r.id}, 'bos')">✓ Oda Temizlendi</button>`
                                : (r.status === "dolu"
                                    ? `<span class="muted-text" style="font-size:0.78rem; text-align:center;">Misafir İçeride</span>`
                                    : (r.status === "bakimda"
                                        ? `<button type="button" class="btn outline-dark sm" onclick="changeRoomStatus(${r.id}, 'bos')">Bakımı Bitir</button>`
                                        : `<button type="button" class="btn outline-dark sm" onclick="changeRoomStatus(${r.id}, 'temizlikte')">Kirliye Al</button>`
                                    )
                                )
                            }
                            <button type="button" class="btn primary sm" onclick="openEditRoomModal(${r.id})">Oda Detaylarını Güncelle</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join("");
    }

    if (!adminRoomTypes.length) {
        const uniqueTypes = new Map();
        adminRooms.forEach(r => {
            if (r.roomTypeId && !uniqueTypes.has(r.roomTypeId)) {
                uniqueTypes.set(r.roomTypeId, { id: r.roomTypeId, name: r.roomTypeName, basePrice: r.basePrice });
            }
        });
        const typeSelect = document.getElementById("new-room-type");
        if (typeSelect) {
            typeSelect.innerHTML = `<option value="">Oda Tipi Seçin</option>` +
                Array.from(uniqueTypes.values()).map(rt => `<option value="${rt.id}">${rt.name} (${rt.basePrice} TL)</option>`).join("");
        }
        const seasonSelect = document.getElementById("season-room-type");
        if (seasonSelect) {
            seasonSelect.innerHTML = `<option value="">Oda Tipi Seçin</option>` +
                Array.from(uniqueTypes.values()).map(rt => `<option value="${rt.id}">${rt.name}</option>`).join("");
        }
    }

    const resRoomSelect = document.getElementById("res-room-select");
    if (resRoomSelect) {
        resRoomSelect.innerHTML = `<option value="">Oda Seçin</option>` +
            adminRooms.map(r => `<option value="${r.id}">Oda ${r.roomNumber} - ${r.roomTypeName} (${formatRoomStatusLabel(r.status)})</option>`).join("");
    }
}

async function handleCreateRoom(e) {
    e.preventDefault();
    const roomNumber = document.getElementById("new-room-number").value.trim();
    const floor = parseInt(document.getElementById("new-room-floor").value, 10);
    const roomTypeId = parseInt(document.getElementById("new-room-type").value, 10);
    const description = document.getElementById("new-room-desc").value.trim();

    if (!roomNumber || isNaN(floor) || isNaN(roomTypeId)) {
        return showToast("Lütfen oda numarası, kat ve oda tipini doldurun.", "error");
    }

    try {
        const orderedFiles = [...pendingNewRoomFiles];
        if (mainPhotoIndex > 0 && mainPhotoIndex < orderedFiles.length) {
            const [mainFile] = orderedFiles.splice(mainPhotoIndex, 1);
            orderedFiles.unshift(mainFile);
        }
        const imageUrls = await uploadOrEncodeFiles(orderedFiles);
        await apiRequest("/rooms", {
            method: "POST",
            body: JSON.stringify({ roomNumber, floor, roomTypeId, status: "bos", description, imageUrl: imageUrls.join("|||") })
        });
        e.target.reset();
        pendingNewRoomFiles = [];
        mainPhotoIndex = 0;
        renderNewRoomPreviewStrip();
        recordClientLog("Oda", "INSERT", `Yeni oda eklendi: Oda ${roomNumber}`);
        showToast(`Oda ${roomNumber} kaydedildi`, "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(`Oda eklenemedi: ${err.message}`, "error");
    }
}

async function changeRoomStatus(roomId, status) {
    try {
        await apiRequest(`/rooms/${roomId}/status?status=${status}`, { method: "PATCH" });
        const room = adminRooms.find(r => r.id === roomId);
        recordClientLog("Oda", "UPDATE", `Oda ${room ? room.roomNumber : roomId} durumu '${formatRoomStatusLabel(status)}' yapıldı`);
        showToast("Oda durumu güncellendi", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function loadSeasonalPrices() {
    const tbody = document.getElementById("admin-seasons-tbody");
    if (!tbody) return;
    let list = [];
    try {
        list = await apiRequest("/seasonal-prices");
    } catch {
        list = [];
    }
    tbody.innerHTML = list.length
        ? list.map(sp => `
            <tr>
                <td>#${sp.id}</td>
                <td><strong>${sp.roomType ? sp.roomType.name : "-"}</strong></td>
                <td>${sp.startDate}</td>
                <td>${sp.endDate}</td>
                <td><strong>${Number(sp.nightlyPrice).toFixed(2)} TL</strong></td>
                <td><button type="button" class="btn danger sm" onclick="deleteSeasonPrice(${sp.id})">Sil</button></td>
            </tr>
        `).join("")
        : `<tr><td colspan="6" class="muted-text">Henüz sezon fiyatı tanımlanmamış.</td></tr>`;
}

async function handleCreateSeasonPrice(e) {
    e.preventDefault();
    const roomTypeId = parseInt(document.getElementById("season-room-type").value, 10);
    const startDate = document.getElementById("season-start").value;
    const endDate = document.getElementById("season-end").value;
    const nightlyPrice = parseFloat(document.getElementById("season-price").value);

    try {
        await apiRequest("/seasonal-prices", {
            method: "POST",
            body: JSON.stringify({ roomTypeId, startDate, endDate, nightlyPrice })
        });
        e.target.reset();
        recordClientLog("SezonFiyati", "INSERT", `Yeni sezon fiyatı eklendi (${startDate} → ${endDate}, ${nightlyPrice} TL)`);
        showToast("Sezon fiyatı kaydedildi", "success");
        await loadSeasonalPrices();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function deleteSeasonPrice(id) {
    try {
        await apiRequest(`/seasonal-prices/${id}`, { method: "DELETE" });
        recordClientLog("SezonFiyati", "DELETE", `Sezon fiyatı #${id} silindi`);
        showToast("Sezon fiyatı silindi", "success");
        await loadSeasonalPrices();
    } catch (err) {
        showToast(err.message, "error");
    }
}