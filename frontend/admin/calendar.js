let resizingRes = null;
let dragSelectState = null;

function updateDragSelectionUI() {
    document.querySelectorAll(".tape-cell-free.drag-selecting").forEach(el => {
        el.classList.remove("drag-selecting");
        el.style.background = "";
    });
    if (!dragSelectState) return;
    const start = dragSelectState.startDate <= dragSelectState.currentDate ? dragSelectState.startDate : dragSelectState.currentDate;
    const end = dragSelectState.startDate <= dragSelectState.currentDate ? dragSelectState.currentDate : dragSelectState.startDate;
    document.querySelectorAll(`.tape-cell-free[data-room-id="${dragSelectState.roomId}"]`).forEach(el => {
        const dk = el.getAttribute("data-date");
        if (dk >= start && dk <= end) {
            el.classList.add("drag-selecting");
            el.style.background = "#fed7aa";
        }
    });
}

document.addEventListener("mousemove", e => {
    if (resizingRes) {
        const dx = e.clientX - resizingRes.startX;
        const cellW = resizingRes.cellWidth || 90;
        const deltaDays = Math.round(dx / cellW);
        resizingRes.currentDelta = deltaDays;

        const previewEl = document.getElementById("resize-live-badge");
        if (previewEl) {
            const label = deltaDays === 0 ? "0 gün" : (deltaDays > 0 ? `+${deltaDays} gün` : `${deltaDays} gün`);
            previewEl.textContent = `${resizingRes.edge === "left" ? "Giriş" : "Çıkış"}: ${label}`;
            previewEl.style.left = `${e.clientX + 12}px`;
            previewEl.style.top = `${e.clientY + 12}px`;
            previewEl.classList.remove("hidden");
        }
        return;
    }

    if (dragSelectState) {
        const target = e.target.closest(".tape-cell-free");
        if (target && Number(target.getAttribute("data-room-id")) === Number(dragSelectState.roomId)) {
            dragSelectState.currentDate = target.getAttribute("data-date");
            updateDragSelectionUI();
        }
        const start = dragSelectState.startDate <= dragSelectState.currentDate ? dragSelectState.startDate : dragSelectState.currentDate;
        const end = dragSelectState.startDate <= dragSelectState.currentDate ? dragSelectState.currentDate : dragSelectState.startDate;
        const checkOut = addDaysToDateKey(end, 1);

        let badge = document.getElementById("resize-live-badge");
        if (!badge) {
            badge = document.createElement("div");
            badge.id = "resize-live-badge";
            badge.style.cssText = "position:fixed; background:#0f172a; color:#fff; padding:4px 10px; border-radius:6px; font-size:0.78rem; font-weight:600; z-index:9999; pointer-events:none; box-shadow:0 4px 12px rgba(0,0,0,0.25);";
            document.body.appendChild(badge);
        }
        badge.textContent = `Yeni Rez: ${start} → ${checkOut}`;
        badge.style.left = `${e.clientX + 12}px`;
        badge.style.top = `${e.clientY + 12}px`;
        badge.classList.remove("hidden");
    }
});

