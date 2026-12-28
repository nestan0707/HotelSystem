function goPaymentsPage(p) { paymentsPage = p; loadPaymentsAndStays(); }

function getPaymentStayId(p) {
    return Number(p.stayId || p.konaklamaId || (p.stay && p.stay.id) || 0);
}

function getPaymentsForStay(stayId) {
    return adminPayments.filter(p => getPaymentStayId(p) === Number(stayId));
}

function handlePayStayChange() {
    const stayId = parseInt(document.getElementById("pay-stay-select").value, 10);
    const amountInput = document.getElementById("pay-amount");
    if (!stayId || !amountInput) return;
    const stay = adminStays.find(s => Number(s.id) === Number(stayId));
    if (!stay) return;
    const res = adminReservations.find(r => r.id === stay.reservationId);
    const total = res ? calcReservationTotal(res) : Number(stay.totalAmount || 0);
    const paid = getPaymentsForStay(stay.id).reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const rem = Math.max(0, total - paid);
    if (rem > 0) amountInput.value = rem.toFixed(2);
}

async function loadPaymentsAndStays() {
    adminStays = [];
    try {
        const res = await apiRequest("/stays");
        if (Array.isArray(res)) adminStays = res;
    } catch {}

    adminPayments = [];
    try {
        const res = await apiRequest("/payments");
        if (Array.isArray(res)) adminPayments = res;
    } catch {}

    const staySelect = document.getElementById("pay-stay-select");
    const remTbody = document.getElementById("remaining-payments-tbody");
    const compTbody = document.getElementById("completed-payments-tbody");
    if (!staySelect || !remTbody || !compTbody) return;

    const now = new Date();
    const monthNames = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    document.getElementById("monthly-revenue-label").textContent = `Aylık Ciro (${monthNames[now.getMonth()]} ${now.getFullYear()})`;

    let pendingTotal = 0;
    const remainingRows = [];
    const optionsHtml = [];

    adminStays.forEach(s => {
        const res = adminReservations.find(r => r.id === s.reservationId);
        const total = res ? calcReservationTotal(res) : Number(s.totalAmount || 0);
        const paid = getPaymentsForStay(s.id).reduce((sum, p) => sum + Number(p.amount || 0), 0);
        const rem = Math.max(0, total - paid);
        if (rem > 0.01) {
            pendingTotal += rem;
            const gName = s.guestFullName || (res ? res.guestFullName : "-");
            const rNum = s.roomNumber || (res ? res.roomNumber : "-");
            optionsHtml.push(`<option value="${s.id}">#${s.id} - ${gName} (Oda ${rNum}) • Kalan: ${rem.toFixed(2)} TL</option>`);
            remainingRows.push(`
                <tr style="cursor:pointer;" onclick="openPaymentDetailModal(${s.id})">
                    <td>#${s.id}</td>
                    <td><strong>${gName}</strong><br><span class="muted-text">Oda ${rNum}</span></td>
                    <td>${res ? res.checkOutDate : "-"}</td>
                    <td><strong style="color:#dc2626;">${rem.toFixed(2)} TL</strong></td>
                </tr>
            `);
        }
    });

    const monthlyRev = adminPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    document.getElementById("stat-monthly-revenue").textContent = `${monthlyRev.toFixed(2)} TL`;
    document.getElementById("stat-pending-revenue").textContent = `${pendingTotal.toFixed(2)} TL`;
    staySelect.innerHTML = `<option value="">Ödeme Bekleyen Konaklama Seçin</option>` + optionsHtml.join("");
    remTbody.innerHTML = remainingRows.length ? remainingRows.join("") : `<tr><td colspan="4" class="muted-text">Kalan borcu olan konaklama yok.</td></tr>`;

    const sortedPays = adminPayments.slice().sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    const pagedPays = paginateList(sortedPays, paymentsPage);
    paymentsPage = pagedPays.page;

    compTbody.innerHTML = pagedPays.items.length
        ? pagedPays.items.map((p, idx) => {
            const pStayId = getPaymentStayId(p);
            const stay = adminStays.find(s => Number(s.id) === pStayId);
            const res = stay ? adminReservations.find(r => r.id === stay.reservationId) : null;
            const gName = p.guestFullName || (stay ? stay.guestFullName : (res ? res.guestFullName : "-"));
            const rNum = stay ? stay.roomNumber : (res ? res.roomNumber : "");
            return `
                <tr style="cursor:pointer;" onclick="${stay ? `openPaymentDetailModal(${stay.id})` : ""}">
                    <td><strong>P${p.id || idx + 1}</strong></td>
                    <td>Konaklama #${pStayId || "-"}<br><span class="muted-text">${gName} ${rNum ? `• Oda ${rNum}` : ""}</span></td>
                    <td>${String(p.paymentMethod || p.method || "nakit").toUpperCase()}</td>
                    <td><strong>${Number(p.amount || 0).toFixed(2)} TL</strong></td>
                    <td><span class="badge onaylandi">Ödendi</span></td>
                </tr>
            `;
        }).join("")
        : `<tr><td colspan="5" class="muted-text">Henüz tahsil edilen ödeme yok.</td></tr>`;

    renderPaginationControls(compTbody, "payments-pagination-bar", pagedPays.page, pagedPays.totalPages, "goPaymentsPage");
}

