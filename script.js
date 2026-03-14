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

    // Always exit search mode when navigating tabs
    if(document.body.classList.contains('search-mode')) {
        hideSuggestions();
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
let currentCategory = 'all';
let currentSearch = '';
let displayLimit = 20; // စစချင်း ပုံ ၂၀ ပဲပြမယ်

async function fetchData() {
    try {
        const res = await fetch(GALLERY_CSV_URL);
        const csvText = await res.text();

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
    const loadMoreBtn = document.getElementById('load-more-btn');
    if (!container) return;

    // Filter ခလုတ်များ တည်ဆောက်ခြင်း (အရင်အတိုင်းပဲ)
    if (filterContainer && allGalleryData.length > 0 && filterContainer.children.length <= 1) {
        const categories = ['all', ...new Set(allGalleryData.map(i => i.Category).filter(Boolean))];
        filterContainer.innerHTML = categories.map(cat => `
            <button class="filter-btn ${cat === 'all' ? 'active' : ''}" onclick="filterGallery('${cat}')">${cat}</button>
        `).join('');
    }

    // --- ဒီအပိုင်းက အသစ်ပါ ---
    const visibleItems = items.slice(0, displayLimit); // သတ်မှတ်ထားတဲ့ အရေအတွက်ပဲ ဖြတ်ယူမယ်

    if (items.length > displayLimit) {
        loadMoreBtn.style.display = 'block'; // ပြစရာ ကျန်သေးရင် ခလုတ်ပြမယ်
    } else {
        loadMoreBtn.style.display = 'none'; // မကျန်တော့ရင် ခလုတ်ဖျောက်မယ်
    }
    // ----------------------

    container.innerHTML = visibleItems.map((item) => {
        const originalIdx = allGalleryData.findIndex(i => i.ImageURL === item.ImageURL);
        return `
            <div class="gallery-item" onclick="openLightbox(${originalIdx})">
                <div class="skeleton-placeholder"></div>
                <img src="${item.ImageURL}" class="gallery-img" loading="lazy"
                    onload="this.classList.add('loaded'); this.previousElementSibling.style.display='none';">
                <span class="gallery-desc">${item.Description || ''}</span>
                <span class="gallery-price">${item.Price || ''}</span>
            </div>
        `;
    }).join('');
}


// --- Keyword Map ---
const KEYWORD_MAP = [
    { pattern: /blind\s*box/i,   label: 'Blind Box' },
    { pattern: /ဘောပင်/,          label: 'ဘောပင် (Pen)' },
    { pattern: /ခဲတံ/,            label: 'ခဲတံ (Pencil)' },
    { pattern: /စာအုပ်/,           label: 'စာအုပ် (Notebook)' },
    { pattern: /စတစ်ကာ/,          label: 'စတစ်ကာ (Sticker)' },
    { pattern: /တိပ်/,             label: 'တိပ် (Tape)' },
    { pattern: /ဖိုင်/,             label: 'ဖိုင် (File)' },
    { pattern: /ကြက်ခြေခတ်/,      label: 'ကြက်ခြေခတ် (Clip)' },
    { pattern: /ကြေးနီဆိုင်း/,     label: 'ကြေးနီဆိုင်း (Crayon)' },
    { pattern: /ရေဆိုး/,           label: 'ရေဆိုး (Watercolor)' },
    { pattern: /brush/i,           label: 'Brush' },
    { pattern: /marker/i,          label: 'Marker' },
    { pattern: /eraser/i,          label: 'Eraser' },
    { pattern: /ruler/i,           label: 'Ruler' },
    { pattern: /highlighter/i,     label: 'Highlighter' },
    { pattern: /scissors/i,        label: 'Scissors' },
    { pattern: /glue/i,            label: 'Glue' },
    { pattern: /notebook/i,        label: 'Notebook' },
    { pattern: /pen/i,             label: 'Pen' },
    { pattern: /pencil/i,          label: 'Pencil' },
];

function buildDynamicSuggestions() {
    const categories = [...new Set(allGalleryData.map(i => i.Category).filter(Boolean))];
    const keywords = KEYWORD_MAP.filter(({ pattern }) =>
        allGalleryData.some(i => pattern.test(i.Description || ''))
    );
    return { categories, keywords };
}

function shuffleArray(arr) {
    return arr.slice().sort(() => Math.random() - 0.5);
}

// --- FULLSCREEN SHOP UI LOGIC ---
function showSuggestions() {
    const { categories, keywords } = buildDynamicSuggestions();
    const list = document.getElementById('suggestions-list');
    list.innerHTML = '';

    const randomCats = shuffleArray(categories).slice(0, 4);
    randomCats.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = 'suggestion-chip chip-category';
        btn.dataset.type = 'category';
        btn.dataset.value = cat;
        btn.textContent = '📂 ' + cat;
        list.appendChild(btn);
    });

    const catSet = new Set(categories.map(c => c.toLowerCase()));
    const filteredKw = keywords.filter(k => !catSet.has(k.label.split(' (')[0].toLowerCase()));
    shuffleArray(filteredKw).slice(0, 6).forEach(({ label }) => {
        const btn = document.createElement('button');
        btn.className = 'suggestion-chip chip-keyword';
        btn.dataset.type = 'keyword';
        btn.dataset.value = label.split(' (')[0];
        btn.textContent = '🔍 ' + label;
        list.appendChild(btn);
    });

    // MAGIC: Lock the body and enter Fullscreen Search Mode
    document.body.classList.add('search-mode');
    document.getElementById('search-back-btn').style.display = 'flex';
}

