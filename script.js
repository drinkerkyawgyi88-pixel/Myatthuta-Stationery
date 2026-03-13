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
let currentCategory = 'all';
let currentSearch = '';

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
    if (!container) return;

    if (filterContainer && allGalleryData.length > 0 && filterContainer.children.length <= 1) {
        const categories = ['all', ...new Set(allGalleryData.map(i => i.Category).filter(Boolean))];
        filterContainer.innerHTML = categories.map(cat => `
            <button class="filter-btn ${cat === 'all' ? 'active' : ''}" onclick="filterGallery('${cat}')">${cat}</button>
        `).join('');
    }

    container.innerHTML = items.map((item) => {
        const originalIdx = allGalleryData.findIndex(i => i.ImageURL === item.ImageURL);
        return `
            <div class="gallery-item" onclick="openLightbox(${originalIdx})">
                <div class="skeleton-placeholder"></div>
                <img src="${item.ImageURL}" class="gallery-img" loading="lazy"
                    onload="this.classList.add('loaded'); this.previousElementSibling.style.display='none';"
                    onerror="this.classList.add('loaded'); this.previousElementSibling.style.display='none';">
                <span class="gallery-desc">${item.Description || ''}</span>
                <span class="gallery-price">${item.Price || ''}</span>
            </div>
        `;
    }).join('');
}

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

    // 1. Direct matches: description contains search term
    const directMatches = allGalleryData.filter(i =>
        (i.Description || '').toLowerCase().includes(lowerTerm)
    );

    // 2. Categories that have direct matches
    const matchedCategories = new Set(directMatches.map(i => i.Category).filter(Boolean));

    // 3. Related items: same category but not already a direct match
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

// --- Suggestions Panel Logic ---
function showSuggestions() {
    document.getElementById('search-suggestions').classList.add('visible');
    document.getElementById('filter-container').style.display = 'none';
    document.getElementById('gallery-container').style.display = 'none';
}

function hideSuggestions() {
    document.getElementById('search-suggestions').classList.remove('visible');
    document.getElementById('filter-container').style.display = '';
    document.getElementById('gallery-container').style.display = '';
}

function selectSuggestion(keyword) {
    document.getElementById('gallery-search').value = keyword;
    executeSearch();
    document.getElementById('gallery-search').blur();
}

// Wire up suggestion chips via delegation (prevents blur-before-click on desktop)
document.getElementById('suggestions-list').addEventListener('mousedown', function(e) {
    e.preventDefault(); // keep focus on input so blur doesn't fire before click
});
document.getElementById('suggestions-list').addEventListener('click', function(e) {
    const chip = e.target.closest('.suggestion-chip');
    if (!chip) return;
    selectSuggestion(chip.dataset.keyword);
});

// Search input events
const gallerySearchInput = document.getElementById('gallery-search');
gallerySearchInput.addEventListener('focus', showSuggestions);
gallerySearchInput.addEventListener('blur', function() {
    // Small delay so a chip click can fire first
    setTimeout(hideSuggestions, 150);
});

// Search button
document.getElementById('search-btn').addEventListener('click', function() {
    gallerySearchInput.blur();
    executeSearch();
});

// Allow pressing Enter to search
gallerySearchInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        this.blur();
        executeSearch();
    }
});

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

// --- Visual Viewport: keep sticky controls aligned when mobile keyboard opens ---
(function() {
    const galleryControls = document.getElementById('gallery-section') &&
        document.querySelector('.gallery-controls');

    function syncStickyToViewport() {
        const el = document.querySelector('.gallery-controls');
        if (!el) return;
        const vv = window.visualViewport;
        if (vv) {
            el.style.top = vv.offsetTop + 'px';
        }
    }

    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', syncStickyToViewport);
        window.visualViewport.addEventListener('scroll', syncStickyToViewport);
    }

    // Prevent page jump on search input focus by scrolling the controls into view
    const searchInput = document.getElementById('gallery-search');
    if (searchInput) {
        searchInput.addEventListener('focus', function() {
            setTimeout(() => {
                const el = document.querySelector('.gallery-controls');
                if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
                syncStickyToViewport();
            }, 300);
        });
        searchInput.addEventListener('blur', function() {
            const el = document.querySelector('.gallery-controls');
            if (el) el.style.top = '0px';
        });
    }
})();

// Start fetching
fetchData();