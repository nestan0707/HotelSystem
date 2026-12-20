let adminRooms = [];
let adminRoomTypes = [];
let adminGuests = [];
let adminReservations = [];
let adminStays = [];
let adminPayments = [];
let localSessionLogs = [];
let pendingNewRoomFiles = [];
let mainPhotoIndex = 0;
let calendarPageOffset = 0;
let modalRoomId = null;
let modalSlideIdx = 0;
const CALENDAR_PAGE_SIZE = 10;
const adminSlideIndex = {};

document.addEventListener("DOMContentLoaded", () => {
    const rawUser = localStorage.getItem("hotel_admin_user");
    if (!rawUser) {
        window.location.href = "index.html";
        return;
    }

    const user = JSON.parse(rawUser);
    document.getElementById("admin-user-label").textContent = `Hoş geldin, ${user.username}`;

    try {
        const savedLogs = localStorage.getItem("hillfort_session_logs");
        if (savedLogs) localSessionLogs = JSON.parse(savedLogs);
    } catch {}

    document.getElementById("btn-logout-admin").addEventListener("click", () => {
        localStorage.removeItem("hotel_admin_user");
        window.location.href = "index.html";
    });

    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            const target = btn.dataset.tab;
            document.querySelectorAll(".tab-content").forEach(sec => sec.classList.add("hidden"));
            document.getElementById(`tab-${target}`).classList.remove("hidden");
        });
    });

    document.getElementById("new-room-files").addEventListener("change", handleNewRoomFilesPreview);
    document.getElementById("create-room-form").addEventListener("submit", handleCreateRoom);
    document.getElementById("admin-guest-form").addEventListener("submit", handleCreateGuest);
    document.getElementById("guest-search-input").addEventListener("input", renderGuestsSection);
    document.getElementById("admin-res-form").addEventListener("submit", handleCreateReservation);
    document.getElementById("payment-form").addEventListener("submit", handlePayment);
    document.getElementById("pay-stay-select").addEventListener("change", handlePayStayChange);

    loadAllAdminData();
});