function hideSuggestions() {
    // MAGIC: Unlock body and restore original view
    document.body.classList.remove('search-mode');
    document.getElementById('search-back-btn').style.display = 'none';
    document.getElementById('gallery-search').blur();
}

// Back Arrow Button Logic
document.getElementById('search-back-btn').addEventListener('click', function() {
    document.getElementById('gallery-search').value = '';
    currentSearch = '';
    hideSuggestions();
    applyFilters();
});

// --- Advanced Search Execution ---
function executeSearch() {
    const term = document.getElementById('gallery-search').value.trim();
    currentSearch = term;
    hideSuggestions();

    if (!term) {
        currentCategory = 'all';
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.innerText === 'all');
        });
        renderGallery(allGalleryData);
        return;
    }

    const lowerTerm = term.toLowerCase();
    const directMatches = allGalleryData.filter(i =>
        (i.Description || '').toLowerCase().includes(lowerTerm)
    );

    const matchedCategories = new Set(directMatches.map(i => i.Category).filter(Boolean));
    const directURLs = new Set(directMatches.map(i => i.ImageURL));
    const related = allGalleryData.filter(i =>
        !directURLs.has(i.ImageURL) && matchedCategories.has(i.Category)
    );

    renderGallery([...directMatches, ...related]);
}

function applyFilters() {
    let filtered = allGalleryData;
    if (currentCategory !== 'all') {
        filtered = filtered.filter(i => i.Category === currentCategory);
    }
    if (currentSearch) {
        const term = currentSearch.toLowerCase();
        filtered = filtered.filter(i => (i.Description || '').toLowerCase().includes(term));
    }
    renderGallery(filtered);
}

function filterGallery(cat) {
    currentSearch = '';
    document.getElementById('gallery-search').value = '';
    currentCategory = cat;
    applyFilters();
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.innerText === cat);
    });
}

// Delegate clicks for Suggestion Chips
document.getElementById('suggestions-list').addEventListener('mousedown', function(e) { e.preventDefault(); });
document.getElementById('suggestions-list').addEventListener('click', function(e) {
    const chip = e.target.closest('.suggestion-chip');
    if (!chip) return;

    if (chip.dataset.type === 'category') {
        hideSuggestions();
        document.getElementById('gallery-search').value = '';
        filterGallery(chip.dataset.value);
    } else {
        document.getElementById('gallery-search').value = chip.dataset.value;
        executeSearch();
    }
});

// Search Triggers
const gallerySearchInput = document.getElementById('gallery-search');
gallerySearchInput.addEventListener('focus', showSuggestions);

document.getElementById('search-btn').addEventListener('click', executeSearch);

gallerySearchInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        e.preventDefault(); // Prevents default form submit behavior
        executeSearch();
    }
});

// --- Lightbox Logic ---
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
    document.body.style.overflow = '';
}

document.getElementById('lightbox').addEventListener('click', function(e) {
    if (e.target === this) closeLightbox();
});
document.getElementById('lightbox-img').addEventListener('click', function(e) { e.stopPropagation(); });
document.getElementById('lightbox-caption').addEventListener('click', function(e) { e.stopPropagation(); });

// Back to Top button
window.addEventListener('scroll', () => {
    const btt = document.getElementById('backToTop');
    if(btt) btt.classList.toggle('visible', window.scrollY > 300);
});
document.getElementById('backToTop').addEventListener('click', () => window.scrollTo({top:0, behavior:'smooth'}));

// Note: Removed the visualViewport hack completely. 
// Standard CSS position: fixed (via body.search-mode) handles mobile keyboard layout natively and eliminates the cursor misalignment bug.
function loadMore() {
    displayLimit += 20; // ၂၀ စီ ထပ်တိုးပြမယ်
    applyFilters();
}


fetchData();
