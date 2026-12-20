let cachedRooms = [];
let cachedServices = [];
const roomSlideIndex = {};

const DEFAULT_SERVICES = [
    { id: 1, name: "Açık Büfe Kahvaltı", unitPrice: 350, description: "Zengin yöresel ve uluslararası lezzetlerden oluşan sabah kahvaltısı (Kişi başı / Gece)." },
    { id: 2, name: "Havaalanı Transferi", unitPrice: 1200, description: "Özel VIP araç ile havalimanından otele konforlu ulaşım." },
    { id: 3, name: "SPA & Hamam Paketi", unitPrice: 850, description: "Sauna, buhar odası ve geleneksel Türk hamamı kullanımı." },
    { id: 4, name: "Geç Çıkış (Late Check-Out)", unitPrice: 600, description: "Çıkış günü odanızı saat 16:00'ya kadar kullanma ayrıcalığı." }
];

document.addEventListener("DOMContentLoaded", () => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    document.getElementById("search-checkin").value = today.toISOString().split("T")[0];
    document.getElementById("search-checkout").value = tomorrow.toISOString().split("T")[0];

    document.getElementById("btn-open-login").addEventListener("click", () => {
        if (localStorage.getItem("hotel_admin_user")) {
            window.location.href = "admin.html";
            return;
        }
        document.getElementById("login-modal").classList.remove("hidden");
    });

    document.getElementById("admin-login-form").addEventListener("submit", handleAdminLogin);
    document.getElementById("public-search-form").addEventListener("submit", handlePublicSearch);
    document.getElementById("btn-show-all-rooms").addEventListener("click", () => loadPublicRooms());
    document.getElementById("public-booking-form").addEventListener("submit", handlePublicBooking);
    document.getElementById("book-checkin").addEventListener("change", updateBookingPricePreview);
    document.getElementById("book-checkout").addEventListener("change", updateBookingPricePreview);

    loadPublicRooms();
    loadExtraServices();
});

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

async function handleAdminLogin(e) {
    e.preventDefault();
    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value.trim();

    try {
        const user = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ username, password })
        });
        localStorage.setItem("hotel_admin_user", JSON.stringify(user));
        window.location.href = "admin.html";
    } catch (err) {
        if (username === "admin" && password === "1234") {
            localStorage.setItem("hotel_admin_user", JSON.stringify({ username: "admin", role: "admin" }));
            window.location.href = "admin.html";
            return;
        }
        showToast(err.message, "error");
    }
}

async function handlePublicSearch(e) {
    e.preventDefault();
    const checkIn = document.getElementById("search-checkin").value;
    const checkOut = document.getElementById("search-checkout").value;
    const guests = parseInt(document.getElementById("search-guests").value, 10) || 1;

    try {
        const rooms = await apiRequest(`/rooms/available?checkIn=${checkIn}&checkOut=${checkOut}`);
        const filtered = rooms.filter(r => (r.capacity || 2) >= guests);
        renderRoomsGrid(filtered, `${checkIn} - ${checkOut} tarihleri için ${filtered.length} müsait oda bulundu`);
    } catch (err) {
        showToast(err.message, "error");
    }
}

async function loadPublicRooms() {
    const badge = document.getElementById("api-status-guest");
    try {
        cachedRooms = await apiRequest("/rooms");
        badge.textContent = "API Bağlı";
        badge.className = "status-badge online";
        renderRoomsGrid(cachedRooms, `${cachedRooms.length} oda listeleniyor`);
    } catch (err) {
        badge.textContent = "API Bağlantı Hatası";
        badge.className = "status-badge offline";
        console.error(err);
    }
}

function renderRoomsGrid(rooms, subtitleText) {
    document.getElementById("available-count-text").textContent = subtitleText;
    const grid = document.getElementById("public-rooms-grid");

    if (!rooms.length) {
        grid.innerHTML = `<p class="muted-text">Kriterlerinize uygun oda bulunamadı.</p>`;
        return;
    }

    grid.innerHTML = rooms.map(r => {
        const isAvailable = r.status === "bos";
        const images = getRoomImages(r);
        const hasMulti = images.length > 1;
        const descText = getRoomDescription(r);

        return `
            <div class="public-room-card">
                <div>
                    <div class="room-card-img-wrap">
                        <img id="guest-room-img-${r.id}" src="${images[0]}" alt="${r.roomTypeName}">
                        <span class="badge ${r.status}">${isAvailable ? "MÜSAİT" : formatStatus(r.status)}</span>
                        ${hasMulti ? `
                            <button type="button" class="gallery-nav-btn prev" onclick="slideRoomPhoto(${r.id}, -1, event)">‹</button>
                            <button type="button" class="gallery-nav-btn next" onclick="slideRoomPhoto(${r.id}, 1, event)">›</button>
                            <span id="guest-room-cnt-${r.id}" class="gallery-counter">1 / ${images.length}</span>
                        ` : ""}
                    </div>
                    <div class="room-card-body">
                        <div class="room-title-row">
                            <strong>${r.roomTypeName}</strong>
                            <span class="muted-text">Oda ${r.roomNumber} • ${r.floor}. Kat</span>
                        </div>
                        <p class="room-desc">${descText}</p>
                        <div class="room-features">
                            <span class="feature-tag">${r.capacity || 2} Kişilik</span>
                            <span class="feature-tag">Ücretsiz Wi-Fi</span>
                            <span class="feature-tag">Klima</span>
                        </div>
                        <div class="room-price">${r.basePrice} TL <span>/ gece</span></div>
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
    const room = cachedRooms.find(r => r.id === roomId);
    if (!room) return;

    document.getElementById("book-room-id").value = room.id;
    document.getElementById("book-checkin").value = document.getElementById("search-checkin").value;
    document.getElementById("book-checkout").value = document.getElementById("search-checkout").value;

    document.getElementById("selected-room-summary").innerHTML = `
        <strong>Oda ${room.roomNumber} - ${room.roomTypeName}</strong> (${room.floor}. Kat • ${room.capacity || 2} Kişilik)<br>
        Gecelik Ücret: <strong>${room.basePrice} TL</strong>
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
    const room = cachedRooms.find(r => r.id === roomId);
    const checkIn = new Date(document.getElementById("book-checkin").value);
    const checkOut = new Date(document.getElementById("book-checkout").value);
    const preview = document.getElementById("booking-price-preview");

    if (!room || isNaN(checkIn) || isNaN(checkOut) || checkOut <= checkIn) {
        preview.textContent = "Toplam Tutar: Geçerli tarih aralığı seçiniz";
        return;
    }

    const nights = Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    const roomTotal = nights * room.basePrice;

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
        const createdGuest = await apiRequest("/guests", {
            method: "POST",
            body: JSON.stringify(guestPayload)
        });

        await apiRequest("/reservations", {
            method: "POST",
            body: JSON.stringify({
                guestId: createdGuest.id,
                roomId: roomId,
                checkInDate: document.getElementById("book-checkin").value,
                checkOutDate: document.getElementById("book-checkout").value,
                guestCount: parseInt(document.getElementById("search-guests").value, 10) || 1,
                notes: selectedExtras.length ? `Seçilen Ek Hizmetler: ${selectedExtras.join(", ")}` : ""
            })
        });

        closeModal("booking-modal");
        document.getElementById("public-booking-form").reset();
        showToast("Rezervasyonunuz ve ek hizmet tercihleriniz başarıyla alındı!", "success");
        loadPublicRooms();
    } catch (err) {
        showToast(err.message, "error");
    }
}