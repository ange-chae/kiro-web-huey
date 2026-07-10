/**
 * Huey Creative Workspace - Application Logic
 * Pure frontend app using localStorage and IndexedDB for persistence.
 */

// ============================================================
// StorageManager - handles localStorage and IndexedDB operations
// ============================================================
class StorageManager {
    constructor() {
        this.DB_NAME = 'huey-images';
        this.STORE_NAME = 'blobs';
        this.DB_VERSION = 1;
        this.db = null;
        this._pendingSaves = new Map(); // per-key: { timer, value }
        this._saveDelay = 30; // debounce delay in ms (under 50ms target)
    }

    async init() {
        await this._openDB();
        this._checkStorageQuota();
        await this.reconcileOrphanedBlobs();
    }

    _openDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(this.STORE_NAME)) {
                    db.createObjectStore(this.STORE_NAME, { keyPath: 'id' });
                }
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve();
            };

            request.onerror = (event) => {
                console.error('IndexedDB open error:', event.target.error);
                reject(event.target.error);
            };
        });
    }

    // localStorage helpers
    saveToLocal(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            console.error('localStorage save error:', e);
            this._showStorageWarning();
        }
    }

    loadFromLocal(key, defaultValue = null) {
        try {
            const raw = localStorage.getItem(key);
            return raw !== null ? JSON.parse(raw) : defaultValue;
        } catch (e) {
            console.error('localStorage load error:', e);
            return defaultValue;
        }
    }

    removeFromLocal(key) {
        localStorage.removeItem(key);
    }

    // Debounced save helper (per-key timers to avoid clobbering concurrent saves)
    debouncedSave(key, value) {
        const existing = this._pendingSaves.get(key);
        if (existing && existing.timer) {
            clearTimeout(existing.timer);
        }
        const timer = setTimeout(() => {
            this.saveToLocal(key, value);
            this._pendingSaves.delete(key);
        }, this._saveDelay);
        this._pendingSaves.set(key, { timer, value });
    }

    // Flush all pending debounced saves synchronously (for beforeunload)
    flushPendingSave() {
        for (const [key, entry] of this._pendingSaves) {
            if (entry.timer) {
                clearTimeout(entry.timer);
            }
            this.saveToLocal(key, entry.value);
        }
        this._pendingSaves.clear();
    }

    // IndexedDB image operations
    async saveImage(id, dataUrl) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('IndexedDB not initialized'));
                return;
            }
            const tx = this.db.transaction(this.STORE_NAME, 'readwrite');
            const store = tx.objectStore(this.STORE_NAME);
            const request = store.put({ id: id, data: dataUrl });

            request.onsuccess = () => {
                // Check storage quota after each image save
                this._checkStorageQuota();
                resolve();
            };
            request.onerror = (event) => {
                console.error('IndexedDB save error:', event.target.error);
                this._showStorageWarning();
                reject(event.target.error);
            };
        });
    }

    async loadImage(id) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('IndexedDB not initialized'));
                return;
            }
            const tx = this.db.transaction(this.STORE_NAME, 'readonly');
            const store = tx.objectStore(this.STORE_NAME);
            const request = store.get(id);

            request.onsuccess = (event) => {
                const result = event.target.result;
                resolve(result ? result.data : null);
            };
            request.onerror = (event) => reject(event.target.error);
        });
    }

    async deleteImage(id) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('IndexedDB not initialized'));
                return;
            }
            const tx = this.db.transaction(this.STORE_NAME, 'readwrite');
            const store = tx.objectStore(this.STORE_NAME);
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = (event) => reject(event.target.error);
        });
    }

    async getAllImages() {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('IndexedDB not initialized'));
                return;
            }
            const tx = this.db.transaction(this.STORE_NAME, 'readonly');
            const store = tx.objectStore(this.STORE_NAME);
            const request = store.getAll();

            request.onsuccess = (event) => resolve(event.target.result || []);
            request.onerror = (event) => reject(event.target.error);
        });
    }

    // Get all IndexedDB blob keys
    async getAllBlobIds() {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('IndexedDB not initialized'));
                return;
            }
            const tx = this.db.transaction(this.STORE_NAME, 'readonly');
            const store = tx.objectStore(this.STORE_NAME);
            const request = store.getAllKeys();

            request.onsuccess = (event) => resolve(event.target.result || []);
            request.onerror = (event) => reject(event.target.error);
        });
    }

    // Remove orphaned blobs that have no matching metadata in localStorage.
    // NOTE: This runs during init() before MoodboardManager._loadItems(). The assumption
    // is that _loadItems() only reads (never writes back a filtered list) at load time,
    // so no ordering race exists between reconciliation and item loading.
    async reconcileOrphanedBlobs() {
        try {
            const blobIds = await this.getAllBlobIds();
            const items = this.loadFromLocal('huey-moodboard-items', []);
            const metadataIds = new Set(items.filter(i => i.imageId).map(i => i.imageId));

            for (const blobId of blobIds) {
                if (!metadataIds.has(blobId)) {
                    await this.deleteImage(blobId);
                }
            }
        } catch (e) {
            console.error('Blob reconciliation error:', e);
        }
    }

    // Storage quota check
    async _checkStorageQuota() {
        if (navigator.storage && navigator.storage.estimate) {
            try {
                const estimate = await navigator.storage.estimate();
                const usagePercent = (estimate.usage / estimate.quota) * 100;
                if (usagePercent > 80) {
                    this._showStorageWarning();
                }
            } catch (e) {
                // Silently fail - quota API not supported
            }
        }
    }

    _showStorageWarning() {
        const warning = document.getElementById('storage-warning');
        if (warning) {
            warning.classList.remove('d-none');
            warning.classList.add('show');
        }
    }
}