function formatTurkeyTime(dateInput) {
    const d = dateInput ? new Date(dateInput) : new Date();
    if (isNaN(d.getTime())) return String(dateInput || "-");
    const parts = new Intl.DateTimeFormat("tr-TR", {
        timeZone: "Europe/Istanbul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    }).formatToParts(d);
    const get = t => (parts.find(p => p.type === t) || {}).value || "00";
    return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}

function formatDateKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function recordClientLog(tableName, actionType, detail) {
    localSessionLogs.unshift({
        id: `Y-${localSessionLogs.length + 1}`,
        tableName,
        actionType,
        detail,
        createdAt: formatTurkeyTime(new Date())
    });
    try {
        localStorage.setItem("hillfort_session_logs", JSON.stringify(localSessionLogs.slice(0, 50)));
    } catch {}
}

function getLocalPayments() {
    try {
        const raw = localStorage.getItem("hillfort_payments");
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveLocalPayment(paymentObj) {
    const list = getLocalPayments();
    list.push(paymentObj);
    try {
        localStorage.setItem("hillfort_payments", JSON.stringify(list));
    } catch {}
}

async function loadAllAdminData() {
    const badge = document.getElementById("api-status-admin");
    try {
        await Promise.all([
            loadRoomTypes(),
            loadAdminRooms(),
            loadAdminGuests(),
            loadAdminReservations()
        ]);
        await loadPaymentsAndStays();
        updateOccupancyMetrics();
        renderGuestsSection();
        renderReservationsSection();
        renderRoomCalendar();
        await loadActionLogs();

        badge.textContent = "API Bağlı";
        badge.className = "status-badge online";
    } catch (err) {
        badge.textContent = "API Bağlantı Hatası";
        badge.className = "status-badge offline";
        console.error(err);
    }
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
    if (mainPhotoIndex >= pendingNewRoomFiles.length) {
        mainPhotoIndex = Math.max(0, pendingNewRoomFiles.length - 1);
    }
    renderNewRoomPreviewStrip();
}

function renderNewRoomPreviewStrip() {
    document.getElementById("new-room-preview-strip").innerHTML = pendingNewRoomFiles.map((file, idx) => {
        const isMain = idx === mainPhotoIndex;
        return `
            <div class="photo-preview-item" style="position:relative; border:2px solid ${isMain ? "#ea580c" : "#e2e8f0"}; border-radius:8px; padding:2px;">
                <img src="${URL.createObjectURL(file)}" alt="${file.name}" onclick="setMainPendingFile(${idx})" style="cursor:pointer; width:84px; height:60px; object-fit:cover; border-radius:6px; display:block;" title="Ana fotoğraf yapmak için tıkla">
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
        ? `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
            ${images.map((src, i) => `
                <img src="${src}" onclick="setModalRoomPhoto(${i})"
                     style="width:72px; height:48px; object-fit:cover; border-radius:6px; cursor:pointer; border:2px solid ${i === modalSlideIdx ? '#ea580c' : '#e2e8f0'};">
            `).join("")}
           </div>`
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
            <div><strong>Durum:</strong> <span class="badge ${room.status}">${formatStatus(room.status)}</span></div>
            <div style="margin-top:6px;"><strong>Açıklama:</strong> ${getRoomDescription(room)}</div>
        </div>
    `;
}

async function appendPhotosToRoom(roomId, fileInput) {
    const room = adminRooms.find(r => r.id === roomId);
    if (!room || !fileInput.files || !fileInput.files.length) return;

    try {
        const newUrls = await uploadOrEncodeFiles(fileInput.files);
        const existing = (room.imageUrl && room.imageUrl.trim() !== "") ? getRoomImages(room) : [];
        const merged = [...existing, ...newUrls].join("|||");

        await apiRequest(`/rooms/${roomId}`, {
            method: "PUT",
            body: JSON.stringify({ ...room, roomType: { id: room.roomTypeId }, imageUrl: merged })
        });
        recordClientLog("Oda", "UPDATE", `Oda ${room.roomNumber} galerisine ${newUrls.length} yeni fotoğraf eklendi`);
        showToast(`${newUrls.length} fotoğraf oda galerisine eklendi`, "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function loadRoomTypes() {
    try {
        adminRoomTypes = await apiRequest("/room-types");
    } catch {
        adminRoomTypes = [];
    }
    document.getElementById("new-room-type").innerHTML = `<option value="">Oda Tipi Seçin</option>` +
        adminRoomTypes.map(rt => `<option value="${rt.id}">${rt.name} (${rt.capacity} Kişilik - ${rt.basePrice} TL)</option>`).join("");
}

async function loadAdminRooms() {
    adminRooms = await apiRequest("/rooms");
    document.getElementById("admin-rooms-tbody").innerHTML = adminRooms.map(r => {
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
                <td onclick="openRoomDetailModal(${r.id})" style="cursor:pointer; text-decoration:underline;" title="Oda detaylarını ve fotoğraf galerisini aç"><strong>${r.roomNumber}</strong></td>
                <td>${r.floor}. Kat</td>
                <td>${r.roomTypeName}</td>
                <td style="max-width:230px; font-size:0.82rem; color:#475569;">${getRoomDescription(r)}</td>
                <td>${r.basePrice} TL</td>
                <td><span class="badge ${r.status}">${formatStatus(r.status)}</span></td>
                <td>
                    <div style="display:flex; flex-direction:column; gap:6px;">
                        <select onchange="changeRoomStatus(${r.id}, this.value)">
                            <option value="bos" ${r.status === "bos" ? "selected" : ""}>Müsait</option>
                            <option value="dolu" ${r.status === "dolu" ? "selected" : ""}>Dolu</option>
                            <option value="temizlikte" ${r.status === "temizlikte" ? "selected" : ""}>Temizlikte</option>
                            <option value="bakimda" ${r.status === "bakimda" ? "selected" : ""}>Bakımda</option>
                        </select>
                        <label class="btn outline-dark sm" style="cursor:pointer; font-size:0.75rem;">
                            + PNG Ekle
                            <input type="file" accept="image/png, image/jpeg, image/webp" multiple style="display:none;" onchange="appendPhotosToRoom(${r.id}, this)">
                        </label>
                    </div>
                </td>
            </tr>
        `;
    }).join("");

    if (!adminRoomTypes.length) {
        const uniqueTypes = new Map();
        adminRooms.forEach(r => {
            if (r.roomTypeId && !uniqueTypes.has(r.roomTypeId)) {
                uniqueTypes.set(r.roomTypeId, { id: r.roomTypeId, name: r.roomTypeName, basePrice: r.basePrice });
            }
        });
        document.getElementById("new-room-type").innerHTML = `<option value="">Oda Tipi Seçin</option>` +
            Array.from(uniqueTypes.values()).map(rt => `<option value="${rt.id}">${rt.name} (${rt.basePrice} TL)</option>`).join("");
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
        const payload = {
            roomNumber,
            floor,
            roomTypeId,
            status: "bos",
            description,
            imageUrl: imageUrls.join("|||")
        };

        await apiRequest("/rooms", {
            method: "POST",
            body: JSON.stringify(payload)
        });

        e.target.reset();
        pendingNewRoomFiles = [];
        mainPhotoIndex = 0;
        renderNewRoomPreviewStrip();
        recordClientLog("Oda", "INSERT", `Yeni oda eklendi: Oda ${roomNumber} (${imageUrls.length} fotoğraf)`);
        showToast(`Oda ${roomNumber} kaydedildi`, "success");
        await loadAllAdminData();
    } catch (err) {
        console.error(err);
        showToast(`Oda eklenemedi: ${err.message}`, "error");
    }
}

async function changeRoomStatus(roomId, status) {
    try {
        await apiRequest(`/rooms/${roomId}/status?status=${status}`, { method: "PATCH" });
        const room = adminRooms.find(r => r.id === roomId);
        recordClientLog("Oda", "UPDATE", `Oda ${room ? room.roomNumber : roomId} durumu '${formatStatus(status)}' yapıldı`);
        showToast("Oda durumu güncellendi", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

function shiftCalendarDays(days) {
    calendarPageOffset += days;
    renderRoomCalendar();
}

function goToCalendarPage(pageIndex) {
    calendarPageOffset = pageIndex * CALENDAR_PAGE_SIZE;
    renderRoomCalendar();
}

function resetCalendarToday() {
    calendarPageOffset = 0;
    renderRoomCalendar();
}

function renderRoomCalendar() {
    const container = document.getElementById("room-calendar-container");
    if (!container) return;

    const baseToday = new Date();
    baseToday.setHours(0, 0, 0, 0);
    const startDate = new Date(baseToday);
    startDate.setDate(baseToday.getDate() + calendarPageOffset);

    const todayKey = formatDateKey(baseToday);
    const dayNames = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
    const monthShort = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

    const dates = Array.from({ length: CALENDAR_PAGE_SIZE }, (_, i) => {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const key = formatDateKey(d);
        return { key, dayNum: d.getDate(), monthName: monthShort[d.getMonth()], dayName: dayNames[d.getDay()], isToday: key === todayKey };
    });

    const rangeLabel = document.getElementById("calendar-range-label");
    if (rangeLabel) {
        rangeLabel.textContent = `${dates[0].dayNum} ${dates[0].monthName} - ${dates[dates.length - 1].dayNum} ${dates[dates.length - 1].monthName} (${CALENDAR_PAGE_SIZE} Günlük Pencere)`;
    }

    const paginationBar = document.getElementById("calendar-pagination-bar");
    if (paginationBar) {
        paginationBar.innerHTML = [0, 1, 2, 3].map(p => {
            const isCurrent = calendarPageOffset >= p * CALENDAR_PAGE_SIZE && calendarPageOffset < (p + 1) * CALENDAR_PAGE_SIZE;
            return `<button type="button" class="btn ${isCurrent ? "primary" : "outline-dark"} sm" onclick="goToCalendarPage(${p})">Sayfa ${p + 1}</button>`;
        }).join("");
    }

    const totalRoomCount = adminRooms.length || 1;
    const headerCells = dates.map(dt => {
        const occupiedRoomsForDay = new Set(
            adminReservations
                .filter(r => r.status !== "iptal" && r.checkInDate <= dt.key && r.checkOutDate > dt.key)
                .map(r => String(r.roomId || r.roomNumber))
        ).size;
        const pct = Math.round((occupiedRoomsForDay / totalRoomCount) * 100);
        const pctColor = pct >= 80 ? "#dc2626" : (pct >= 40 ? "#d97706" : "#64748b");

        return `
            <th class="${dt.isToday ? "today-col" : ""}">
                <div style="font-size:0.72rem; opacity:0.8;">${dt.dayName}</div>
                <div>${dt.dayNum} ${dt.monthName}</div>
                <div style="font-size:0.68rem; font-weight:700; color:${pctColor}; margin-top:2px;">%${pct} dolu</div>
            </th>
        `;
    }).join("");

    const windowStartKey = dates[0].key;
    const windowEndKey = dates[dates.length - 1].key;
    const visibleReservations = adminReservations.filter(r =>
        r.status !== "iptal" && r.checkInDate <= windowEndKey && r.checkOutDate > windowStartKey
    );

    const rowsHtml = adminRooms.map(room => {
        let cellsHtml = "";
        let i = 0;

        while (i < dates.length) {
            const dt = dates[i];
            const matchedRes = visibleReservations.find(r =>
                (r.roomId === room.id || String(r.roomNumber) === String(room.roomNumber)) &&
                r.checkInDate <= dt.key && r.checkOutDate > dt.key
            );

            if (matchedRes) {
                let span = 1;
                while (
                    i + span < dates.length &&
                    matchedRes.checkInDate <= dates[i + span].key &&
                    matchedRes.checkOutDate > dates[i + span].key
                ) {
                    span++;
                }

                const stayObj = adminStays.find(s => Number(s.reservationId) === Number(matchedRes.id));
                let barColor = "#ea580c";
                let statusLabel = "Rezervasyon";

                if (stayObj && (stayObj.actualCheckOut || stayObj.status === "cikis_yapildi")) {
                    barColor = "#dc2626";
                    statusLabel = "Çıkış Yapıldı";
                } else if (stayObj && !stayObj.actualCheckOut) {
                    barColor = "#16a34a";
                    statusLabel = "Giriş Yapıldı";
                }

                const guestName = matchedRes.guestFullName || `Rez #${matchedRes.id}`;
                cellsHtml += `
                    <td colspan="${span}" style="padding:0; border:none;">
                        <div style="width:100%; height:100%; min-height:38px; display:flex; align-items:center; justify-content:center; background:${barColor}; color:#fff; font-weight:600; font-size:0.82rem; padding:0 8px; border-radius:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${guestName} • ${statusLabel} (${matchedRes.checkInDate} → ${matchedRes.checkOutDate})">
                            ${guestName}
                        </div>
                    </td>
                `;
                i += span;
            } else {
                cellsHtml += `<td class="tape-cell-free" title="Oda ${room.roomNumber} - ${dt.key} için rezervasyon seç" onclick="selectFromCalendar(${room.id}, '${dt.key}')"></td>`;
                i++;
            }
        }

        return `
            <tr>
                <td class="room-col">
                    <strong>Oda ${room.roomNumber}</strong><br>
                    <span class="muted-text" style="font-size:0.74rem;">${room.roomTypeName}</span>
                </td>
                ${cellsHtml}
            </tr>
        `;
    }).join("");

    container.innerHTML = `
        <table class="tape-chart-table" style="border-collapse:collapse;">
            <thead>
                <tr>
                    <th class="room-col">Odalar / Tarihler</th>
                    ${headerCells}
                </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
        </table>
    `;
}

function selectFromCalendar(roomId, checkInKey) {
    document.getElementById("res-room-select").value = String(roomId);
    document.getElementById("res-checkin").value = checkInKey;
    const nextDay = new Date(checkInKey);
    nextDay.setDate(nextDay.getDate() + 1);
    document.getElementById("res-checkout").value = formatDateKey(nextDay);
    const card = document.getElementById("quick-res-card");
    if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
    showToast(`Oda ve ${checkInKey} giriş tarihi forma aktarıldı`, "success");
}

async function loadAdminGuests() {
    adminGuests = await apiRequest("/guests");
    document.getElementById("res-guest-select").innerHTML = `<option value="">Misafir Seçin</option>` +
        adminGuests.map(g => `<option value="${g.id}">${g.firstName} ${g.lastName} (${g.identityNumber})</option>`).join("");
}

function validateTurkishIdentity(tc) {
    if (!/^[1-9][0-9]{10}$/.test(tc)) return false;
    const digits = tc.split("").map(Number);
    const oddSum = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
    const evenSum = digits[1] + digits[3] + digits[5] + digits[7];
    const tenthDigit = ((oddSum * 7) - evenSum) % 10;
    const eleventhDigit = digits.slice(0, 10).reduce((a, b) => a + b, 0) % 10;
    return digits[9] === (tenthDigit < 0 ? tenthDigit + 10 : tenthDigit) && digits[10] === eleventhDigit;
}

async function handleCreateGuest(e) {
    e.preventDefault();
    const firstName = document.getElementById("g-firstname").value.trim();
    const lastName = document.getElementById("g-lastname").value.trim();
    const tc = document.getElementById("g-tc").value.trim();
    const phone = document.getElementById("g-phone").value.trim();
    const email = document.getElementById("g-email").value.trim();

    if (!/^[a-zA-ZçğıöşüÇĞİÖŞÜ\s]{2,}$/.test(firstName) || !/^[a-zA-ZçğıöşüÇĞİÖŞÜ\s]{2,}$/.test(lastName)) {
        return showToast("Ad ve soyad en az 2 harf olmalı ve rakam içermemelidir.", "error");
    }
    if (!/^[0-9]{11}$/.test(tc) || tc.startsWith("0") || !validateTurkishIdentity(tc)) {
        return showToast("Geçersiz TC Kimlik Numarası girdiniz.", "error");
    }
    if (!/^[0-9+]{10,13}$/.test(phone.replace(/\s+/g, ""))) {
        return showToast("Telefon numarası en az 10 rakamdan oluşmalıdır.", "error");
    }

    try {
        await apiRequest("/guests", {
            method: "POST",
            body: JSON.stringify({ firstName, lastName, identityNumber: tc, phone, email })
        });
        e.target.reset();
        recordClientLog("Misafir", "INSERT", `Yeni misafir kaydedildi: ${firstName} ${lastName} (TC: ${tc})`);
        showToast("Misafir doğrulandı ve kaydedildi", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

function renderGuestsSection() {
    const activeStays = adminStays.filter(s => !s.actualCheckOut && s.status !== "cikis_yapildi");
    const activeGuestIds = new Set();

    const inhouseRows = activeStays.map(s => {
        const res = adminReservations.find(r => r.id === s.reservationId);
        const guest = res ? adminGuests.find(g => g.id === res.guestId) : null;
        if (guest) activeGuestIds.add(guest.id);
        return `
            <tr>
                <td><strong>${guest ? `${guest.firstName} ${guest.lastName}` : (res ? res.guestFullName : `Konaklama #${s.id}`)}</strong></td>
                <td>${guest ? guest.identityNumber : "-"}</td>
                <td>Oda ${res ? (res.roomNumber || res.roomId) : "-"}</td>
                <td>${res ? `${res.checkInDate} → ${res.checkOutDate}` : "-"}</td>
            </tr>
        `;
    });

    document.getElementById("inhouse-guests-tbody").innerHTML = inhouseRows.length
        ? inhouseRows.join("")
        : `<tr><td colspan="4" class="muted-text">Şu an otelde aktif konaklayan misafir bulunmuyor.</td></tr>`;

    const query = document.getElementById("guest-search-input").value.trim().toLowerCase();
    const filteredGuests = adminGuests.filter(g =>
        `${g.firstName} ${g.lastName} ${g.identityNumber} ${g.phone || ""} ${g.email || ""}`.toLowerCase().includes(query)
    );

    document.getElementById("admin-guests-tbody").innerHTML = filteredGuests.length
        ? filteredGuests.map(g => {
            const isInHouse = activeGuestIds.has(g.id);
            const hasPastRes = adminReservations.some(r => r.guestId === g.id);
            const statusBadge = isInHouse
                ? `<span class="badge aktif">Şu An Otelde</span>`
                : (hasPastRes ? `<span class="badge tamamlandi">Önceki Misafir</span>` : `<span class="badge beklemede">Kayıtlı</span>`);
            return `
                <tr>
                    <td>#${g.id}</td>
                    <td><strong>${g.firstName} ${g.lastName}</strong></td>
                    <td>${g.identityNumber}</td>
                    <td>${g.phone || "-"}</td>
                    <td>${g.email || "-"}</td>
                    <td>${statusBadge}</td>
                </tr>
            `;
        }).join("")
        : `<tr><td colspan="6" class="muted-text">Aramanıza uygun misafir bulunamadı.</td></tr>`;
}

function calculateReservationAmount(r) {
    const explicit = r.totalAmount ?? r.totalPrice ?? r.amount ?? r.price;
    if (explicit != null && Number(explicit) > 0) return Number(explicit);
    const room = adminRooms.find(rm => rm.id === r.roomId || rm.roomNumber === r.roomNumber);
    if (!room || !r.checkInDate || !r.checkOutDate) return 0;
    const nights = Math.max(1, Math.round((new Date(r.checkOutDate) - new Date(r.checkInDate)) / (1000 * 60 * 60 * 24)));
    return nights * Number(room.basePrice || 0);
}

async function loadAdminReservations() {
    adminReservations = await apiRequest("/reservations");
}

function renderReservationsSection() {
    const todayStr = formatDateKey(new Date());

    const todayCheckIns = adminReservations.filter(r => r.checkInDate === todayStr && r.status !== "iptal");
    document.getElementById("today-checkin-tbody").innerHTML = todayCheckIns.length
        ? todayCheckIns.map(r => `
            <tr>
                <td>#${r.id}</td>
                <td><strong>${r.guestFullName || `Misafir #${r.guestId}`}</strong></td>
                <td>Oda ${r.roomNumber || r.roomId}</td>
                <td><span class="badge ${r.status}">${formatStatus(r.status)}</span></td>
                <td>${r.status === "onayli" ? `<button class="btn success sm" onclick="quickCheckIn(${r.id})">Check-In Yap</button>` : (r.status === "beklemede" ? `<button class="btn primary sm" onclick="updateReservation(${r.id}, 'confirm')">Onayla</button>` : "-")}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="5" class="muted-text">Bugün giriş yapacak rezervasyon bulunmuyor.</td></tr>`;

    const todayCheckOuts = adminReservations.filter(r => r.checkOutDate === todayStr && r.status !== "iptal");
    document.getElementById("today-checkout-tbody").innerHTML = todayCheckOuts.length
        ? todayCheckOuts.map(r => {
            const activeStay = adminStays.find(s => s.reservationId === r.id && !s.actualCheckOut);
            return `
                <tr>
                    <td>#${r.id}</td>
                    <td><strong>${r.guestFullName || `Misafir #${r.guestId}`}</strong></td>
                    <td>Oda ${r.roomNumber || r.roomId}</td>
                    <td><span class="badge ${r.status}">${formatStatus(r.status)}</span></td>
                    <td>${activeStay ? `<button class="btn primary sm" onclick="handleCheckOut(${activeStay.id})">Check-Out Yap</button>` : "Tamamlandı"}</td>
                </tr>
            `;
        }).join("")
        : `<tr><td colspan="5" class="muted-text">Bugün çıkış yapacak misafir bulunmuyor.</td></tr>`;

    document.getElementById("res-room-select").innerHTML = `<option value="">Oda Seçin</option>` +
        adminRooms.map(r => `<option value="${r.id}">Oda ${r.roomNumber} (${r.roomTypeName} - ${r.basePrice} TL)</option>`).join("");

    document.getElementById("admin-res-tbody").innerHTML = adminReservations.map(r => {
        const amount = calculateReservationAmount(r);
        const activeStay = adminStays.find(s => Number(s.reservationId) === Number(r.id) && !s.actualCheckOut);
        return `
            <tr>
                <td>#${r.id}</td>
                <td>${r.guestFullName || `Misafir #${r.guestId}`}</td>
                <td>Oda ${r.roomNumber || r.roomId}</td>
                <td>${r.checkInDate} → ${r.checkOutDate}</td>
                <td><strong>${amount > 0 ? `${amount.toFixed(2)} TL` : "-"}</strong></td>
                <td><span class="badge ${r.status}">${formatStatus(r.status)}</span></td>
                <td class="actions-cell" style="vertical-align: middle; white-space: nowrap;">
                    ${r.status === "beklemede" ? `<button class="btn success sm" onclick="updateReservation(${r.id}, 'confirm')">Onayla</button>` : ""}
                    ${r.status === "onayli" && !activeStay ? `<button class="btn primary sm" onclick="quickCheckIn(${r.id})">Check-In</button>` : ""}
                    ${activeStay ? `<button class="btn danger sm" onclick="handleCheckOut(${activeStay.id})">Check-Out</button>` : ""}
                    ${(r.status === "beklemede" || r.status === "onayli") ? `<button class="btn outline-dark sm" onclick="updateReservation(${r.id}, 'cancel')">İptal</button>` : ""}
                </td>
            </tr>
        `;
    }).join("");
}

async function handleCreateReservation(e) {
    e.preventDefault();
    const guestId = parseInt(document.getElementById("res-guest-select").value, 10);
    const roomId = parseInt(document.getElementById("res-room-select").value, 10);
    const checkInDate = document.getElementById("res-checkin").value;
    const checkOutDate = document.getElementById("res-checkout").value;

    try {
        await apiRequest("/reservations", {
            method: "POST",
            body: JSON.stringify({ guestId, roomId, checkInDate, checkOutDate, guestCount: parseInt(document.getElementById("res-count").value, 10) })
        });
        e.target.reset();
        recordClientLog("Rezervasyon", "INSERT", `Yeni rezervasyon oluşturuldu (Oda ID: ${roomId}, ${checkInDate} - ${checkOutDate})`);
        showToast("Rezervasyon oluşturuldu", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function updateReservation(id, action) {
    try {
        await apiRequest(`/reservations/${id}/${action}`, { method: "PATCH" });
        recordClientLog("Rezervasyon", action === "cancel" ? "CANCEL" : "UPDATE", `Rezervasyon #${id} ${action === "cancel" ? "iptal edildi" : "onaylandı"}`);
        showToast("Rezervasyon güncellendi", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function quickCheckIn(reservationId) {
    try {
        await apiRequest("/stays/check-in", { method: "POST", body: JSON.stringify({ reservationId, staffId: 1 }) });
        recordClientLog("Konaklama", "CHECK_IN", `Rezervasyon #${reservationId} için giriş (Check-In) yapıldı`);
        showToast("Check-in tamamlandı", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function handleCheckOut(stayId) {
    try {
        await apiRequest(`/stays/${stayId}/check-out`, { method: "PATCH" });
        recordClientLog("Konaklama", "CHECK_OUT", `Konaklama #${stayId} için çıkış (Check-Out) yapıldı`);
        showToast("Check-out tamamlandı", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

function getStayExpectedAmount(stay) {
    if (stay.totalAmount != null && Number(stay.totalAmount) > 0) return Number(stay.totalAmount);
    const res = adminReservations.find(r => Number(r.id) === Number(stay.reservationId));
    return res ? calculateReservationAmount(res) : 0;
}

function normalizePayment(p) {
    return {
        id: p.id || p.odemeId,
        stayId: p.stayId || (p.stay && p.stay.id) || p.konaklamaId,
        amount: Number(p.amount ?? p.tutar ?? 0),
        paymentMethod: p.paymentMethod || p.odemeTuru || "-",
        paymentDate: p.paymentDate || p.tarih || ""
    };
}

function getStayPaidAmount(stayId) {
    return adminPayments
        .filter(p => Number(p.stayId) === Number(stayId))
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);
}

function openPaymentDetailModal(stayId) {
    const stay = adminStays.find(s => Number(s.id) === Number(stayId));
    if (!stay) return;

    const res = adminReservations.find(r => Number(r.id) === Number(stay.reservationId));
    const expected = getStayExpectedAmount(stay);
    const paid = getStayPaidAmount(stay.id);
    const remaining = Math.max(0, expected - paid);
    const stayPayments = adminPayments.filter(p => Number(p.stayId) === Number(stay.id));
    const methodLabels = { nakit: "Nakit", kart: "Kredi Kartı", kredi_karti: "Kredi Kartı", havale: "Havale / EFT" };

    document.getElementById("payment-detail-body").innerHTML = `
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px; margin-bottom:14px; font-size:0.88rem; line-height:1.6;">
            <div><strong>Konaklama #:</strong> ${stay.id} | <strong>Rezervasyon #:</strong> ${stay.reservationId}</div>
            <div><strong>Misafir:</strong> ${res ? (res.guestFullName || `Misafir #${res.guestId}`) : "-"}</div>
            <div><strong>Oda:</strong> ${res ? `Oda ${res.roomNumber || res.roomId}` : "-"}</div>
            <div><strong>Giriş - Çıkış:</strong> ${res ? `${res.checkInDate} → ${res.checkOutDate}` : "-"}</div>
            <div style="margin-top:6px;">
                <strong>Toplam Tutar:</strong> ${expected.toFixed(2)} TL |
                <strong style="color:#16a34a;">Ödenen:</strong> ${paid.toFixed(2)} TL |
                <strong style="color:#dc2626;">Kalan:</strong> ${remaining.toFixed(2)} TL
            </div>
        </div>
        <h4 style="margin:0 0 8px 0;">Yapılan Ödemeler</h4>
        <table style="width:100%; font-size:0.84rem;">
            <thead><tr><th>Ödeme #</th><th>Yöntem</th><th>Tutar</th><th>Tarih & Saat</th></tr></thead>
            <tbody>${stayPayments.length ? stayPayments.map(p => `
                <tr>
                    <td>#${p.id}</td>
                    <td>${methodLabels[p.paymentMethod] || p.paymentMethod}</td>
                    <td><strong>${p.amount.toFixed(2)} TL</strong></td>
                    <td>${p.paymentDate ? formatTurkeyTime(p.paymentDate) : "-"}</td>
                </tr>`).join("") : `<tr><td colspan="4" class="muted-text">Bu konaklamaya ait henüz ödeme kaydı yok.</td></tr>`}
            </tbody>
        </table>
    `;
    document.getElementById("payment-detail-modal").classList.remove("hidden");
}

function closePaymentDetailModal() {
    document.getElementById("payment-detail-modal").classList.add("hidden");
}

async function loadPaymentsAndStays() {
    adminStays = await apiRequest("/stays");
    let backendPayments = [];
    try {
        const rawPayments = await apiRequest("/payments");
        backendPayments = Array.isArray(rawPayments) ? rawPayments.map(normalizePayment) : [];
    } catch {
        backendPayments = [];
    }

    const localPayments = getLocalPayments().map(normalizePayment);
    adminPayments = backendPayments.length ? backendPayments : localPayments;

    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthNames = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    document.getElementById("monthly-revenue-label").textContent = `Aylık Ciro (${monthNames[now.getMonth()]} ${now.getFullYear()})`;

    const monthlyTotal = adminPayments
        .filter(p => !p.paymentDate || String(p.paymentDate).startsWith(currentMonthPrefix))
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    document.getElementById("stat-monthly-revenue").textContent = `${monthlyTotal.toFixed(2)} TL`;

    const enrichedStays = adminStays.map(s => {
        const res = adminReservations.find(r => Number(r.id) === Number(s.reservationId));
        const expected = getStayExpectedAmount(s);
        const paid = getStayPaidAmount(s.id);
        const remaining = expected > 0 ? Math.max(0, expected - paid) : 0;
        const isFullyPaid = expected > 0 ? paid >= expected : paid > 0;
        const isInHouse = !s.actualCheckOut && s.status !== "cikis_yapildi";
        const checkOutDateStr = res ? res.checkOutDate : "9999-12-31";
        return { stay: s, res, expected, paid, remaining, isFullyPaid, isInHouse, checkOutDateStr, checkOutTime: new Date(checkOutDateStr).getTime() };
    });

    const unpaidList = enrichedStays
        .filter(item => !item.isFullyPaid && (item.remaining > 0 || item.expected === 0))
        .sort((a, b) => (a.isInHouse !== b.isInHouse ? (a.isInHouse ? -1 : 1) : a.checkOutTime - b.checkOutTime));

    document.getElementById("stat-pending-revenue").textContent = `${unpaidList.reduce((s, i) => s + i.remaining, 0).toFixed(2)} TL`;

    document.getElementById("remaining-payments-tbody").innerHTML = unpaidList.length
        ? unpaidList.map(item => `
            <tr onclick="openPaymentDetailModal(${item.stay.id})" style="cursor:pointer;" title="Rezervasyon ve ödeme detaylarını gör">
                <td><strong>#${item.stay.id}</strong> (Rez #${item.stay.reservationId})</td>
                <td>${item.res ? (item.res.guestFullName || `Misafir #${item.res.guestId}`) : "-"} <span class="muted-text">${item.res ? `Oda ${item.res.roomNumber || item.res.roomId}` : ""}</span></td>
                <td><strong>${item.checkOutDateStr !== "9999-12-31" ? item.checkOutDateStr : "-"}</strong></td>
                <td><strong style="color: var(--danger);">${item.remaining > 0 ? `${item.remaining.toFixed(2)} TL` : "Tutar Giriniz"}</strong></td>
            </tr>
        `).join("")
        : `<tr><td colspan="4" class="muted-text">Ödemesi kalan konaklama bulunmuyor.</td></tr>`;

    const methodLabels = { nakit: "Nakit", kart: "Kredi Kartı", kredi_karti: "Kredi Kartı", havale: "Havale / EFT" };
    document.getElementById("completed-payments-tbody").innerHTML = adminPayments.length
        ? adminPayments.slice().reverse().map(p => {
            const stayObj = adminStays.find(s => Number(s.id) === Number(p.stayId));
            const resObj = stayObj ? adminReservations.find(r => Number(r.id) === Number(stayObj.reservationId)) : null;
            return `
                <tr onclick="openPaymentDetailModal(${p.stayId})" style="cursor:pointer;">
                    <td>#${p.id}</td>
                    <td>Konaklama #${p.stayId}${resObj ? ` • ${resObj.guestFullName || ""}` : ""}<br><span class="muted-text" style="font-size:0.74rem;">${p.paymentDate ? formatTurkeyTime(p.paymentDate) : "-"}</span></td>
                    <td>${methodLabels[p.paymentMethod] || p.paymentMethod || "-"}</td>
                    <td><strong>${Number(p.amount).toFixed(2)} TL</strong></td>
                    <td><span class="badge onayli">Ödendi</span></td>
                </tr>
            `;
        }).join("")
        : `<tr><td colspan="5" class="muted-text">Henüz tahsil edilmiş ödeme kaydı yok.</td></tr>`;

    const paySelect = document.getElementById("pay-stay-select");
    paySelect.innerHTML = !unpaidList.length
        ? `<option value="">Ödeme bekleyen konaklama yok</option>`
        : `<option value="">Ödeme Bekleyen Konaklama Seçin</option>` + unpaidList.map(item =>
            `<option value="${item.stay.id}" data-remaining="${item.remaining.toFixed(2)}">Konaklama #${item.stay.id} (Rez #${item.stay.reservationId}${item.res && item.res.guestFullName ? ` - ${item.res.guestFullName}` : ""})${item.remaining > 0 ? ` (${item.remaining.toFixed(2)} TL)` : ""}</option>`
        ).join("");
    document.getElementById("pay-amount").value = "";
}

function handlePayStayChange(e) {
    const remaining = e.target.options[e.target.selectedIndex]?.dataset?.remaining || "";
    document.getElementById("pay-amount").value = (remaining && parseFloat(remaining) > 0) ? remaining : "";
}

async function handlePayment(e) {
    e.preventDefault();
    const stayId = parseInt(document.getElementById("pay-stay-select").value, 10);
    const amount = parseFloat(document.getElementById("pay-amount").value);
    const paymentMethod = document.getElementById("pay-method").value;
    const methodLabel = paymentMethod === "kart" ? "Kredi Kartı" : "Nakit";

    if (!stayId) return showToast("Lütfen ödeme bekleyen bir konaklama seçin", "error");

    try {
        const saved = await apiRequest("/payments", {
            method: "POST",
            body: JSON.stringify({ stayId, amount, paymentMethod })
        });
        saveLocalPayment({
            id: (saved && (saved.id || saved.odemeId)) || Date.now(),
            stayId,
            amount,
            paymentMethod,
            paymentDate: formatTurkeyTime(new Date())
        });
        e.target.reset();
        recordClientLog("Odeme", "INSERT", `Konaklama #${stayId} için ${amount.toFixed(2)} TL ödeme alındı (${methodLabel})`);
        showToast(`${amount.toFixed(2)} TL ödeme (${methodLabel}) kaydedildi`, "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

function formatLogDetailAndDate(rawLog) {
    const table = rawLog.tableName || rawLog.tabloAdi || rawLog.tablo_adi || "-";
    const action = String(rawLog.actionType || rawLog.islemTuru || rawLog.islem_turu || "-").toUpperCase();
    const rawDetail = rawLog.detail || rawLog.detay || "";
    const rawDate = rawLog.createdAt || rawLog.islemTarihi || rawLog.islem_tarihi || rawLog.olusturmaTarihi || "";

    let displayDetail = rawDetail;
    let badgeText = action;
    let typeBadge = "temizlikte";

    if (table === "Rezervasyon") {
        if (action === "INSERT") { badgeText = "Rezervasyon Yapıldı"; typeBadge = "onayli"; if (!displayDetail) displayDetail = "Yeni rezervasyon kaydı oluşturuldu."; }
        else if (action === "CANCEL" || rawDetail.toLowerCase().includes("iptal")) { badgeText = "İptal Edildi"; typeBadge = "iptal"; if (!displayDetail) displayDetail = "Rezervasyon iptal edildi."; }
        else { badgeText = "Güncellendi"; }
    } else if (table === "Konaklama") {
        if (action === "INSERT" || action === "CHECK_IN") { badgeText = "Giriş Yapıldı"; typeBadge = "onayli"; if (!displayDetail) displayDetail = "Misafir otele giriş (Check-In) yaptı."; }
        else if (action === "CHECK_OUT") { badgeText = "Çıkış Yapıldı"; typeBadge = "beklemede"; if (!displayDetail) displayDetail = "Misafir otelden çıkış (Check-Out) yaptı."; }
    } else if (table === "Odeme") {
        badgeText = "Ödeme Alındı"; typeBadge = "onayli"; if (!displayDetail) displayDetail = "Ödeme tahsilatı gerçekleştirildi.";
    } else if (action === "DELETE") {
        badgeText = "Silindi"; typeBadge = "iptal";
    }

    return { table, badgeText, typeBadge, displayDetail, displayDate: rawDate ? formatTurkeyTime(rawDate) : formatTurkeyTime(new Date()) };
}

async function loadActionLogs() {
    let backendLogs = [];
    try { backendLogs = await apiRequest("/action-logs"); } catch {}

    const combined = [
        ...localSessionLogs.map(l => ({ id: l.id, ...formatLogDetailAndDate(l) })),
        ...backendLogs.map(l => ({ id: l.id || l.logId || "-", ...formatLogDetailAndDate(l) }))
    ];

    document.getElementById("admin-logs-tbody").innerHTML = combined.length
        ? combined.map(log => `
            <tr>
                <td>#${log.id}</td>
                <td><strong>${log.table}</strong></td>
                <td><span class="badge ${log.typeBadge}">${log.badgeText}</span></td>
                <td>${log.displayDetail}</td>
                <td>${log.displayDate}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="5" class="muted-text">Henüz kayıtlı işlem logu bulunmuyor.</td></tr>`;
}