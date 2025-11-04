document.addEventListener('DOMContentLoaded', () => {

    // --- 1. State Aplikasi & Elemen DOM Utama ---
    let db = {
        photos: [],
        albums: []
    };
    let currentView = 'photos'; // 'photos', 'albums', 'favorites', atau albumId
    let currentPhotoId = null;
    
    // State untuk Mode Pilihan
    let isSelectionMode = false;
    let selectedPhotoIds = new Set();

    // DOM Umum
    const darkModeToggle = document.getElementById('dark-mode-toggle');
    const darkModeToggleMobile = document.getElementById('dark-mode-toggle-mobile');
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const sidebar = document.getElementById('sidebar');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    const navLinks = document.querySelectorAll('.nav-link');
    const contentGrid = document.getElementById('gallery-container');
    const contentTitle = document.getElementById('content-title');

    // DOM Lightbox
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const closeLightboxBtn = document.getElementById('close-btn');
    const favoriteBtn = document.getElementById('favorite-btn');
    const addToAlbumBtn = document.getElementById('add-to-album-btn');
    const deleteBtn = document.getElementById('delete-btn');

    // DOM Modal Album
    const albumModal = document.getElementById('album-modal');
    const albumModalTitle = document.getElementById('album-modal-title');
    const closeAlbumModalBtn = document.querySelector('[data-modal-id="album-modal"]');
    const albumList = document.getElementById('album-list');
    const createAlbumBtn = document.getElementById('create-album-btn');
    const newAlbumNameInput = document.getElementById('new-album-name');
    
    // DOM Tambah Foto & Hapus Album
    const addPhotoBtn = document.getElementById('add-photo-btn');
    const addPhotoModal = document.getElementById('add-photo-modal');
    const closeAddPhotoModalBtn = document.querySelector('[data-modal-id="add-photo-modal"]');
    const submitPhotoBtn = document.getElementById('submit-photo-btn');
    const photoUrlInput = document.getElementById('photo-url-input');
    const photoAltInput = document.getElementById('photo-alt-input');
    const deleteAlbumBtn = document.getElementById('delete-album-btn');

    // DOM Mode Pilihan
    const selectBtn = document.getElementById('select-btn');
    const selectionBar = document.getElementById('selection-bar');
    const closeSelectModeBtn = document.getElementById('close-select-mode-btn');
    const selectionCountEl = document.getElementById('selection-count');
    const addToAlbumSelectionBtn = document.getElementById('add-to-album-selection-btn');


    // --- 2. Inisialisasi & Data ---
    function init() {
        loadData();
        loadDarkModePreference();
        setupEventListeners();
        renderApp();
    }
    
    // Memuat data dari LocalStorage atau buat Mock Data
    function loadData() {
        try {
            const storedDB = localStorage.getItem('photoAppDB');
            if (storedDB) {
                db = JSON.parse(storedDB);
            } else if (db.photos.length === 0) { // Hanya buat mock jika DB benar-benar kosong
                createMockData();
                saveData();
            }
        } catch (error) {
            console.error("Gagal memuat data:", error);
            // Tetap lanjut dengan mock data jika localStorage gagal
            if (db.photos.length === 0) createMockData();
        }
    }
    
    // Menyimpan data ke LocalStorage
    function saveData() {
        try {
            localStorage.setItem('photoAppDB', JSON.stringify(db));
        } catch (error) {
            console.error("Gagal menyimpan data:", error);
        }
    }

    // Buat data palsu (foto dummy)
    function createMockData() {
        db.photos = [
            { id: 1, src: 'https://source.unsplash.com/random/500x500?nature,1', alt: 'Alam 1', date: Date.now(), favorite: false, albumId: null },
            { id: 2, src: 'https://source.unsplash.com/random/500x500?city,1', alt: 'Kota 1', date: Date.now() - 10000, favorite: true, albumId: 'album1' },
            { id: 3, src: 'https://source.unsplash.com/random/500x500?tech,1', alt: 'Teknologi 1', date: Date.now() - 20000, favorite: false, albumId: null },
            { id: 4, src: 'https://source.unsplash.com/random/500x500?animal,1', alt: 'Hewan 1', date: Date.now() - 30000, favorite: false, albumId: null },
            { id: 5, src: 'https://source.unsplash.com/random/500x500?food,1', alt: 'Makanan 1', date: Date.now() - 40000, favorite: false, albumId: 'album2' },
            { id: 6, src: 'https://source.unsplash.com/random/500x500?nature,2', alt: 'Alam 2', date: Date.now() - 50000, favorite: false, albumId: 'album1' }
        ];
        db.albums = [
            { id: 'album1', name: 'Liburan' },
            { id: 'album2', name: 'Makanan' },
        ];
    }

    // --- 3. Logika Render Utama ---
    // Fungsi render utama, dipanggil saat tampilan berubah
    function renderApp() {
        contentGrid.innerHTML = ''; // Kosongkan grid
        closeSelectMode(); // Selalu reset mode pilihan saat ganti view
        
        // Update link sidebar
        navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.view === currentView);
        });
        
        // Hapus highlight album (jika ada)
        document.querySelectorAll('.album-nav-link').forEach(link => {
            link.classList.toggle('active', link.dataset.albumId === currentView);
        });
        
        // Logika Tampilkan/Sembunyikan Tombol Hapus Album
        const isAlbumView = !['photos', 'albums', 'favorites'].includes(currentView);
        deleteAlbumBtn.style.display = isAlbumView ? 'block' : 'none';
        // Tampilkan tombol "Pilih" hanya jika ada foto (bukan di view 'Albums')
        selectBtn.style.display = (currentView !== 'albums') ? 'block' : 'none';

        // Tentukan apa yang akan di-render
        if (currentView === 'photos') {
            contentTitle.textContent = 'Foto';
            renderPhotos(db.photos);
        } else if (currentView === 'albums') {
            contentTitle.textContent = 'Album';
            renderAlbums();
        } else if (currentView === 'favorites') {
            contentTitle.textContent = 'Favorit';
            renderPhotos(db.photos.filter(p => p.favorite));
        } else {
            // Tampilan di dalam album
            const album = db.albums.find(a => a.id === currentView);
            if (album) {
                contentTitle.textContent = album.name;
                renderPhotos(db.photos.filter(p => p.albumId === currentView));
            } else {
                // Jika album dihapus/tidak ditemukan, kembali ke 'albums'
                currentView = 'albums';
                renderApp();
            }
        }
    }

    // Render grid foto
    function renderPhotos(photoArray) {
        if (photoArray.length === 0) {
            contentGrid.innerHTML = '<p style="color: var(--text-light);">Tidak ada foto untuk ditampilkan.</p>';
            selectBtn.style.display = 'none'; // Sembunyikan 'Pilih' jika tidak ada foto
            return;
        }
        
        photoArray.sort((a, b) => b.date - a.date); // Urutkan terbaru di atas
        photoArray.forEach(photo => {
            const item = document.createElement('div');
            item.className = 'gallery-item';
            item.innerHTML = `<img src="${photo.src}" alt="${photo.alt}">`;
            
            // Cek apakah item ini ada di Set pilihan
            if (selectedPhotoIds.has(photo.id)) {
                item.classList.add('selected');
            }
            
            // Logika klik yang bercabang
            item.addEventListener('click', () => {
                if (isSelectionMode) {
                    togglePhotoSelection(photo, item);
                } else {
                    openLightbox(photo);
                }
            });
            contentGrid.appendChild(item);
        });
    }
    
    // Render grid album
    function renderAlbums() {
        renderAlbumLinksInSidebar(); // Selalu update sidebar
        if (db.albums.length === 0) {
            contentGrid.innerHTML = '<p style="color: var(--text-light);">Belum ada album dibuat.</p>';
            return;
        }
        
        db.albums.forEach(album => {
            const photosInAlbum = db.photos.filter(p => p.albumId === album.id);
            // Ambil foto pertama sebagai cover, atau gunakan placeholder
            const coverSrc = photosInAlbum.length > 0 ? photosInAlbum[0].src : 'https://source.unsplash.com/random/500x500?abstract';
            const item = document.createElement('div');
            item.className = 'album-item';
            item.innerHTML = `
                <img src="${coverSrc}" alt="${album.name}">
                <div class="album-info">
                    <h3>${album.name}</h3>
                    <p>${photosInAlbum.length} items</p>
                </div>
            `;
            item.addEventListener('click', () => {
                currentView = album.id;
                renderApp();
            });
            contentGrid.appendChild(item);
        });
    }

    // Render link album di sidebar (dinamis)
    function renderAlbumLinksInSidebar() {
        // Hapus link album lama
        document.querySelectorAll('.album-nav-link').forEach(link => link.remove());
        
        // Tambahkan link album baru
        const favoritesLink = document.querySelector('.nav-link[data-view="favorites"]');
        db.albums.forEach(album => {
            const li = document.createElement('li');
            li.innerHTML = `<a href="#" class="nav-link album-nav-link" data-album-id="${album.id}">
                              <i class="far fa-folder"></i> ${album.name}
                            </a>`;
            li.querySelector('a').addEventListener('click', (e) => {
                e.preventDefault();
                currentView = album.id;
                renderApp();
                closeSidebar();
            });
            // Masukkan setelah link 'Favorites'
            favoritesLink.parentElement.insertAdjacentElement('afterend', li);
        });
    }

    // --- 4. Logika Lightbox ---
    function openLightbox(photo) {
        currentPhotoId = photo.id;
        lightboxImg.src = photo.src;
        // Update status tombol favorit
        favoriteBtn.classList.toggle('active', photo.favorite);
        favoriteBtn.innerHTML = photo.favorite ? '<i class="fas fa-star"></i>' : '<i class="far fa-star"></i>';
        
        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden'; // Stop body scrolling
    }
    function closeLightbox() {
        lightbox.classList.remove('active');
        document.body.style.overflow = 'auto';
        currentPhotoId = null;
    }
    function toggleFavorite() {
        const photo = db.photos.find(p => p.id === currentPhotoId);
        if (photo) {
            photo.favorite = !photo.favorite;
            saveData();
            // Update UI tombol
            favoriteBtn.classList.toggle('active', photo.favorite);
            favoriteBtn.innerHTML = photo.favorite ? '<i class="fas fa-star"></i>' : '<i class="far fa-star"></i>';
            
            // Jika sedang di view 'favorites', render ulang
            if (currentView === 'favorites') renderApp();
        }
    }
    function deletePhoto() {
        if (confirm('Apakah Anda yakin ingin menghapus foto ini secara permanen?')) {
            db.photos = db.photos.filter(p => p.id !== currentPhotoId);
            saveData();
            closeLightbox();
            renderApp(); // Render ulang tampilan saat ini
        }
    }

    // --- 5. Logika Modal Album ---
    function openAlbumModal() {
        albumList.innerHTML = ''; // Kosongkan list
        
        // Tampilkan daftar album yang ada
        db.albums.forEach(album => {
            const item = document.createElement('div');
            item.className = 'album-list-item';
            item.textContent = album.name;
            item.addEventListener('click', () => addPhotoToAlbum(album.id));
            albumList.appendChild(item);
        });
        
        // Sesuaikan judul modal
        if (isSelectionMode) {
            albumModalTitle.textContent = `Tambahkan ${selectedPhotoIds.size} foto ke Album`;
        } else {
            albumModalTitle.textContent = 'Tambahkan ke Album';
        }
        
        albumModal.classList.add('active');
    }
    function closeAlbumModal() {
        albumModal.classList.remove('active');
        newAlbumNameInput.value = ''; // Kosongkan input
    }
    
    // Tambahkan foto ke album (bisa 1 atau banyak)
    function addPhotoToAlbum(albumId) {
        if (isSelectionMode) {
            // Jika dari mode pilihan, tambahkan semua foto yang dipilih
            selectedPhotoIds.forEach(photoId => {
                const photo = db.photos.find(p => p.id === photoId);
                if (photo) photo.albumId = albumId;
            });
        } else if (currentPhotoId) {
            // Jika dari lightbox, tambahkan 1 foto
            const photo = db.photos.find(p => p.id === currentPhotoId);
            if (photo) photo.albumId = albumId;
        }
        
        saveData();
        closeAlbumModal();
        if (currentPhotoId) closeLightbox();
        if (isSelectionMode) closeSelectMode();
        
        // Render ulang jika kita di view 'Albums' atau view 'Photos'
        if (currentView === 'albums' || currentView === 'photos') renderApp(); 
    }
    
    // Buat album baru dari modal
    function createAlbum() {
        const name = newAlbumNameInput.value.trim();
        if (name) {
            const newAlbum = { id: 'album' + Date.now(), name: name };
            db.albums.push(newAlbum);
            saveData();
            addPhotoToAlbum(newAlbum.id); // Panggil fungsi yang sudah dimodifikasi
            renderAlbumLinksInSidebar(); // Perbarui sidebar
        }
    }

    // --- 6. Logika Tambah Foto & Hapus Album ---
    function openAddPhotoModal() {
        addPhotoModal.classList.add('active');
    }
    function closeAddPhotoModal() {
        addPhotoModal.classList.remove('active');
        photoUrlInput.value = '';
        photoAltInput.value = '';
    }
    function submitNewPhoto() {
        const url = photoUrlInput.value.trim();
        const alt = photoAltInput.value.trim() || 'Gambar baru';
        
        if (!url) { alert('URL Gambar tidak boleh kosong.'); return; }
        
        const newPhoto = {
            id: Date.now(), src: url, alt: alt, date: Date.now(),
            favorite: false, albumId: null
        };
        db.photos.push(newPhoto);
        saveData();
        closeAddPhotoModal();
        currentView = 'photos';
        renderApp();
    }
    
    function deleteAlbum() {
        const album = db.albums.find(a => a.id === currentView);
        if (!album) return;
        
        if (confirm(`Hapus album "${album.name}"?\nFoto di dalamnya TIDAK akan dihapus, hanya dikembalikan ke galeri utama.`)) {
            // 1. Hapus albumId dari semua foto di dalamnya
            db.photos.forEach(photo => {
                if (photo.albumId === currentView) photo.albumId = null;
            });
            // 2. Hapus album dari db
            db.albums = db.albums.filter(a => a.id !== currentView);
            saveData();
            // 3. Kembali ke tampilan 'Albums' dan render ulang
            currentView = 'albums';
            renderApp();
        }
    }

    // --- 7. Logika Mode Pilihan (Select Mode) ---
    function toggleSelectMode() {
        isSelectionMode = true;
        document.body.classList.add('selection-mode');
        updateSelectionBar();
        renderApp(); // Render ulang untuk mengubah event listener klik
    }
    function closeSelectMode() {
        isSelectionMode = false;
        document.body.classList.remove('selection-mode');
        selectedPhotoIds.clear();
        renderApp(); // Render ulang untuk menghapus centang
    }
    function togglePhotoSelection(photo, item) {
        if (selectedPhotoIds.has(photo.id)) {
            selectedPhotoIds.delete(photo.id);
            item.classList.remove('selected');
        } else {
            selectedPhotoIds.add(photo.id);
            item.classList.add('selected');
        }
        updateSelectionBar();
    }
    function updateSelectionBar() {
        const count = selectedPhotoIds.size;
        selectionCountEl.textContent = `${count} dipilih`;
        addToAlbumSelectionBtn.disabled = count === 0;
    }

    // --- 8. Logika UI (Dark Mode & Sidebar) ---
    function toggleSidebar() { document.body.classList.toggle('sidebar-open'); }
    function closeSidebar() { document.body.classList.remove('sidebar-open'); }

    function toggleDarkMode() {
        document.body.classList.toggle('dark-mode');
        try {
            localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
        } catch (e) { console.error("Gagal simpan dark mode:", e); }
        updateDarkModeIcon();
    }
    
    function loadDarkModePreference() {
        try {
            const isDarkMode = localStorage.getItem('darkMode') === 'true';
            if (isDarkMode) document.body.classList.add('dark-mode');
        } catch (e) { console.error("Gagal muat dark mode:", e); }
        updateDarkModeIcon();
    }

    function updateDarkModeIcon() {
        const isDark = document.body.classList.contains('dark-mode');
        const iconClass = isDark ? 'fa-sun' : 'fa-moon';
        darkModeToggle.innerHTML = `<i class="fas ${iconClass}"></i>`;
        darkModeToggleMobile.innerHTML = `<i class="fas ${iconClass}"></i>`;
    }

    // --- 9. Event Listeners ---
    function setupEventListeners() {
        // Logika try...catch untuk memastikan DOM ada
        try {
            darkModeToggle.addEventListener('click', toggleDarkMode);
            darkModeToggleMobile.addEventListener('click', toggleDarkMode);
            hamburgerBtn.addEventListener('click', toggleSidebar);
            sidebarOverlay.addEventListener('click', closeSidebar);
            
            navLinks.forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    currentView = e.currentTarget.dataset.view;
                    renderApp();
                    closeSidebar();
                });
            });
            
            // Lightbox
            closeLightboxBtn.addEventListener('click', closeLightbox);
            favoriteBtn.addEventListener('click', toggleFavorite);
            deleteBtn.addEventListener('click', deletePhoto);
            addToAlbumBtn.addEventListener('click', openAlbumModal); // Tombol + di lightbox
            
            // Modal Album
            createAlbumBtn.addEventListener('click', createAlbum);
            closeAlbumModalBtn.addEventListener('click', closeAlbumModal);
            albumModal.addEventListener('click', (e) => {
                if (e.target === albumModal) closeAlbumModal();
            });
            
            // Tambah Foto & Hapus Album
            addPhotoBtn.addEventListener('click', openAddPhotoModal);
            deleteAlbumBtn.addEventListener('click', deleteAlbum);
            submitPhotoBtn.addEventListener('click', submitNewPhoto);
            closeAddPhotoModalBtn.addEventListener('click', closeAddPhotoModal);
            addPhotoModal.addEventListener('click', (e) => {
                if (e.target === addPhotoModal) closeAddPhotoModal();
            });

            // Mode Pilihan
            selectBtn.addEventListener('click', toggleSelectMode);
            closeSelectModeBtn.addEventListener('click', closeSelectMode);
            addToAlbumSelectionBtn.addEventListener('click', openAlbumModal); // Tombol + di bar

        } catch (error) {
            console.error("Gagal memasang event listener:", error);
            // Ini akan memberi tahu Anda jika ada elemen HTML yang hilang/salah ketik
        }
    }

    // --- 10. Jalankan Aplikasi ---
    init();
});