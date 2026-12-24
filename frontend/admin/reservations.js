function goResPage(p) { resPage = p; renderReservationsSection(); }

async function loadAdminReservations() {
    adminReservations = await apiRequest("/reservations");
}

function calcReservationTotal(res) {
    if (res.estimatedPrice != null) return Number(res.estimatedPrice);
    if (res.totalAmount != null) return Number(res.totalAmount);
    const room = adminRooms.find(r => r.id === res.roomId || r.roomNumber === res.roomNumber);
    if (!room || !res.checkInDate || !res.checkOutDate) return 0;
    const nights = Math.max(1, Math.round((new Date(res.checkOutDate) - new Date(res.checkInDate)) / (1000 * 60 * 60 * 24)));
    return nights * Number(room.basePrice || 0);
}

function renderReservationsSection() {
    const tbody = document.getElementById("admin-res-tbody");
    const todayInTbody = document.getElementById("today-checkin-tbody");
    const todayOutTbody = document.getElementById("today-checkout-tbody");
    if (!tbody || !todayInTbody || !todayOutTbody) return;

    const todayStr = formatDateKey(new Date());
    const todayCheckIns = adminReservations.filter(r => r.status !== "iptal" && r.checkInDate === todayStr);
    const todayCheckOuts = adminReservations.filter(r => r.status !== "iptal" && r.checkOutDate === todayStr);

    todayInTbody.innerHTML = todayCheckIns.length
        ? todayCheckIns.map(r => {
            const stay = adminStays.find(s => Number(s.reservationId) === Number(r.id));
            return `
                <tr>
                    <td><strong>R${r.id}</strong></td>
                    <td><strong>${r.guestFullName || "-"}</strong></td>
                    <td>Oda ${r.roomNumber || r.roomId}</td>
                    <td><span class="badge ${r.status}">${formatStatus(r.status)}</span></td>
                    <td>${!stay && r.status !== "iptal" ? `<button class="btn primary sm" onclick="checkIn(${r.id})">Check-In Yap</button>` : `<span class="muted-text">Giriş Yapıldı</span>`}</td>
                </tr>
            `;
        }).join("")
        : `<tr><td colspan="5" class="muted-text">Bugün planlanan giriş yok.</td></tr>`;

    todayOutTbody.innerHTML = todayCheckOuts.length
        ? todayCheckOuts.map(r => {
            const stay = adminStays.find(s => Number(s.reservationId) === Number(r.id));
            const isOut = stay && (stay.actualCheckOut || stay.status === "cikis_yapildi");
            return `
                <tr>
                    <td><strong>R${r.id}</strong></td>
                    <td><strong>${r.guestFullName || "-"}</strong></td>
                    <td>Oda ${r.roomNumber || r.roomId}</td>
                    <td><span class="badge ${r.status}">${formatStatus(r.status)}</span></td>
                    <td>${stay && !isOut ? `<button class="btn warning sm" onclick="checkOut(${stay.id})">Check-Out Yap</button>` : `<span class="muted-text">${isOut ? "Çıkış Yapıldı" : "Giriş Bekleniyor"}</span>`}</td>
                </tr>
            `;
        }).join("")
        : `<tr><td colspan="5" class="muted-text">Bugün planlanan çıkış yok.</td></tr>`;

    const sortedRes = adminReservations.slice().sort((a, b) => Number(b.id) - Number(a.id));
    const paged = paginateList(sortedRes, resPage);
    resPage = paged.page;

    tbody.innerHTML = paged.items.map(r => {
        const stay = adminStays.find(s => Number(s.reservationId) === Number(r.id));
        const isOut = stay && (stay.actualCheckOut || stay.status === "cikis_yapildi");
        const total = calcReservationTotal(r);
        return `
            <tr>
                <td><strong>R${r.id}</strong></td>
                <td>${r.guestFullName || `M${r.guestId}`}</td>
                <td>Oda ${r.roomNumber || r.roomId}</td>
                <td>${r.checkInDate} → ${r.checkOutDate}</td>
                <td><strong>${total.toFixed(2)} TL</strong></td>
                <td><span class="badge ${r.status}">${formatStatus(r.status)}</span></td>
                <td>
                    ${r.status === "beklemede" ? `<button class="btn success sm" onclick="updateResStatus(${r.id}, 'onaylandi')">Onayla</button>` : ""}
                    ${r.status === "onaylandi" && !stay ? `<button class="btn primary sm" onclick="checkIn(${r.id})">Check-In</button>` : ""}
                    ${stay && !isOut ? `<button class="btn warning sm" onclick="checkOut(${stay.id})">Check-Out</button>` : ""}
                    ${isOut ? `<span class="badge cikis_yapildi">Çıkış Yapıldı</span>` : ""}
                    ${r.status !== "iptal" && !stay ? `<button class="btn danger sm" onclick="cancelResFromCalendar(${r.id})">İptal</button>` : ""}
                </td>
            </tr>
        `;
    }).join("");

    renderPaginationControls(tbody, "res-pagination-bar", paged.page, paged.totalPages, "goResPage");
}

async function handleCreateReservation(e) {
    e.preventDefault();
    const payload = {
        guestId: parseInt(document.getElementById("res-guest-select").value, 10),
        roomId: parseInt(document.getElementById("res-room-select").value, 10),
        checkInDate: document.getElementById("res-checkin").value,
        checkOutDate: document.getElementById("res-checkout").value,
        guestCount: parseInt(document.getElementById("res-count").value, 10)
    };
    try {
        await apiRequest("/reservations", { method: "POST", body: JSON.stringify(payload) });
        e.target.reset();
        recordClientLog("Rezervasyon", "INSERT", `Yeni rezervasyon eklendi (${payload.checkInDate} → ${payload.checkOutDate})`);
        showToast("Rezervasyon oluşturuldu", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function updateResStatus(id, status) {
    try {
        await apiRequest(`/reservations/${id}/status?status=${status}`, { method: "PATCH" });
        recordClientLog("Rezervasyon", "UPDATE", `R${id} durumu '${formatStatus(status)}' yapıldı`);
        showToast(`R${id} güncellendi`, "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function checkIn(reservationId) {
    try {
        await apiRequest(`/stays/check-in`, {
            method: "POST",
            body: JSON.stringify({
                reservationId: Number(reservationId),
                staffId: 1
            })
        });
        recordClientLog("Konaklama", "CHECK-IN", `R${reservationId} için giriş (Check-In) yapıldı`);
        showToast("Check-In tamamlandı", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(`Check-In başarısız: ${err.message}`, "error");
    }
}

async function checkOut(stayId) {
    try {
        try {
            await apiRequest(`/stays/check-out/${stayId}`, { method: "POST" });
        } catch {
            try {
                await apiRequest(`/stays/checkout/${stayId}`, { method: "POST" });
            } catch {
                await apiRequest(`/stays/${stayId}/check-out`, { method: "PATCH" });
            }
        }
        recordClientLog("Konaklama", "CHECK-OUT", `Konaklama #${stayId} için çıkış (Check-Out) yapıldı`);
        showToast("Check-Out tamamlandı", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(`Check-Out başarısız: ${err.message}`, "error");
    }
}