// ============================================================
// ViewManager - handles toggling between views
// ============================================================
class ViewManager {
    constructor(storageManager) {
        this.storage = storageManager;
        this.container = document.querySelector('.workspace-container');
        this.buttons = document.querySelectorAll('.view-toggle');
        this.currentView = 'dual';
    }

    init() {
        // Restore saved view preference
        const savedView = this.storage.loadFromLocal('huey-view', 'dual');
        this.setView(savedView);

        // Bind toggle buttons
        this.buttons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const view = e.target.dataset.view;
                this.setView(view);
            });
        });
    }

    setView(view) {
        // Remove all view classes
        this.container.classList.remove('view-notes', 'view-dual', 'view-moodboard');
        // Add current view class
        this.container.classList.add(`view-${view}`);
        this.currentView = view;

        // Update active button state
        this.buttons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === view);
        });

        // Save preference
        this.storage.saveToLocal('huey-view', view);
    }
}

// ============================================================
// MoodboardManager - handles drag-and-drop and item positioning
// ============================================================
class MoodboardManager {
    constructor(storageManager) {
        this.storage = storageManager;
        this.canvas = document.getElementById('moodboard-canvas');
        this.emptyState = document.getElementById('moodboard-empty');
        this.items = []; // Array of { id, type, x, y, color?, imageId? }
        this._dragState = null;
    }

    init() {
        this._setupDropZone();
        this._loadItems();
    }