document.addEventListener("mouseup", async () => {
    if (resizingRes) {
        const state = resizingRes;
        resizingRes = null;

        const previewEl = document.getElementById("resize-live-badge");
        if (previewEl) previewEl.classList.add("hidden");

        const delta = state.currentDelta || 0;
        if (delta === 0) return;

        const r = adminReservations.find(x => Number(x.id) === Number(state.resId));
        if (!r) return;

        const newIn = state.edge === "left" ? addDaysToDateKey(r.checkInDate, delta) : r.checkInDate;
        const newOut = state.edge === "right" ? addDaysToDateKey(r.checkOutDate, delta) : r.checkOutDate;

        if (newOut <= newIn) {
            showToast("Çıkış tarihi giriş tarihinden sonra olmalıdır.", "error");
            return;
        }

        try {
            await apiRequest(`/reservations/${r.id}/dates`, {
                method: "PATCH",
                body: JSON.stringify({ checkInDate: newIn, checkOutDate: newOut })
            });
            recordClientLog("Rezervasyon", "UPDATE", `R${r.id} tarihleri güncellendi (${newIn} → ${newOut})`);
            showToast(`R${r.id} güncellendi: ${newIn} → ${newOut}`, "success");
            await loadAllAdminData();
        } catch (err) {
            showToast(err.message, "error");
        }
        return;
    }

    if (dragSelectState) {
        const state = dragSelectState;
        dragSelectState = null;

        const previewEl = document.getElementById("resize-live-badge");
        if (previewEl) previewEl.classList.add("hidden");
        updateDragSelectionUI();

        const start = state.startDate <= state.currentDate ? state.startDate : state.currentDate;
        const end = state.startDate <= state.currentDate ? state.currentDate : state.startDate;
        const checkOut = addDaysToDateKey(end, 1);

        selectFromCalendar(state.roomId, start, checkOut);
    }
});

function startDragNewReservation(event, roomId, dateKey) {
    if (event.button !== 0) return; // Sadece sol tık
    event.preventDefault();
    dragSelectState = {
        roomId,
        startDate: dateKey,
        currentDate: dateKey
    };
    updateDragSelectionUI();
}

function startResizeReservation(event, resId, edge) {
    event.preventDefault();
    event.stopPropagation();
    const barEl = event.target.closest("td");
    const table = event.target.closest("table");
    const ths = table ? table.querySelectorAll("thead th") : [];
    const cellWidth = ths.length > 1 ? ths[1].getBoundingClientRect().width : (barEl ? barEl.getBoundingClientRect().width : 90);

    resizingRes = {
        resId,
        edge,
        startX: event.clientX,
        cellWidth,
        currentDelta: 0
    };

    let badge = document.getElementById("resize-live-badge");
    if (!badge) {
        badge = document.createElement("div");
        badge.id = "resize-live-badge";
        badge.style.cssText = "position:fixed; background:#0f172a; color:#fff; padding:4px 10px; border-radius:6px; font-size:0.78rem; font-weight:600; z-index:9999; pointer-events:none; box-shadow:0 4px 12px rgba(0,0,0,0.25);";
        document.body.appendChild(badge);
    }
}

function loadMaintenanceBlocks() {
    try {
        const raw = localStorage.getItem("hillfort_maintenance_blocks");
        roomMaintenanceBlocks = raw ? JSON.parse(raw) : [];
    } catch {
        roomMaintenanceBlocks = [];
    }
}

