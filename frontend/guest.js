let cachedRooms = [];
let cachedReservations = [];
let cachedServices = [];
let cachedRoomAverages = {};
let cachedSeasonalPrices = [];
const roomSlideIndex = {};

const DEFAULT_SERVICES = [
    { id: 1, name: "Açık Büfe Kahvaltı", unitPrice: 350, description: "Zengin yöresel ve uluslararası lezzetlerden oluşan sabah kahvaltısı (Kişi başı / Gece)." },
    { id: 2, name: "Havaalanı Transferi", unitPrice: 1200, description: "Özel VIP araç ile havalimanından otele konforlu ulaşım." },
    { id: 3, name: "SPA & Hamam Paketi", unitPrice: 850, description: "Sauna, buhar odası ve geleneksel Türk hamamı kullanımı." },
    { id: 4, name: "Geç Çıkış (Late Check-Out)", unitPrice: 600, description: "Çıkış günü odanızı saat 16:00'ya kadar kullanma ayrıcalığı." }
];

function formatLocalDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function getAdminSession() {
    return localStorage.getItem("hotel_admin_user") || sessionStorage.getItem("hotel_admin_user");
}

document.addEventListener("DOMContentLoaded", () => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const todayStr = formatLocalDate(today);
    const tomorrowStr = formatLocalDate(tomorrow);

    const checkInInput = document.getElementById("search-checkin");
    const checkOutInput = document.getElementById("search-checkout");
    checkInInput.value = todayStr;
    checkInInput.min = todayStr;
    checkOutInput.value = tomorrowStr;
    checkOutInput.min = tomorrowStr;

    document.getElementById("btn-open-login").addEventListener("click", () => {
        if (getAdminSession()) {
            window.location.href = "admin/rooms.html";
            return;
        }
        document.getElementById("login-modal").classList.remove("hidden");
    });

    document.addEventListener("click", e => {
        const wrap = document.getElementById("guest-profile-wrap");
        const menu = document.getElementById("guest-profile-menu");
        if (wrap && menu && !wrap.contains(e.target)) {
            menu.classList.add("hidden");
        }
    });

    document.getElementById("admin-login-form").addEventListener("submit", handleAdminLogin);
    document.getElementById("public-search-form").addEventListener("submit", handlePublicSearch);
    document.getElementById("btn-show-all-rooms").addEventListener("click", () => loadPublicRooms());
    document.getElementById("public-booking-form").addEventListener("submit", handlePublicBooking);
    document.getElementById("book-checkin").addEventListener("change", updateBookingPricePreview);
    document.getElementById("book-checkout").addEventListener("change", updateBookingPricePreview);

    renderGuestProfileHeader();
    loadPublicRooms();
    loadExtraServices();
});

function toggleGuestProfileMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById("guest-profile-menu");
    if (menu) menu.classList.toggle("hidden");
}

function renderGuestProfileHeader() {
    const raw = localStorage.getItem("hotel_guest_user");
    const avatarBtn = document.getElementById("guest-avatar-btn");
    const avatarCircle = document.getElementById("gp-avatar-circle");
    const fullNameEl = document.getElementById("gp-full-name");
    const emailEl = document.getElementById("gp-email");
    const logoutBtn = document.getElementById("gp-logout-btn");

    if (!avatarBtn) return;

    if (raw) {
        const g = JSON.parse(raw);
        const fullName = `${g.firstName || ""} ${g.lastName || ""}`.trim() || "Misafir";
        const initial = fullName.charAt(0).toUpperCase();
        avatarBtn.textContent = initial;
        avatarCircle.textContent = initial;
        fullNameEl.textContent = fullName;
        emailEl.textContent = g.email || g.identityNumber || "Misafir Oturumu";
        if (logoutBtn) logoutBtn.classList.remove("hidden");
    } else {
        avatarBtn.textContent = "M";
        avatarCircle.textContent = "M";
        fullNameEl.textContent = "Misafir";
        emailEl.textContent = "Oturum açılmadı";
        if (logoutBtn) logoutBtn.classList.add("hidden");
    }
}

