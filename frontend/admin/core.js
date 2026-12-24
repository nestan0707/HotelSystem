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
let editRoomId = null;
let editRoomImages = [];
let roomMaintenanceBlocks = [];
let ctxTargetRoomId = null;
let ctxTargetDate = null;
let guestsPage = 1;
let resPage = 1;
let paymentsPage = 1;
const TABLE_PAGE_SIZE = 30;
const CALENDAR_PAGE_SIZE = 10;
const adminSlideIndex = {};

document.addEventListener("DOMContentLoaded", () => {
    const rawUser = localStorage.getItem("hotel_admin_user") || sessionStorage.getItem("hotel_admin_user");
    if (!rawUser) {
        window.location.href = "../index.html";
        return;
    }

    const user = JSON.parse(rawUser);
    const label = document.getElementById("admin-user-label");
    if (label) label.textContent = `Hoş geldin, ${user.username}`;

    try {
        const savedLogs = localStorage.getItem("hillfort_session_logs");
        if (savedLogs) localSessionLogs = JSON.parse(savedLogs);
    } catch {}

    loadMaintenanceBlocks();

    document.addEventListener("click", () => {
        const menu = document.getElementById("calendar-context-menu");
        if (menu) menu.classList.add("hidden");
    });

    const logoutBtn = document.getElementById("btn-logout-admin");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("hotel_admin_user");
            sessionStorage.removeItem("hotel_admin_user");
            localStorage.removeItem("hotel_jwt_token");
            sessionStorage.removeItem("hotel_jwt_token");
            window.location.href = "../index.html";
        });
    }

    const bind = (id, ev, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener(ev, fn);
    };

    bind("new-room-files", "change", handleNewRoomFilesPreview);
    bind("create-room-form", "submit", handleCreateRoom);
    bind("season-price-form", "submit", handleCreateSeasonPrice);
    bind("admin-guest-form", "submit", handleCreateGuest);
    bind("guest-search-input", "input", () => { guestsPage = 1; renderGuestsSection(); });
    bind("admin-res-form", "submit", handleCreateReservation);
    bind("payment-form", "submit", handlePayment);
    bind("pay-stay-select", "change", handlePayStayChange);

    loadAllAdminData();
});

function paginateList(list, page) {
    const totalPages = Math.max(1, Math.ceil(list.length / TABLE_PAGE_SIZE));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * TABLE_PAGE_SIZE;
    return { items: list.slice(start, start + TABLE_PAGE_SIZE), page: safePage, totalPages };
}

function renderPaginationControls(anchorEl, containerId, page, totalPages, onPageFnName) {
    if (!anchorEl) return;
    let bar = document.getElementById(containerId);
    if (!bar) {
        bar = document.createElement("div");
        bar.id = containerId;
        const table = anchorEl.closest("table");
        if (table && table.parentNode) table.parentNode.insertBefore(bar, table.nextSibling);
    }
    if (totalPages <= 1) {
        bar.innerHTML = "";
        return;
    }
    bar.innerHTML = `
        <div style="display:flex; justify-content:flex-end; align-items:center; gap:8px; margin-top:12px;">
            <button type="button" class="btn outline-dark sm" ${page <= 1 ? "disabled" : ""} onclick="${onPageFnName}(${page - 1})">◀ Önceki</button>
            <span class="muted-text" style="font-size:0.85rem;">Sayfa ${page} /${totalPages}</span>
            <button type="button" class="btn outline-dark sm" ${page >= totalPages ? "disabled" : ""} onclick="${onPageFnName}(${page + 1})">Sonraki ▶</button>
        </div>
    `;
}

function addDaysToDateKey(dateKey, days) {
    const d = new Date(`${dateKey}T00:00:00`);
    d.setDate(d.getDate() + days);
    return formatDateKey(d);
}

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
    return `${y}-${m}-${d}`; }  function recordClientLog(tableName, actionType, detail) { localSessionLogs.unshift({ id: `Y-${localSessionLogs.length + 1}`,
        tableName,
        actionType,
        detail,
        createdAt: formatTurkeyTime(new Date())
    });
    try {
        localStorage.setItem("hillfort_session_logs", JSON.stringify(localSessionLogs.slice(0, 50)));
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
        if (document.getElementById("stat-total-rooms")) updateOccupancyMetrics();
        if (document.getElementById("admin-guests-tbody")) renderGuestsSection();
        if (document.getElementById("admin-res-tbody")) renderReservationsSection();
        if (document.getElementById("room-calendar-container")) renderRoomCalendar();
        if (document.getElementById("admin-seasons-tbody")) await loadSeasonalPrices();
        if (document.getElementById("admin-logs-tbody")) await loadActionLogs();

        if (badge) {
            badge.textContent = "API Bağlı";
            badge.className = "status-badge online";
        }
    } catch (err) {
        if (badge) {
            badge.textContent = "API Bağlantı Hatası";
            badge.className = "status-badge offline";
        }
        console.error(err);
    }
}

function getReservationDisplayStatus(r) {
    if (!r) return "-";
    if (r.status === "iptal") return "İptal";
    const stay = typeof adminStays !== "undefined"
        ? adminStays.find(s => Number(s.reservationId) === Number(r.id))
        : null;
    if (stay && (stay.actualCheckOut || stay.status === "cikis_yapildi")) return "Çıkış Yapıldı";
    if (stay && !stay.actualCheckOut) return "Giriş Yapıldı";
    return "Rezerve";
}

function formatStatus(status) {
    const map = {
        beklemede: "Rezerve",
        onayli: "Rezerve",
        onaylandi: "Rezerve",
        giris_yapildi: "Giriş Yapıldı",
        cikis_yapildi: "Çıkış Yapıldı",
        tamamlandi: "Giriş Yapıldı",
        iptal: "İptal"
    };
    return map[status] || status;
}