function saveMaintenanceBlocks() {
    try {
        localStorage.setItem("hillfort_maintenance_blocks", JSON.stringify(roomMaintenanceBlocks));
    } catch {}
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
            <th class="${dt.isToday ? "today-col" : ""}" style="width:9%; overflow:hidden;">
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
            const matchedMaint = roomMaintenanceBlocks.find(m =>
                Number(m.roomId) === Number(room.id) && m.startDate <= dt.key && m.endDate > dt.key
            );
            const matchedRes = visibleReservations.find(r =>
                (r.roomId === room.id || String(r.roomNumber) === String(room.roomNumber)) &&
                r.checkInDate <= dt.key && r.checkOutDate > dt.key
            );

            if (matchedMaint) {
                let span = 1;
                while (i + span < dates.length && matchedMaint.startDate <= dates[i + span].key && matchedMaint.endDate > dates[i + span].key) span++;
                cellsHtml += `
                    <td colspan="${span}" style="padding:2px; border:none; background:#fff; overflow:hidden;" oncontextmenu="openMaintenanceContextMenu(event, '${matchedMaint.id}')">
                        <div style="width:100%; height:36px; display:flex; align-items:center; justify-content:center; background:#475569; color:#fff; font-weight:600; font-size:0.78rem; padding:0 6px; border-radius:6px; border:2px solid #ffffff; box-shadow:0 1px 3px rgba(0,0,0,0.12); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Bakımda (${matchedMaint.days} Gün)</div>
                    </td>
                `;
                i += span;
            } else if (matchedRes) {
                let span = 1;
                while (i + span < dates.length && matchedRes.checkInDate <= dates[i + span].key && matchedRes.checkOutDate > dates[i + span].key) span++;
                const stayObj = adminStays.find(s => Number(s.reservationId) === Number(matchedRes.id));
                let barColor = "#ea580c";
                if (stayObj && (stayObj.actualCheckOut || stayObj.status === "cikis_yapildi")) barColor = "#dc2626";
                else if (stayObj && !stayObj.actualCheckOut) barColor = "#16a34a";
                const guestName = matchedRes.guestFullName || `R${matchedRes.id}`;
                cellsHtml += `
                    <td colspan="${span}" style="padding:2px; border:none; background:#fff; overflow:hidden;">
                        <div oncontextmenu="openResContextMenu(event, ${matchedRes.id})"
                             onclick="openResDetailModal(${matchedRes.id})"
                             style="position:relative; width:100%; height:36px; line-height:32px; text-align:center; background:${barColor}; color:#fff; font-weight:600; font-size:0.8rem; padding:0 10px; border-radius:6px; border:2px solid #ffffff; box-shadow:0 1px 3px rgba(0,0,0,0.12); cursor:pointer; user-select:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; box-sizing:border-box;"
                             title="${guestName} (R${matchedRes.id}) • Kenarlardan çekerek büyüt/küçült • Sağ tık: Menü">
                            <span onmousedown="startResizeReservation(event, ${matchedRes.id}, 'left')"
                                  style="position:absolute; left:0; top:0; bottom:0; width:8px; cursor:ew-resize;"
                                  title="Giriş tarihini sürükleyerek değiştir"></span>
                            ${guestName}
                            <span onmousedown="startResizeReservation(event, ${matchedRes.id}, 'right')"
                                  style="position:absolute; right:0; top:0; bottom:0; width:8px; cursor:ew-resize;"
                                  title="Çıkış tarihini sürükleyerek değiştir"></span>
                        </div>
                    </td>
                `;
                i += span;
            } else {
                cellsHtml += `<td class="tape-cell-free" data-room-id="${room.id}" data-date="${dt.key}" style="height:40px; cursor:crosshair; user-select:none;" onmousedown="startDragNewReservation(event, ${room.id}, '${dt.key}')" oncontextmenu="openCalendarContextMenu(event, ${room.id}, '${dt.key}')"></td>`;
                i++;
            }
        }
        return `
            <tr>
                <td class="room-col" style="width:130px; overflow:hidden; white-space:nowrap; text-overflow:ellipsis;"><strong>Oda ${room.roomNumber}</strong><br><span class="muted-text" style="font-size:0.74rem;">${room.roomTypeName}</span></td>
                ${cellsHtml}
            </tr>
        `;
    }).join("");

    container.innerHTML = `<table class="tape-chart-table" style="border-collapse:collapse; table-layout:fixed; width:100%;"><thead><tr><th class="room-col" style="width:130px;">Odalar / Tarihler</th>${headerCells}</tr></thead><tbody>${rowsHtml}</tbody></table>`;
}

