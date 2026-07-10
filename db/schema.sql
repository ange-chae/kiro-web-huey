CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT,
    deadline TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS moodboard_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    note_id INTEGER,
    item_type TEXT NOT NULL CHECK(item_type IN ('image','color_palette')),
    asset_path_or_value TEXT NOT NULL,
    pos_x INTEGER DEFAULT 0,
    pos_y INTEGER DEFAULT 0,
    width INTEGER DEFAULT 200,
    height INTEGER DEFAULT 200,
    FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE
);