function openPaymentDetailModal(stayId) {
    const stay = adminStays.find(s => Number(s.id) === Number(stayId));
    if (!stay) return;
    const res = adminReservations.find(r => r.id === stay.reservationId);
    const total = res ? calcReservationTotal(res) : Number(stay.totalAmount || 0);
    const pays = getPaymentsForStay(stay.id);
    const paid = pays.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const rem = Math.max(0, total - paid);
    document.getElementById("payment-detail-body").innerHTML = `
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 14px; font-size:0.9rem; line-height:1.7;">
            <div><strong>Misafir:</strong> ${stay.guestFullName || (res ? res.guestFullName : "-")}</div>
            <div><strong>Oda:</strong> Oda ${stay.roomNumber || (res ? res.roomNumber : "-")}</div>
            <div><strong>Tarihler:</strong> ${res ? `${res.checkInDate} → ${res.checkOutDate}` : "-"}</div>
            <div><strong>Toplam Tutar:</strong> ${total.toFixed(2)} TL</div>
            <div><strong>Ödenen:</strong> <span style="color:#16a34a; font-weight:600;">${paid.toFixed(2)} TL</span></div>
            <div><strong>Kalan Borç:</strong> <span style="color:#dc2626; font-weight:700;">${rem.toFixed(2)} TL</span></div>
        </div>
    `;
    document.getElementById("payment-detail-modal").classList.remove("hidden");
}

function closePaymentDetailModal() {
    document.getElementById("payment-detail-modal").classList.add("hidden");
}

async function handlePayment(e) {
    e.preventDefault();
    const stayId = parseInt(document.getElementById("pay-stay-select").value, 10);
    const amount = parseFloat(document.getElementById("pay-amount").value);
    const paymentMethod = document.getElementById("pay-method").value;
    if (!stayId || isNaN(amount) || amount <= 0) {
        return showToast("Lütfen geçerli bir konaklama ve tutar girin.", "error");
    }

    try {
        await apiRequest("/payments", {
            method: "POST",
            body: JSON.stringify({ stayId, amount, paymentMethod })
        });
        e.target.reset();
        recordClientLog("Odeme", "INSERT", `Konaklama #${stayId} için ${amount.toFixed(2)} TL (${paymentMethod}) ödendi`);
        showToast("Ödeme onaylandı", "success");
        await loadAllAdminData();
    } catch (err) {
        showToast(err.message || "Ödeme işlemi reddedildi.", "error");
    }
}

async function loadActionLogs() {
    const tbody = document.getElementById("admin-logs-tbody");
    if (!tbody) return;
    let apiLogs = [];
    try {
        const res = await apiRequest("/action-logs");
        if (Array.isArray(res)) apiLogs = res;
    } catch {}

    const mappedApiLogs = apiLogs.map(l => ({
        id: l.id,
        tableName: l.tableName || l.tabloAdi || "Sistem",
        actionType: l.actionType || l.islemTuru || "ISLEM",
        detail: l.details || l.detail || l.islemDetayi || "-",
        createdAt: l.actionDate || l.createdAt || l.tarih ? formatTurkeyTime(l.actionDate || l.createdAt || l.tarih) : "-"
    }));

    const combined = mappedApiLogs.length > 0 ? mappedApiLogs : localSessionLogs;
    const latest50 = combined.slice(0, 50);

    tbody.innerHTML = latest50.length
        ? latest50.map((log, index) => `
            <tr>
                <td><strong>#${log.id || (latest50.length - index)}</strong></td>
                <td><strong>${log.tableName}</strong></td>
                <td><span class="badge onaylandi">${log.actionType}</span></td>
                <td>${log.detail}</td>
                <td class="muted-text" style="white-space:nowrap;">${log.createdAt}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="5" class="muted-text">Henüz işlem logu bulunmuyor.</td></tr>`;
}