function openResContextMenu(event, resId) {
    event.preventDefault();
    event.stopPropagation();
    const r = adminReservations.find(x => Number(x.id) === Number(resId));
    const stay = adminStays.find(s => Number(s.reservationId) === Number(resId));
    const isOut = stay && (stay.actualCheckOut || stay.status === "cikis_yapildi");

    let menu = document.getElementById("calendar-context-menu");
    if (!menu) {
        menu = document.createElement("div");
        menu.id = "calendar-context-menu";
        menu.style.cssText = "position:fixed; background:#fff; border:1px solid #cbd5e1; border-radius:8px; box-shadow:0 10px 25px rgba(0,0,0,0.18); z-index:999; min-width:210px; padding:6px 0;";
        document.body.appendChild(menu);
    }
    menu.innerHTML = `
        <button type="button" onclick="openResDetailModal(${resId})" style="width:100%; text-align:left; background:none; border:none; padding:9px 14px; font-size:0.86rem; cursor:pointer;">📄 Rezervasyon Detayları</button>
        ${stay && !isOut ? `<button type="button" onclick="checkOutFromCalendar(${stay.id}, ${resId})" style="width:100%; text-align:left; background:none; border:none; padding:9px 14px; font-size:0.86rem; cursor:pointer; color:#d97706;">🚪 Misafir Çıkış Yaptı</button>` : ""}
        ${r && r.status !== "iptal" && !isOut ? `<button type="button" onclick="cancelResFromCalendar(${resId})" style="width:100%; text-align:left; background:none; border:none; padding:9px 14px; font-size:0.86rem; cursor:pointer; color:#dc2626;">✕ Rezervasyonu İptal Et</button>` : ""}
    `;
    menu.style.left = `${event.clientX}px`;
    menu.style.top = `${event.clientY}px`;
    menu.classList.remove("hidden");
}

function openResDetailModal(resId) {
    const menu = document.getElementById("calendar-context-menu");
    if (menu) menu.classList.add("hidden");
    const r = adminReservations.find(x => Number(x.id) === Number(resId));
    if (!r) return;

    const g = adminGuests.find(x => Number(x.id) === Number(r.guestId));
    const stay = adminStays.find(s => Number(s.reservationId) === Number(r.id));
    const isOut = stay && (stay.actualCheckOut || stay.status === "cikis_yapildi");
    const pays = stay ? getPaymentsForStay(stay.id) : [];
    const total = calcReservationTotal(r);
    const paid = pays.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const rem = Math.max(0, total - paid);

    let modal = document.getElementById("res-detail-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "res-detail-modal";
        modal.className = "modal";
        document.body.appendChild(modal);
    }
    modal.innerHTML = `
        <div class="modal-content" style="max-width:560px; max-height:90vh; overflow-y:auto;">
            <div class="modal-header">
                <h3>Rezervasyon R${r.id} - Detaylar</h3>
                <button type="button" class="close-btn" onclick="document.getElementById('res-detail-modal').classList.add('hidden')">&times;</button>
            </div>

            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 14px; font-size:0.9rem; line-height:1.7; margin-bottom:12px;">
                <div style="font-weight:700; color:#0f172a; margin-bottom:4px;">Rezervasyon Bilgileri</div>
                <div><strong>Oda:</strong> Oda ${r.roomNumber || r.roomId} ${r.roomTypeName ? `(${r.roomTypeName})` : ""}</div>
                <div><strong>Tarihler:</strong> ${r.checkInDate} → ${r.checkOutDate}</div>
                <div><strong>Kişi Sayısı:</strong> ${r.guestCount || "-"}</div>
                <div><strong>Durum:</strong> <span class="badge ${r.status}">${getReservationDisplayStatus(r)}</span></div>
            </div>

            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 14px; font-size:0.9rem; line-height:1.7; margin-bottom:12px;">
                <div style="font-weight:700; color:#0f172a; margin-bottom:4px;">Misafir Bilgileri</div>
                <div><strong>Ad Soyad:</strong> ${g ? `${g.firstName} ${g.lastName} (M${g.id})` : (r.guestFullName || `M${r.guestId}`)}</div>
                <div><strong>TC / Pasaport:</strong> ${g ? (g.identityNumber || "-") : "-"}</div>
                <div><strong>Telefon:</strong> ${g ? (g.phone || "-") : "-"}</div>
                <div><strong>E-posta:</strong> ${g ? (g.email || "-") : "-"}</div>
            </div>

            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 14px; font-size:0.9rem; line-height:1.7;">
                <div style="font-weight:700; color:#0f172a; margin-bottom:4px;">Ödeme Bilgileri</div>
                <div><strong>Toplam Tutar:</strong> ${total.toFixed(2)} TL</div>
                <div><strong>Ödenen:</strong> <span style="color:#16a34a; font-weight:600;">${paid.toFixed(2)} TL</span></div>
                <div><strong>Kalan Borç:</strong> <span style="color:#dc2626; font-weight:700;">${rem.toFixed(2)} TL</span></div>
                ${pays.length ? `
                    <table style="margin-top:8px;">
                        <thead><tr><th>ID</th><th>Yöntem</th><th>Tutar</th></tr></thead>
                        <tbody>
                            ${pays.map(p => `<tr><td><strong>P${p.id}</strong></td><td>${String(p.paymentMethod || p.method || "nakit").toUpperCase()}</td><td><strong>${Number(p.amount || 0).toFixed(2)} TL</strong></td></tr>`).join("")}
                        </tbody>
                    </table>
                ` : `<div class="muted-text" style="margin-top:4px; font-size:0.84rem;">Bu rezervasyon için henüz ödeme kaydı yok.</div>`}
            </div>

            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
                <button type="button" class="btn outline-dark sm" onclick="document.getElementById('res-detail-modal').classList.add('hidden')">Kapat</button>
                ${stay && !isOut ? `<button type="button" class="btn warning sm" onclick="checkOutFromCalendar(${stay.id}, ${r.id})">Misafir Çıkış Yaptı</button>` : ""}
                ${r.status !== "iptal" && !isOut ? `<button type="button" class="btn danger sm" onclick="cancelResFromCalendar(${r.id})">İptal Et</button>` : ""}
            </div>
        </div>
    `;
    modal.classList.remove("hidden");
}