function logoutGuestSession() {
    localStorage.removeItem("hotel_guest_user");
    renderGuestProfileHeader();
    const menu = document.getElementById("guest-profile-menu");
    if (menu) menu.classList.add("hidden");
    showToast("Misafir oturumu kapatıldı", "success");
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add("hidden");
}

function slideRoomPhoto(roomId, step, event) {
    if (event) event.stopPropagation();
    const room = cachedRooms.find(r => r.id === roomId);
    if (!room) return;
    const images = getRoomImages(room);
    if (images.length <= 1) return;

    const current = roomSlideIndex[roomId] || 0;
    const nextIdx = (current + step + images.length) % images.length;
    roomSlideIndex[roomId] = nextIdx;

    const imgEl = document.getElementById(`guest-room-img-${roomId}`);
    const counterEl = document.getElementById(`guest-room-cnt-${roomId}`);
    if (imgEl) imgEl.src = images[nextIdx];
    if (counterEl) counterEl.textContent = `${nextIdx + 1} / ${images.length}`;
}

async function loadExtraServices() {
    try {
        const list = await apiRequest("/extra-services");
        cachedServices = (list && list.length) ? list.map(s => ({
            id: s.id,
            name: s.name || s.serviceName || s.hizmetAdi,
            unitPrice: Number(s.unitPrice || s.birimFiyat || s.price || 0),
            description: s.description || "Konaklamanızı daha keyifli hale getiren otel içi ek hizmet."
        })) : DEFAULT_SERVICES;
    } catch {
        cachedServices = DEFAULT_SERVICES;
    }
    renderServicesShowcase();
}

function renderServicesShowcase() {
    const grid = document.getElementById("public-services-grid");
    grid.innerHTML = cachedServices.map(s => `
        <div class="service-showcase-card">
            <div class="service-card-top">
                <strong>${s.name}</strong>
                <span class="service-price-pill">+${s.unitPrice} TL</span>
            </div>
            <p class="muted-text" style="font-size: 0.85rem;">${s.description}</p>
        </div>
    `).join("");
}

function saveAdminSession(userObj, remember) {
    localStorage.removeItem("hotel_admin_user");
    sessionStorage.removeItem("hotel_admin_user");
    localStorage.removeItem("hotel_jwt_token");
    sessionStorage.removeItem("hotel_jwt_token");

    const store = remember ? localStorage : sessionStorage;
    store.setItem("hotel_admin_user", JSON.stringify(userObj));
    if (userObj && userObj.token) {
        store.setItem("hotel_jwt_token", userObj.token);
    }
}

async function handleAdminLogin(e) {
    e.preventDefault();
    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value.trim();
    const rememberEl = document.getElementById("login-remember");
    const remember = rememberEl ? rememberEl.checked : false;

    try {
        const data = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ username, password })
        });
        saveAdminSession(data, remember);
        window.location.href = "admin/rooms.html";
    } catch (err) {
        showToast(err.message || "Kullanıcı adı veya şifre hatalı", "error");
    }
}

function getEffectiveGuestPrice(room, dateStr) {
    const targetDate = dateStr || formatLocalDate(new Date());
    const match = cachedSeasonalPrices.find(sp =>
        sp.roomType &&
        Number(sp.roomType.id) === Number(room.roomTypeId) &&
        sp.startDate <= targetDate &&
        sp.endDate >= targetDate
    );
    return match ? Number(match.nightlyPrice) : Number(room.basePrice);
}

function calculateGuestRoomTotal(room, checkInStr, checkOutStr) {
    const checkIn = new Date(checkInStr);
    const checkOut = new Date(checkOutStr);
    if (!room || isNaN(checkIn) || isNaN(checkOut) || checkOut <= checkIn) return 0;

    let total = 0;
    const cursor = new Date(checkIn);
    while (cursor < checkOut) {
        const dateKey = formatLocalDate(cursor);
        total += getEffectiveGuestPrice(room, dateKey);
        cursor.setDate(cursor.getDate() + 1);
    }
    return total;
}

