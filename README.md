# Huey - Creative Workspace for Student Artists

Huey is a web-based creative workspace designed for student artists. It provides tools for managing project notes, deadlines, and visual moodboards in a single, intuitive interface.

## Features

- Create and manage project notes with deadlines
- Build visual moodboards with images and color palettes
- Drag-and-drop interface for organizing moodboard items
- Simple, responsive design powered by Bootstrap

## Requirements

- PHP 8.0 or higher
- SQLite 3 with PDO extension enabled
- GD and fileinfo PHP extensions (for image uploads)

## Setup

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd kiro-web-huey
   ```

2. Initialize the database:
   ```bash
   php db/migrate.php
   ```

3. Start the development server:
   ```bash
   php -S localhost:8000
   ```

4. Open your browser and navigate to `http://localhost:8000`

## Project Structure

```
kiro-web-huey/
├── index.php          # Main application entry point
├── api/               # REST API endpoints
│   ├── notes.php      # Notes CRUD operations
│   ├── moodboard.php  # Moodboard items CRUD operations
│   └── upload.php     # Image upload handler
├── includes/          # Shared PHP utilities
│   └── db.php         # Database connection helper
├── db/                # Database files
│   ├── schema.sql     # Database schema definition
│   ├── migrate.php    # Database migration script
│   └── huey.sqlite    # SQLite database (auto-generated)
├── assets/            # Static assets (CSS, JS)
│   ├── app.css        # Custom styles
│   └── app.js         # Application JavaScript
└── uploads/           # User-uploaded images
```

## Development

The application uses PHP's built-in web server for development. No build tools or package managers are required.

### Database

The application uses SQLite for data storage. The database file is automatically created when you run the migration script. To reset the database, delete `db/huey.sqlite` and run `php db/migrate.php` again.

### API Endpoints

All API endpoints return JSON responses and are located in the `api/` directory.

## License

MIT