    _setupDropZone() {
        const canvas = this.canvas;

        canvas.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            canvas.classList.add('drag-over');
        });

        canvas.addEventListener('dragleave', (e) => {
            // Only remove if actually leaving the canvas
            if (!canvas.contains(e.relatedTarget)) {
                canvas.classList.remove('drag-over');
            }
        });

        canvas.addEventListener('drop', (e) => {
            e.preventDefault();
            canvas.classList.remove('drag-over');

            const files = e.dataTransfer.files;
            if (files && files.length > 0) {
                for (let i = 0; i < files.length; i++) {
                    const file = files[i];
                    if (file.type.startsWith('image/')) {
                        this._handleImageDrop(file, e);
                    }
                }
            }
        });
    }

    _handleImageDrop(file, dropEvent) {
        // Reject files over 5MB source size
        const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
        if (file.size > MAX_FILE_SIZE) {
            alert('Image is too large (max 5MB). Please use a smaller image.');
            return;
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
            const dataUrl = e.target.result;
            const id = this._generateId();
            const rect = this.canvas.getBoundingClientRect();
            const x = ((dropEvent.clientX - rect.left) / rect.width) * 100;
            const y = ((dropEvent.clientY - rect.top) / rect.height) * 100;

            // Resize image before storing to limit storage footprint
            const resizedDataUrl = await this._resizeImage(dataUrl, 1200, 1200);

            // Save image data to IndexedDB
            await this.storage.saveImage(id, resizedDataUrl);

            // Create item metadata
            const item = { id, type: 'image', x, y, imageId: id };
            this.items.push(item);
            this._saveItems();

            // Render the element
            this._renderImageItem(item, resizedDataUrl);
            this._updateEmptyState();
        };
        reader.readAsDataURL(file);
    }

    // Resize image using an offscreen canvas to cap dimensions
    // Preserves PNG/GIF transparency by detecting source MIME type
    _resizeImage(dataUrl, maxWidth, maxHeight) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                let { width, height } = img;

                // Only resize if exceeds max dimensions
                if (width <= maxWidth && height <= maxHeight) {
                    resolve(dataUrl);
                    return;
                }

                const ratio = Math.min(maxWidth / width, maxHeight / height);
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');

                // Detect source MIME type from data URL prefix
                // Use PNG for non-JPEG inputs to preserve transparency
                const isJpeg = /^data:image\/jpe?g/i.test(dataUrl);
                if (isJpeg) {
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/jpeg', 0.8));
                } else {
                    // For PNG, GIF, WebP, etc. - use PNG to preserve alpha
                    ctx.clearRect(0, 0, width, height);
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve(canvas.toDataURL('image/png'));
                }
            };
            img.onerror = () => {
                // If resize fails, use original
                resolve(dataUrl);
            };
            img.src = dataUrl;
        });
    }

    addColorSwatch(color, x, y) {
        const id = this._generateId();
        const item = {
            id,
            type: 'swatch',
            x: x !== undefined ? x : 10 + Math.random() * 30,
            y: y !== undefined ? y : 10 + Math.random() * 30,
            color: color
        };
        this.items.push(item);
        this._saveItems();
        this._renderSwatchItem(item);
        this._updateEmptyState();
    }

    _renderImageItem(item, dataUrl) {
        const el = document.createElement('div');
        el.className = 'moodboard-item';
        el.dataset.itemId = item.id;
        el.style.left = `${item.x}%`;
        el.style.top = `${item.y}%`;

        const img = document.createElement('img');
        img.className = 'moodboard-item-image';
        img.src = dataUrl;
        img.alt = 'Moodboard image';
        el.appendChild(img);

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete moodboard-item-delete';
        deleteBtn.title = 'Remove item';
        deleteBtn.setAttribute('aria-label', 'Remove item');
        deleteBtn.innerHTML = '&times;';
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this._deleteItem(item.id, el);
        });
        el.appendChild(deleteBtn);

        this._makeDraggable(el, item);
        this.canvas.appendChild(el);
    }

    _renderSwatchItem(item) {
        const el = document.createElement('div');
        el.className = 'moodboard-item';
        el.dataset.itemId = item.id;
        el.style.left = `${item.x}%`;
        el.style.top = `${item.y}%`;

        const swatch = document.createElement('div');
        swatch.className = 'moodboard-item-swatch';
        swatch.style.backgroundColor = item.color;
        el.appendChild(swatch);

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete moodboard-item-delete';
        deleteBtn.title = 'Remove item';
        deleteBtn.setAttribute('aria-label', 'Remove item');
        deleteBtn.innerHTML = '&times;';
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this._deleteItem(item.id, el);
        });
        el.appendChild(deleteBtn);

        this._makeDraggable(el, item);
        this.canvas.appendChild(el);
    }

    async _deleteItem(id, el) {
        // Remove from items array
        const item = this.items.find(i => i.id === id);
        this.items = this.items.filter(i => i.id !== id);
        this._saveItems();

        // Remove image blob from IndexedDB if it's an image
        if (item && item.type === 'image' && item.imageId) {
            try {
                await this.storage.deleteImage(item.imageId);
            } catch (e) {
                console.error('Error deleting image blob:', e);
            }
        }

        // Remove DOM element
        if (el && el.parentNode) {
            el.parentNode.removeChild(el);
        }

        this._updateEmptyState();
    }

    _makeDraggable(el, item) {
        let startX, startY, startLeft, startTop;

        const onPointerDown = (e) => {
            // Ignore if it is a touch on a button or link
            if (e.target.closest('.btn-delete')) return;

            e.preventDefault();
            el.classList.add('dragging');
            el.setPointerCapture(e.pointerId);

            const rect = this.canvas.getBoundingClientRect();
            startX = e.clientX;
            startY = e.clientY;
            startLeft = (parseFloat(el.style.left) / 100) * rect.width;
            startTop = (parseFloat(el.style.top) / 100) * rect.height;

            const onPointerMove = (e) => {
                const dx = e.clientX - startX;
                const dy = e.clientY - startY;
                const newLeft = startLeft + dx;
                const newTop = startTop + dy;

                const rect = this.canvas.getBoundingClientRect();
                const xPercent = Math.max(0, Math.min(90, (newLeft / rect.width) * 100));
                const yPercent = Math.max(0, Math.min(90, (newTop / rect.height) * 100));

                el.style.left = `${xPercent}%`;
                el.style.top = `${yPercent}%`;
            };

            const onPointerUp = (e) => {
                el.classList.remove('dragging');
                el.releasePointerCapture(e.pointerId);
                el.removeEventListener('pointermove', onPointerMove);
                el.removeEventListener('pointerup', onPointerUp);

                // Update item position
                const rect = this.canvas.getBoundingClientRect();
                const finalLeft = parseFloat(el.style.left);
                const finalTop = parseFloat(el.style.top);
                item.x = finalLeft;
                item.y = finalTop;
                this._saveItems();
            };

            el.addEventListener('pointermove', onPointerMove);
            el.addEventListener('pointerup', onPointerUp);
        };

        el.addEventListener('pointerdown', onPointerDown);
    }

    async _loadItems() {
        this.items = this.storage.loadFromLocal('huey-moodboard-items', []);

        // Render all items
        for (const item of this.items) {
            if (item.type === 'image') {
                const dataUrl = await this.storage.loadImage(item.imageId);
                if (dataUrl) {
                    this._renderImageItem(item, dataUrl);
                }
            } else if (item.type === 'swatch') {
                this._renderSwatchItem(item);
            }
        }
        this._updateEmptyState();
    }

    _saveItems() {
        this.storage.debouncedSave('huey-moodboard-items', this.items);
    }

    _updateEmptyState() {
        if (this.emptyState) {
            this.emptyState.style.display = this.items.length === 0 ? 'block' : 'none';
        }
    }

    _generateId() {
        return 'item-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }
}

