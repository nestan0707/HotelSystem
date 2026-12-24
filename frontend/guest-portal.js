let portalGuest = null;
let portalRooms = [];

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.addEventListener("click", () => switchPortalTab(btn.dataset.tab));
    });

    document.getElementById("portal-login-form").addEventListener("submit", handlePortalLogin);
    document.getElementById("portal-review-form").addEventListener("submit", handleCreateReview);
    document.getElementById("portal-logout-btn").addEventListener("click", () => {
        localStorage.removeItem("hotel_guest_user");
        portalGuest = null;
        updatePortalUI();
    });

    const params = new URLSearchParams(window.location.search);
    const initialTab = params.get("tab") === "reviews" ? "reviews" : "reservations";
    switchPortalTab(initialTab);

    const saved = localStorage.getItem("hotel_guest_user");
    if (saved) {
        try {
            portalGuest = JSON.parse(saved);
        } catch {}
    }

    updatePortalUI();
});

function switchPortalTab(tabName) {
    document.querySelectorAll(".nav-btn").forEach(b => {
        b.classList.toggle("active", b.dataset.tab === tabName);
    });
    if (!portalGuest) return;
    document.querySelectorAll(".tab-content").forEach(sec => sec.classList.add("hidden"));
    const target = document.getElementById(`tab-${tabName}`);
    if (target) target.classList.remove("hidden");
}

async function handlePortalLogin(e) {
    e.preventDefault();
    const idf = document.getElementById("portal-identifier").value.trim().toLowerCase();
    try {
        const guests = await apiRequest("/guests");
        const found = guests.find(g =>
            String(g.identityNumber || "").toLowerCase() === idf ||
            String(g.email || "").toLowerCase() === idf
        );
        if (!found) {
            return showToast("Bu TC veya E-posta ile kayıtlı misafir bulunamadı.", "error");
        }
        portalGuest = found;
        localStorage.setItem("hotel_guest_user", JSON.stringify(found));
        showToast(`Hoş geldiniz, ${found.firstName} ${found.lastName}`, "success");
        updatePortalUI();
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function updatePortalUI() {
    const loginCard = document.getElementById("portal-login-card");
    const label = document.getElementById("portal-guest-label");
    const logoutBtn = document.getElementById("portal-logout-btn");

    if (!portalGuest) {
        loginCard.classList.remove("hidden");
        document.querySelectorAll(".tab-content").forEach(sec => sec.classList.add("hidden"));
        label.textContent = "";
        logoutBtn.classList.add("hidden");
        return;
    }

    loginCard.classList.add("hidden");
    label.textContent = `${portalGuest.firstName} ${portalGuest.lastName}`;
    logoutBtn.classList.remove("hidden");

    const activeBtn = document.querySelector(".nav-btn.active");
    switchPortalTab(activeBtn ? activeBtn.dataset.tab : "reservations");

    await loadPortalData();
}

async function loadPortalData() {
    try {
        portalRooms = await apiRequest("/rooms");
        const select = document.getElementById("review-room-select");
        select.innerHTML = `<option value="">Oda Seçin</option>` +
            portalRooms.map(r => `<option value="${r.id}">Oda ${r.roomNumber} - ${r.roomTypeName}</option>`).join("");
    } catch {}

    await loadPortalReservations();
    await loadPortalReviews();
}

async function loadPortalReservations() {
    const tbody = document.getElementById("portal-res-tbody");
    try {
        const allRes = await apiRequest("/reservations");
        const mine = allRes.filter(r => Number(r.guestId) === Number(portalGuest.id));
        tbody.innerHTML = mine.length
            ? mine.map(r => `
                <tr>
                    <td>#${r.id}</td>
                    <td><strong>Oda ${r.roomNumber || r.roomId}</strong></td>
                    <td>${r.checkInDate} → ${r.checkOutDate}</td>
                    <td>${r.guestCount || 1} Kişi</td>
                    <td><span class="badge ${r.status}">${formatStatus(r.status)}</span></td>
                </tr>
            `).join("")
            : `<tr><td colspan="5" class="muted-text">Henüz bir rezervasyonunuz bulunmuyor.</td></tr>`;
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="5" class="muted-text">Rezervasyonlar yüklenemedi.</td></tr>`;
    }
}

async function loadPortalReviews() {
    const container = document.getElementById("portal-reviews-list");
    try {
        const list = await apiRequest("/reviews");
        container.innerHTML = list.length
            ? list.slice().reverse().map(rv => `
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:14px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                        <strong>Oda ${rv.room ? rv.room.roomNumber : "-"} • ${rv.guest ? `${rv.guest.firstName} ${rv.guest.lastName}` : "Misafir"}</strong>
                        <span style="color:#ea580c; font-weight:700;">${"★".repeat(rv.rating)}${"☆".repeat(5 - rv.rating)}</span>
                    </div>
                    <p style="font-size:0.9rem; color:#334155;">${rv.comment}</p>
                </div>
            `).join("")
            : `<p class="muted-text">Henüz yorum yapılmamış. İlk yorumu siz yazın!</p>`;
    } catch {
        container.innerHTML = `<p class="muted-text">Yorumlar yüklenemedi.</p>`;
    }
}

async function handleCreateReview(e) {
    e.preventDefault();
    const roomId = parseInt(document.getElementById("review-room-select").value, 10);
    const rating = parseInt(document.getElementById("review-rating").value, 10);
    const comment = document.getElementById("review-comment").value.trim();

    if (!roomId || !comment) {
        return showToast("Lütfen oda ve yorum alanını doldurun.", "error");
    }

    try {
        await apiRequest("/reviews", {
            method: "POST",
            body: JSON.stringify({
                roomId,
                guestId: portalGuest.id,
                rating,
                comment
            })
        });
        e.target.reset();
        showToast("Yorumunuz başarıyla kaydedildi!", "success");
        await loadPortalReviews();
    } catch (err) {
        showToast(err.message, "error");
    }
}