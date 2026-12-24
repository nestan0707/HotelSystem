const API_BASE = "http://localhost:8080/api";

async function apiRequest(endpoint, options = {}) {
    const isFormData = options.body instanceof FormData;
    const token = localStorage.getItem("hotel_jwt_token") || sessionStorage.getItem("hotel_jwt_token");

    const headers = isFormData
        ? { ...(options.headers || {}) }
        : { "Content-Type": "application/json", ...(options.headers || {}) };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
    });

    if (response.status === 204) return null;

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Oturum süreniz doldu veya yetkisiz erişim (Lütfen tekrar giriş yapın).");
        }
        const errorMsg = (data && (data.message || data.error)) || `Hata kodu: ${response.status}`;
        throw new Error(errorMsg);
    }
    return data;
}

function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
        toast.className = "toast hidden";
    }, 3500);
}

function formatStatus(status) {
    const map = {
        bos: "Müsait",
        dolu: "Dolu",
        temizlikte: "Temizlikte",
        bakimda: "Bakımda",
        beklemede: "Beklemede",
        onayli: "Onaylı",
        iptal: "İptal",
        tamamlandi: "Tamamlandı",
        aktif: "Aktif Konaklama",
        cikis_yapildi: "Çıkış Yapıldı"
    };
    return map[status] || status;
}

const FALLBACK_IMAGES = {
    "Standart Oda": "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=800&q=80",
    "Deluxe Oda": "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80",
    "Aile Suiti": "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80"
};

function getRoomImages(room) {
    if (room.imageUrl && room.imageUrl.trim() !== "") {
        const raw = room.imageUrl.trim();
        if (raw.startsWith("[")) {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length) return parsed;
            } catch {}
        }
        const parts = raw.split("|||").map(s => s.trim()).filter(Boolean);
        if (parts.length) return parts;
    }
    const fallback = FALLBACK_IMAGES[room.roomTypeName] || "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=800&q=80";
    return [fallback];
}

function getRoomImage(room) {
    return getRoomImages(room)[0];
}

function getRoomDescription(room) {
    if (room.description && room.description.trim() !== "") return room.description;
    return "Konforlu, modern tasarımlı, ücretsiz yüksek hızlı Wi-Fi ve klimalı otel odası.";
}