// ============================================================
// NotesManager - handles notes text and deadlines
// ============================================================
class NotesManager {
    constructor(storageManager) {
        this.storage = storageManager;
        this.textarea = document.getElementById('notes-textarea');
        this.form = document.getElementById('deadline-form');
        this.titleInput = document.getElementById('deadline-title');
        this.dateInput = document.getElementById('deadline-date');
        this.listContainer = document.getElementById('deadline-list');
        this.emptyState = document.getElementById('deadline-empty');
        this.deadlines = [];
    }

    init() {
        this._loadNotes();
        this._loadDeadlines();
        this._setupListeners();
    }

    _setupListeners() {
        // Auto-save notes on input
        this.textarea.addEventListener('input', () => {
            this.storage.debouncedSave('huey-notes', this.textarea.value);
        });

        // Deadline form submission
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            const title = this.titleInput.value.trim();
            const date = this.dateInput.value;

            if (title && date) {
                this._addDeadline(title, date);
                this.titleInput.value = '';
                this.dateInput.value = '';
            }
        });
    }

    _loadNotes() {
        const savedNotes = this.storage.loadFromLocal('huey-notes', '');
        this.textarea.value = savedNotes;
    }

    _loadDeadlines() {
        this.deadlines = this.storage.loadFromLocal('huey-deadlines', []);
        this._renderDeadlines();
    }

    _addDeadline(title, date) {
        const deadline = {
            id: 'dl-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6),
            title,
            date
        };
        this.deadlines.push(deadline);
        this._saveDeadlines();
        this._renderDeadlines();
    }

    _deleteDeadline(id) {
        this.deadlines = this.deadlines.filter(d => d.id !== id);
        this._saveDeadlines();
        this._renderDeadlines();
    }

    _saveDeadlines() {
        this.storage.saveToLocal('huey-deadlines', this.deadlines);
    }

    _renderDeadlines() {
        // Clear existing items (keep empty state element)
        const existingItems = this.listContainer.querySelectorAll('.deadline-item');
        existingItems.forEach(item => item.remove());

        // Sort deadlines by date
        const sorted = [...this.deadlines].sort((a, b) => new Date(a.date) - new Date(b.date));

        // Show/hide empty state
        if (this.emptyState) {
            this.emptyState.style.display = sorted.length === 0 ? 'block' : 'none';
        }

        const now = new Date();
        const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

        sorted.forEach(deadline => {
            const deadlineDate = new Date(deadline.date + 'T23:59:59');
            let statusClass = '';

            if (deadlineDate < now) {
                statusClass = 'overdue';
            } else if (deadlineDate <= threeDaysFromNow) {
                statusClass = 'due-soon';
            }

            const el = document.createElement('div');
            el.className = `deadline-item ${statusClass}`;
            el.innerHTML = `
                <div class="deadline-item-info">
                    <span class="deadline-item-title">${this._escapeHtml(deadline.title)}</span>
                    <span class="deadline-item-date">${this._formatDate(deadline.date)}</span>
                </div>
                <button class="btn-delete" title="Delete deadline" aria-label="Delete deadline">&times;</button>
            `;

            const deleteBtn = el.querySelector('.btn-delete');
            deleteBtn.addEventListener('click', () => {
                this._deleteDeadline(deadline.id);
            });

            this.listContainer.appendChild(el);
        });
    }

    _formatDate(dateStr) {
        const date = new Date(dateStr + 'T00:00:00');
        const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
        return date.toLocaleDateString(undefined, options);
    }

    _escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}

