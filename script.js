// --- (၁) Section Navigation Logic ---
function showSection(sectionId, element) {
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.style.display = 'none';
    });

    const target = document.getElementById(sectionId + '-section');
    if (target) {
        target.style.display = (sectionId === 'contacts') ? 'flex' : 'block';
        if(sectionId === 'contacts') target.style.flexDirection = 'column';
    }

    if (element) {
        document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
        element.classList.add('active');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// --- (၂) Theme Mode Logic ---
const themeToggleNav = document.getElementById('themeToggleNav');
const themeIconNav = document.getElementById('themeIconNav');

function updateThemeUI(isDark) {
    if (isDark) {
        document.body.classList.add('dark-mode');
        themeIconNav.innerText = '🌙';
    } else {
        document.body.classList.remove('dark-mode');
        themeIconNav.innerText = '☀️';
    }
}

const savedTheme = localStorage.getItem('theme');
updateThemeUI(savedTheme === 'dark');

themeToggleNav.addEventListener('click', () => {
    const isDark = !document.body.classList.contains('dark-mode');
    updateThemeUI(isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

// --- (၃) Data Fetching ---
const SHEET_ID = '1usiuwRM3u6dth_Vm0tmi-2RYloTFSgsXcOIlDjRLjHA';
const GALLERY_CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=1774151136`;
const ANNOUNCEMENT_CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent('ကြေငြာချက်')}`;

let allGalleryData = [];

async function fetchData() {
    try {
        const res = await fetch(GALLERY_CSV_URL);
        const csvText = await res.text();

        // PapaParse သုံးပြီး CSV ကို ပိုတိကျအောင် ဖတ်မည်
        Papa.parse(csvText, {
            header: true,
            skipEmptyLines: true,
            complete: function(results) {
                allGalleryData = results.data.filter(item => item.ImageURL).reverse();
                renderGallery(allGalleryData);
            }
        });
    } catch (e) { 
        console.error("Gallery Fetch Error:", e); 
    }
    fetchAnnouncement();
}

async function fetchAnnouncement() {
    try {
        const res = await fetch(ANNOUNCEMENT_CSV_URL);
        const text = await res.text();
        const parsed = Papa.parse(text, {header: true});
        if(parsed.data.length > 0) {
            document.getElementById('announcement-text').textContent = Object.values(parsed.data[0])[0];
        }
    } catch (e) { console.error("Announcement Error:", e); }
}

function renderGallery(items) {
    const container = document.getElementById('gallery-container');
    const filterContainer = document.getElementById('filter-container');
    if (!container) return;

    if (filterContainer && allGalleryData.length > 0 && filterContainer.children.length <= 1) {
        const categories = ['all', ...new Set(allGalleryData.map(i => i.Category).filter(Boolean))];
        filterContainer.innerHTML = categories.map(cat => `
            <button class="filter-btn ${cat === 'all' ? 'active' : ''}" onclick="filterGallery('${cat}')">${cat}</button>
        `).join('');
    }

    container.innerHTML = items.map((item) => {
        // Lightbox အတွက် မူရင်း index ကို ရှာရန်
        const originalIdx = allGalleryData.findIndex(i => i.ImageURL === item.ImageURL);
        return `
            <div class="gallery-item" onclick="openLightbox(${originalIdx})">
                <img src="${item.ImageURL}" class="gallery-img" loading="lazy">
                <span class="gallery-desc">${item.Description || ''}</span>
                <span class="gallery-price">${item.Price || ''}</span>
            </div>
        `;
    }).join('');
}

function filterGallery(cat) {
    const filtered = cat === 'all' ? allGalleryData : allGalleryData.filter(i => i.Category === cat);
    renderGallery(filtered);
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.innerText === cat);
    });
}

function openLightbox(idx) {
    const item = allGalleryData[idx];
    if (item) {
        document.getElementById('lightbox-img').src = item.ImageURL;
        document.getElementById('lightbox-caption').innerText = `${item.Description || ''} ${item.Price || ''}`;
        document.getElementById('lightbox').classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeLightbox() {
    document.getElementById('lightbox').classList.remove('active');
    document.body.style.overflow = 'auto';
}

document.getElementById('lightbox').addEventListener('click', function(e) {
    if (e.target === this) {
        closeLightbox();
    }
});

document.getElementById('lightbox-img').addEventListener('click', function(e) {
    e.stopPropagation();
});

document.getElementById('lightbox-caption').addEventListener('click', function(e) {
    e.stopPropagation();
});

window.addEventListener('scroll', () => {
    const btt = document.getElementById('backToTop');
    if(btt) btt.classList.toggle('visible', window.scrollY > 300);
});

document.getElementById('backToTop').addEventListener('click', () => window.scrollTo({top:0, behavior:'smooth'}));

// Start fetching
fetchData();