async function checkOutFromCalendar(stayId, resId) {
    const menu = document.getElementById("calendar-context-menu");
    if (menu) menu.classList.add("hidden");
    const onay = confirm(`R${resId} için misafir çıkışını (Check-Out) onaylıyor musunuz?`);
    if (!onay) return;

    const modal = document.getElementById("res-detail-modal");
    if (modal) modal.classList.add("hidden");

    await checkOut(stayId);
}

async function cancelResFromCalendar(resId) {
    const menu = document.getElementById("calendar-context-menu");
    if (menu) menu.classList.add("hidden");
    const onay = confirm(`R${resId} numaralı rezervasyonu iptal etmek istediğinize emin misiniz?`);
    if (!onay) return;

    const modal = document.getElementById("res-detail-modal");
    if (modal) modal.classList.add("hidden");
    try {
        await apiRequest(`/reservations/${resId}/cancel`, { method: "PATCH" });
        recordClientLog("Rezervasyon", "CANCEL", `R${resId} iptal edildi`);
        showToast(`R${resId} iptal edildi`, "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

function openCalendarContextMenu(event, roomId, dateKey) {
    event.preventDefault();
    event.stopPropagation();
    ctxTargetRoomId = roomId;
    ctxTargetDate = dateKey;
    let menu = document.getElementById("calendar-context-menu");
    if (!menu) {
        menu = document.createElement("div");
        menu.id = "calendar-context-menu";
        menu.style.cssText = "position:fixed; background:#fff; border:1px solid #cbd5e1; border-radius:8px; box-shadow:0 10px 25px rgba(0,0,0,0.18); z-index:999; min-width:190px; padding:6px 0;";
        document.body.appendChild(menu);
    }
    menu.innerHTML = `
        <button type="button" onclick="ctxCreateReservation()" style="width:100%; text-align:left; background:none; border:none; padding:9px 14px; font-size:0.86rem; cursor:pointer;">+ Rezervasyon Oluştur</button>
        <button type="button" onclick="ctxSetMaintenance()" style="width:100%; text-align:left; background:none; border:none; padding:9px 14px; font-size:0.86rem; cursor:pointer; color:#b45309;">🛠 Bakıma Al (Gün Gir)</button>
    `;
    menu.style.left = `${event.clientX}px`;
    menu.style.top = `${event.clientY}px`;
    menu.classList.remove("hidden");
}

function openMaintenanceContextMenu(event, maintId) {
    event.preventDefault();
    event.stopPropagation();
    let menu = document.getElementById("calendar-context-menu");
    if (!menu) {
        menu = document.createElement("div");
        menu.id = "calendar-context-menu";
        menu.style.cssText = "position:fixed; background:#fff; border:1px solid #cbd5e1; border-radius:8px; box-shadow:0 10px 25px rgba(0,0,0,0.18); z-index:999; min-width:190px; padding:6px 0;";
        document.body.appendChild(menu);
    }
    menu.innerHTML = `<button type="button" onclick="removeMaintenanceBlock('${maintId}')" style="width:100%; text-align:left; background:none; border:none; padding:9px 14px; font-size:0.86rem; cursor:pointer; color:#dc2626;">✕ Bakımı Kaldır</button>`;
    menu.style.left = `${event.clientX}px`;
    menu.style.top = `${event.clientY}px`;
    menu.classList.remove("hidden");
}

function ctxCreateReservation() {
    const menu = document.getElementById("calendar-context-menu");
    if (menu) menu.classList.add("hidden");
    selectFromCalendar(ctxTargetRoomId, ctxTargetDate);
}

async function ctxSetMaintenance() {
    const menu = document.getElementById("calendar-context-menu");
    if (menu) menu.classList.add("hidden");
    const days = parseInt(prompt("Bu oda kaç gün bakımda kalacak?", "2"), 10);
    if (!days || days < 1) return;
    const startDate = ctxTargetDate;
    const endDate = addDaysToDateKey(startDate, days);
    const room = adminRooms.find(r => Number(r.id) === Number(ctxTargetRoomId));
    roomMaintenanceBlocks.push({ id: `m-${Date.now()}`, roomId: ctxTargetRoomId, roomNumber: room ? room.roomNumber : ctxTargetRoomId, startDate, endDate, days });
    saveMaintenanceBlocks();
    const todayStr = formatDateKey(new Date());
    if (startDate <= todayStr && endDate > todayStr) {
        try { await apiRequest(`/rooms/${ctxTargetRoomId}/status?status=bakimda`, { method: "PATCH" }); } catch {}
    }
    recordClientLog("Oda", "UPDATE", `Oda ${room ? room.roomNumber : ctxTargetRoomId} ${days} gün bakıma alındı`);
    showToast(`Oda ${days} günlüğüne bakıma alındı`, "success");
    await loadAllAdminData();
}

async function removeMaintenanceBlock(maintId) {
    const menu = document.getElementById("calendar-context-menu");
    if (menu) menu.classList.add("hidden");
    const block = roomMaintenanceBlocks.find(m => m.id === maintId);
    roomMaintenanceBlocks = roomMaintenanceBlocks.filter(m => m.id !== maintId);
    saveMaintenanceBlocks();
    if (block) {
        const todayStr = formatDateKey(new Date());
        if (block.startDate <= todayStr && block.endDate > todayStr) {
            try { await apiRequest(`/rooms/${block.roomId}/status?status=bos`, { method: "PATCH" }); } catch {}
        }
        recordClientLog("Oda", "UPDATE", `Oda ${block.roomNumber} bakımdan çıkarıldı`);
    }
    showToast("Bakım bloğu kaldırıldı", "success");
    await loadAllAdminData();
}

function selectFromCalendar(roomId, dateKey, customCheckOut) {
    const checkInEl = document.getElementById("res-checkin");
    const checkOutEl = document.getElementById("res-checkout");
    const roomEl = document.getElementById("res-room-select");
    if (!roomEl) return;
    roomEl.value = roomId;
    checkInEl.value = dateKey;
    if (customCheckOut) {
        checkOutEl.value = customCheckOut;
    } else {
        const nextDay = new Date(`${dateKey}T00:00:00`);
        nextDay.setDate(nextDay.getDate() + 1);
        checkOutEl.value = formatDateKey(nextDay);
    }
    document.getElementById("quick-res-card").scrollIntoView({ behavior: "smooth", block: "center" });
}