async function handlePublicSearch(e) {
    e.preventDefault();
    const checkIn = document.getElementById("search-checkin").value;
    const checkOut = document.getElementById("search-checkout").value;
    const guests = parseInt(document.getElementById("search-guests").value, 10) || 1;

    try {
        const [rooms, allRooms, seasonal] = await Promise.all([
            apiRequest(`/rooms/available?checkIn=${checkIn}&checkOut=${checkOut}`),
            apiRequest("/rooms").catch(() => cachedRooms),
            apiRequest("/seasonal-prices").catch(() => [])
        ]);
        cachedSeasonalPrices = Array.isArray(seasonal) ? seasonal : [];
        const statusMap = new Map((allRooms || []).map(r => [Number(r.id), String(r.status || "bos").toLowerCase().trim()]));
        const filtered = (rooms || [])
            .map(r => ({
                ...r,
                status: String(r.status || statusMap.get(Number(r.id)) || "bos").toLowerCase().trim()
            }))
            .filter(r => r.status !== "bakimda" && (r.capacity || 2) >= guests);
        renderRoomsGrid(filtered, `${checkIn} - ${checkOut} tarihleri için ${filtered.length} oda bulundu`, true);
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function loadPublicRooms() {
    const badge = document.getElementById("api-status-guest");
    const searchIn = document.getElementById("search-checkin").value;
    const searchOut = document.getElementById("search-checkout").value;

    try {
        const [allRooms, availableRooms, averages, seasonal] = await Promise.all([
            apiRequest("/rooms"),
            apiRequest(`/rooms/available?checkIn=${searchIn}&checkOut=${searchOut}`).catch(() => []),
            apiRequest("/reviews/averages").catch(() => ({})),
            apiRequest("/seasonal-prices").catch(() => [])
        ]);

        const availableIds = new Set((availableRooms || []).map(r => Number(r.id)));
        cachedRooms = (Array.isArray(allRooms) ? allRooms : []).map(r => ({
            ...r,
            status: availableIds.has(Number(r.id))
                ? String(r.status || "bos").toLowerCase().trim()
                : "dolu"
        }));
        cachedRoomAverages = averages || {};
        cachedSeasonalPrices = Array.isArray(seasonal) ? seasonal : [];

        badge.textContent = "API Bağlı";
        badge.className = "status-badge online";
        renderRoomsGrid(cachedRooms, `${availableIds.size} müsait / ${cachedRooms.length} toplam oda`, false);
    } catch (err) {
        badge.textContent = "API Bağlantı Hatası";
        badge.className = "status-badge offline";
        console.error(err);
    }
}

function isRoomBookedForDates(room, checkIn, checkOut) {
    if (!checkIn || !checkOut) return false;
    return cachedReservations.some(res =>
        res.status !== "iptal" &&
        (Number(res.roomId) === Number(room.id) || String(res.roomNumber) === String(room.roomNumber)) &&
        res.checkInDate < checkOut &&
        res.checkOutDate > checkIn
    );
}

function renderRoomsGrid(rooms, subtitleText, isSearchResult = false) {
    document.getElementById("available-count-text").textContent = subtitleText;
    const grid = document.getElementById("public-rooms-grid");

    if (!rooms.length) {
        grid.innerHTML = `<p class="muted-text">Kriterlerinize uygun oda bulunamadı.</p>`;
        return;
    }

    const searchIn = document.getElementById("search-checkin").value;
    const searchOut = document.getElementById("search-checkout").value;

    const enriched = rooms.map(r => {
        const normalizedStatus = String(r.status || "").toLowerCase().trim();
        const booked = isRoomBookedForDates(r, searchIn, searchOut);
        const isAvailable = isSearchResult
            ? (normalizedStatus !== "bakimda" && !booked)
            : (normalizedStatus === "bos" && !booked);
        return { room: r, isAvailable, booked };
    });

    enriched.sort((a, b) => Number(b.isAvailable) - Number(a.isAvailable));

    grid.innerHTML = enriched.map(({ room: r, isAvailable }) => {
        const images = getRoomImages(r);
        const hasMulti = images.length > 1;
        const descText = getRoomDescription(r);
        const effectivePrice = getEffectiveGuestPrice(r, searchIn);
        const avgInfo = cachedRoomAverages[r.id];
        const ratingHtml = avgInfo
            ? `<span style="background:#fef3c7; color:#b45309; font-weight:700; font-size:0.78rem; padding:2px 8px; border-radius:10px; white-space:nowrap;">★ ${avgInfo.average} (${avgInfo.count})</span>`
            : `<span style="font-size:0.75rem; color:#94a3b8;">Yeni</span>`;

        return `
            <div class="public-room-card">
                <div>
                    <div class="room-card-img-wrap">
                        <img id="guest-room-img-${r.id}" src="${images[0]}" alt="${r.roomTypeName}">
                        ${hasMulti ? `
                            <button type="button" class="gallery-nav-btn prev" onclick="slideRoomPhoto(${r.id}, -1, event)">‹</button>
                            <button type="button" class="gallery-nav-btn next" onclick="slideRoomPhoto(${r.id}, 1, event)">›</button>
                            <span id="guest-room-cnt-${r.id}" class="gallery-counter">1 / ${images.length}</span>
                        ` : ""}
                    </div>
                    <div class="room-card-body">
                        <div class="room-title-row">
                            <strong>${r.roomTypeName}</strong>
                            ${ratingHtml}
                        </div>
                        <div class="muted-text" style="font-size:0.82rem; margin-bottom:6px;">Oda ${r.roomNumber} • ${r.floor}. Kat</div>
                        <p class="room-desc">${descText}</p>
                        <div class="room-features">
                            <span class="feature-tag">${r.capacity || 2} Kişilik</span>
                            <span class="feature-tag">Ücretsiz Wi-Fi</span>
                            <span class="feature-tag">Klima</span>
                        </div>
                        <div class="room-price">${effectivePrice} TL <span>/ gece</span></div>
                    </div>
                </div>
                <div class="room-card-footer">
                    <button class="btn primary full-width"
                        ${!isAvailable ? "disabled" : ""}
                        onclick="openBookingModal(${r.id})">
                        ${isAvailable ? "Odayı Seç & Rezervasyon Yap" : "Şu An Müsait Değil"}
                    </button>
                </div>
            </div>
        `;
    }).join("");
}

function openBookingModal(roomId) {
    const room = cachedRooms.find(r => Number(r.id) === Number(roomId));
    if (!room) return;
    if (String(room.status || "").toLowerCase().trim() === "bakimda") {
        showToast("Bu oda şu anda bakımdadır, rezervasyon yapılamaz.", "error");
        return;
    }

    const searchIn = document.getElementById("search-checkin").value;
    const searchOut = document.getElementById("search-checkout").value;

    document.getElementById("book-room-id").value = room.id;
    document.getElementById("book-checkin").value = searchIn;
    document.getElementById("book-checkout").value = searchOut;

    const rawGuest = localStorage.getItem("hotel_guest_user");
    if (rawGuest) {
        const g = JSON.parse(rawGuest);
        document.getElementById("book-firstname").value = g.firstName || "";
        document.getElementById("book-lastname").value = g.lastName || "";
        document.getElementById("book-tc").value = g.identityNumber || "";
        document.getElementById("book-phone").value = g.phone || "";
        document.getElementById("book-email").value = g.email || "";
    }

    const nightlyPrice = getEffectiveGuestPrice(room, searchIn);
    document.getElementById("selected-room-summary").innerHTML = `
        <strong>Oda ${room.roomNumber} - ${room.roomTypeName}</strong> (${room.floor}. Kat • ${room.capacity || 2} Kişilik)<br>
        Gecelik Ücret: <strong>${nightlyPrice} TL</strong>
    `;

    const servicesContainer = document.getElementById("modal-extra-services");
    servicesContainer.innerHTML = cachedServices.map(s => `
        <label class="service-check-item">
            <span class="service-check-left">
                <input type="checkbox" class="extra-service-cb" value="${s.id}" data-price="${s.unitPrice}" data-name="${s.name}" onchange="updateBookingPricePreview()">
                <span>${s.name}</span>
            </span>
            <strong>+${s.unitPrice} TL</strong>
        </label>
    `).join("");

    updateBookingPricePreview();
    document.getElementById("booking-modal").classList.remove("hidden");
}

function updateBookingPricePreview() {
    const roomId = parseInt(document.getElementById("book-room-id").value, 10);
    const room = cachedRooms.find(r => Number(r.id) === Number(roomId));
    const checkInStr = document.getElementById("book-checkin").value;
    const checkOutStr = document.getElementById("book-checkout").value;
    const checkIn = new Date(checkInStr);
    const checkOut = new Date(checkOutStr);
    const preview = document.getElementById("booking-price-preview");

    if (!room || isNaN(checkIn) || isNaN(checkOut) || checkOut <= checkIn) {
        preview.textContent = "Toplam Tutar: Geçerli tarih aralığı seçiniz";
        return;
    }

    const nights = Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    const roomTotal = calculateGuestRoomTotal(room, checkInStr, checkOutStr);

    let extrasTotal = 0;
    document.querySelectorAll(".extra-service-cb:checked").forEach(cb => {
        extrasTotal += parseFloat(cb.dataset.price || 0);
    });

    const grandTotal = roomTotal + extrasTotal;
    preview.innerHTML = extrasTotal > 0
        ? `Oda (${nights} Gece): ${roomTotal.toFixed(2)} TL + Ek Hizmetler: ${extrasTotal.toFixed(2)} TL<br>Genel Toplam: ${grandTotal.toFixed(2)} TL`
        : `Toplam Tutar (${nights} Gece): ${grandTotal.toFixed(2)} TL`;
}

async function handlePublicBooking(e) {
    e.preventDefault();
    const roomId = parseInt(document.getElementById("book-room-id").value, 10);
    const guestPayload = {
        firstName: document.getElementById("book-firstname").value.trim(),
        lastName: document.getElementById("book-lastname").value.trim(),
        identityNumber: document.getElementById("book-tc").value.trim(),
        phone: document.getElementById("book-phone").value.trim(),
        email: document.getElementById("book-email").value.trim()
    };

    const selectedExtras = Array.from(document.querySelectorAll(".extra-service-cb:checked"))
        .map(cb => cb.dataset.name);

    try {
        let guestObj = null;
        try {
            guestObj = await apiRequest(`/guests/identity/${encodeURIComponent(guestPayload.identityNumber)}`);
        } catch {
            guestObj = await apiRequest("/guests", {
                method: "POST",
                body: JSON.stringify(guestPayload)
            });
        }

        localStorage.setItem("hotel_guest_user", JSON.stringify(guestObj));
        renderGuestProfileHeader();

        await apiRequest("/reservations", {
            method: "POST",
            body: JSON.stringify({
                guestId: guestObj.id,
                roomId: roomId,
                checkInDate: document.getElementById("book-checkin").value,
                checkOutDate: document.getElementById("book-checkout").value,
                guestCount: parseInt(document.getElementById("search-guests").value, 10) || 1,
                notes: selectedExtras.length ? `Seçilen Ek Hizmetler: ${selectedExtras.join(", ")}` : ""
            })
        });

        closeModal("booking-modal");
        document.getElementById("public-booking-form").reset();
        showToast("Rezervasyonunuz oluşturuldu! Sağ üstteki profilden takip edebilirsiniz.", "success");
        loadPublicRooms();
    } catch (err) {
        showToast(err.message, "error");
        if (err.message && err.message.toLowerCase().includes("dolu")) {
            closeModal("booking-modal");
            loadPublicRooms();
        }
    }
}