// ============================================================
// ColorSwatchTool - handles adding color swatches to the moodboard
// ============================================================
class ColorSwatchTool {
    constructor(moodboardManager) {
        this.moodboard = moodboardManager;
        this.colorInput = document.getElementById('color-hex-input');
        this.addButton = document.getElementById('add-swatch-btn');
    }

    init() {
        this.addButton.addEventListener('click', () => {
            this._addSwatch();
        });

        // Also support Enter key in color input
        this.colorInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this._addSwatch();
            }
        });
    }

    _addSwatch() {
        let color = this.colorInput.value.trim();

        // Validate hex color
        if (!this._isValidHex(color)) {
            // Try adding # prefix
            if (this._isValidHex('#' + color)) {
                color = '#' + color;
            } else {
                color = '#FF6B6B'; // fallback to default
            }
        }

        this.colorInput.value = color;
        this.moodboard.addColorSwatch(color);
    }

    _isValidHex(str) {
        return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(str);
    }
}

// ============================================================
// App Initialization
// ============================================================
class HueyApp {
    constructor() {
        this.storageManager = new StorageManager();
        this.viewManager = null;
        this.moodboardManager = null;
        this.notesManager = null;
        this.colorSwatchTool = null;
    }

    async init() {
        try {
            // Initialize storage (opens IndexedDB)
            await this.storageManager.init();

            // Initialize managers
            this.viewManager = new ViewManager(this.storageManager);
            this.viewManager.init();

            this.moodboardManager = new MoodboardManager(this.storageManager);
            this.moodboardManager.init();

            this.notesManager = new NotesManager(this.storageManager);
            this.notesManager.init();

            this.colorSwatchTool = new ColorSwatchTool(this.moodboardManager);
            this.colorSwatchTool.init();

            // Flush any pending debounced saves on tab close to prevent data loss
            window.addEventListener('beforeunload', () => {
                this.storageManager.flushPendingSave();
            });

        } catch (error) {
            console.error('Huey App initialization error:', error);
        }
    }
}

// Start the application
document.addEventListener('DOMContentLoaded', () => {
    const app = new HueyApp();
    app.init();
});
