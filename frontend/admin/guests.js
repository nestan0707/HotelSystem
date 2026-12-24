function goGuestsPage(p) { guestsPage = p; renderGuestsSection(); }

async function loadAdminGuests() {
    adminGuests = await apiRequest("/guests");
    const resGuestSelect = document.getElementById("res-guest-select");
    if (resGuestSelect) {
        const sorted = adminGuests.slice().sort((a, b) => Number(b.id) - Number(a.id));
        resGuestSelect.innerHTML = `<option value="">Misafir Seçin</option>` +
            sorted.map(g => `<option value="${g.id}">M${g.id} - ${g.firstName} ${g.lastName} (${g.identityNumber})</option>`).join("");
    }
}

function openGuestDetailModal(guestId) {
    const g = adminGuests.find(x => Number(x.id) === Number(guestId));
    if (!g) return;
    const gRes = adminReservations.filter(r => Number(r.guestId) === Number(guestId)).sort((a, b) => Number(b.id) - Number(a.id));
    const gResIds = new Set(gRes.map(r => Number(r.id)));
    const gStays = adminStays.filter(s => gResIds.has(Number(s.reservationId)));
    const gStayIds = new Set(gStays.map(s => Number(s.id)));
    const gPays = adminPayments.filter(p => gStayIds.has(Number(p.stayId || p.konaklamaId || (p.stay && p.stay.id))));

    let modal = document.getElementById("guest-detail-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "guest-detail-modal";
        modal.className = "modal";
        document.body.appendChild(modal);
    }
    modal.innerHTML = `
        <div class="modal-content" style="max-width:680px; max-height:90vh; overflow-y:auto;">
            <div class="modal-header">
                <h3>M${g.id} - ${g.firstName} ${g.lastName}</h3>
                <button type="button" class="close-btn" onclick="document.getElementById('guest-detail-modal').classList.add('hidden')">&times;</button>
            </div>
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px; margin-bottom:14px; font-size:0.9rem; line-height:1.7;">
                <div><strong>TC Kimlik:</strong> ${g.identityNumber || "-"}</div>
                <div><strong>Telefon:</strong> ${g.phone || "-"}</div>
                <div><strong>E-posta:</strong> ${g.email || "-"}</div>
            </div>
            <h4 style="margin-bottom:6px;">Rezervasyonları (${gRes.length})</h4>
            <table style="margin-bottom:14px;">
                <thead><tr><th>ID</th><th>Oda</th><th>Tarihler</th><th>Durum</th></tr></thead>
                <tbody>
                    ${gRes.length ? gRes.map(r => `<tr><td><strong>R${r.id}</strong></td><td>Oda ${r.roomNumber || r.roomId}</td><td>${r.checkInDate} → ${r.checkOutDate}</td><td><span class="badge ${r.status}">${formatStatus(r.status)}</span></td></tr>`).join("") : `<tr><td colspan="4" class="muted-text">Rezervasyon yok.</td></tr>`}
                </tbody>
            </table>
            <h4 style="margin-bottom:6px;">Ödemeleri (${gPays.length})</h4>
            <table>
                <thead><tr><th>ID</th><th>Konaklama</th><th>Yöntem</th><th>Tutar</th></tr></thead>
                <tbody>
                    ${gPays.length ? gPays.map(p => `<tr><td><strong>P${p.id}</strong></td><td>#${p.stayId}</td><td>${String(p.paymentMethod || p.method || "nakit").toUpperCase()}</td><td><strong>${Number(p.amount || 0).toFixed(2)} TL</strong></td></tr>`).join("") : `<tr><td colspan="4" class="muted-text">Ödeme yok.</td></tr>`}
                </tbody>
            </table>
        </div>
    `;
    modal.classList.remove("hidden");
}

function renderGuestsSection() {
    const inhouseTbody = document.getElementById("inhouse-guests-tbody");
    const guestsTbody = document.getElementById("admin-guests-tbody");
    if (!inhouseTbody || !guestsTbody) return;

    const todayStr = formatDateKey(new Date());
    const activeStays = adminStays.filter(s => !s.actualCheckOut);
    const inhouseRows = activeStays.map(s => {
        const res = adminReservations.find(r => r.id === s.reservationId);
        const guest = res ? adminGuests.find(g => g.id === res.guestId) : null;
        return `
            <tr style="cursor:pointer;" onclick="${guest ? `openGuestDetailModal(${guest.id})` : ""}">
                <td><strong>${s.guestFullName || (guest ? `${guest.firstName} ${guest.lastName}` : "-")}</strong></td>
                <td>${guest ? guest.identityNumber : "-"}</td>
                <td>Oda ${s.roomNumber || "-"}</td>
                <td>${res ? `${res.checkInDate} → ${res.checkOutDate}` : "-"}</td>
            </tr>
        `;
    });

    inhouseTbody.innerHTML = inhouseRows.length
        ? inhouseRows.join("")
        : `<tr><td colspan="4" class="muted-text">Şu an otelde konaklayan misafir bulunmuyor.</td></tr>`;

    const query = (document.getElementById("guest-search-input").value || "").trim().toLowerCase();
    const filtered = adminGuests
        .filter(g => {
            const full = `${g.firstName} ${g.lastName} ${g.identityNumber} ${g.phone} ${g.email || ""} m${g.id}`.toLowerCase();
            return !query || full.includes(query);
        })
        .slice()
        .sort((a, b) => Number(b.id) - Number(a.id));

    const paged = paginateList(filtered, guestsPage);
    guestsPage = paged.page;

    guestsTbody.innerHTML = paged.items.length
        ? paged.items.map(g => {
            const hasActiveStay = activeStays.some(s => {
                const res = adminReservations.find(r => r.id === s.reservationId);
                return res && res.guestId === g.id;
            });
            const hasFutureRes = adminReservations.some(r =>
                r.guestId === g.id && r.status !== "iptal" && r.checkOutDate >= todayStr
            );
            const badgeHtml = hasActiveStay
                ? `<span class="badge onaylandi">Otelde</span>`
                : (hasFutureRes ? `<span class="badge beklemede">Gelecek Rezervasyon</span>` : `<span class="badge cikis_yapildi">Geçmiş Kayıt</span>`);

            return `
                <tr style="cursor:pointer;" onclick="openGuestDetailModal(${g.id})" title="Detayları görmek için tıklayın">
                    <td><strong>M${g.id}</strong></td>
                    <td><strong>${g.firstName} ${g.lastName}</strong></td>
                    <td>${g.identityNumber}</td>
                    <td>${g.phone}</td>
                    <td>${g.email || "-"}</td>
                    <td>${badgeHtml}</td>
                </tr>
            `;
        }).join("")
        : `<tr><td colspan="6" class="muted-text">Aramanıza uygun misafir bulunamadı.</td></tr>`;

    renderPaginationControls(guestsTbody, "guests-pagination-bar", paged.page, paged.totalPages, "goGuestsPage");
}

async function handleCreateGuest(e) {
    e.preventDefault();
    const payload = {
        firstName: document.getElementById("g-firstname").value.trim(),
        lastName: document.getElementById("g-lastname").value.trim(),
        identityNumber: document.getElementById("g-tc").value.trim(),
        phone: document.getElementById("g-phone").value.trim(),
        email: document.getElementById("g-email").value.trim()
    };
    if (payload.identityNumber.length !== 11) {
        return showToast("TC Kimlik Numarası 11 haneli olmalıdır.", "error");
    }
    try {
        await apiRequest("/guests", { method: "POST", body: JSON.stringify(payload) });
        e.target.reset();
        recordClientLog("Misafir", "INSERT", `Yeni misafir eklendi: ${payload.firstName} ${payload.lastName}`);
        showToast("Misafir başarıyla kaydedildi", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message, "error");
    }
}