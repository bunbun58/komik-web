# KomikWeb - Web Comic Reading Platform

Platform baca komik online dengan sistem multipage, mirip dengan Cosmic Scans Indonesia. Dibangun menggunakan Node.js, Express, SQLite, dan EJS.

## Fitur

- **Sistem Multipage**: Baca komik dengan sistem multipage yang nyaman
- **User Authentication**: Login dan registrasi untuk user biasa dan admin
- **Admin Dashboard**: Panel admin lengkap untuk mengelola komik dan chapter
- **Settings Page**: Halaman pengaturan user dan admin
  - Ganti password
  - Update profil (username, email)
  - Pengaturan situs (khusus admin)
- **CRUD Comics**: Tambah, edit, dan hapus komik
- **Chapter Management**: Upload chapter dengan banyak gambar (multipage)
- **Search & Filter**: Cari komik berdasarkan judul atau genre
- **Responsive Design**: Tampilan yang menyesuaikan dengan berbagai ukuran layar
- **Modern UI**: Desain menarik dengan gradient dan efek hover

## Teknologi

- **Backend**: Node.js, Express.js
- **Database**: SQLite3
- **Template Engine**: EJS
- **Authentication**: bcrypt, express-session
- **File Upload**: Multer
- **Frontend**: HTML5, CSS3, Vanilla JavaScript

## Instalasi

1. **Clone atau download project ini**

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Jalankan server**
   ```bash
   npm start
   ```

   Untuk development dengan auto-reload:
   ```bash
   npm run dev
   ```

4. **Akses aplikasi**
   - Website: http://localhost:3000
   - Admin Dashboard: http://localhost:3000/admin/dashboard

## Default Admin Account

Secara otomatis dibuat saat pertama kali menjalankan aplikasi:

- **Username**: admin
- **Password**: admin123
- **Email**: admin@komik.com

⚠️ **PENTING**: Ganti password admin default setelah login pertama!

## Cara Menggunakan

### Untuk User Biasa:

1. Buka http://localhost:3000
2. Register akun baru atau login dengan akun yang sudah ada
3. Jelajahi komik di halaman home atau projects
4. Klik komik untuk melihat detail dan daftar chapter
5. Klik chapter untuk membaca dengan sistem multipage

### Untuk Admin:

1. Login dengan akun admin
2. Akses dashboard admin di http://localhost:3000/admin/dashboard
3. **Tambah Komik Baru**:
   - Klik "Comics" di sidebar
   - Klik "Add New Comic"
   - Isi form (title, type, status, genres, description, dll)
   - Upload cover image
   - Klik "Create Comic"

4. **Tambah Chapter**:
   - Buka menu Comics
   - Klik tombol "Chapters" pada komik yang diinginkan
   - Klik "Add New Chapter"
   - Masukkan nomor chapter dan judul (opsional)
   - Upload semua gambar chapter sekaligus (bisa sampai 100 gambar)
   - Klik "Upload Chapter"

5. **Kelola Users**:
   - Buka menu "Users" untuk melihat semua user terdaftar

## Struktur Project

```
Komik/
├── config/
│   └── database.js          # Database configuration & initialization
├── routes/
│   ├── admin.js             # Admin routes
│   ├── api.js               # API routes
│   ├── auth.js              # Authentication routes
│   ├── chapters.js          # Chapter reader routes
│   └── comics.js            # Comic routes
├── views/
│   ├── partials/
│   │   ├── footer.ejs       # Footer component
│   │   └── header.ejs       # Header component
│   ├── admin/
│   │   ├── dashboard.ejs    # Admin dashboard
│   │   ├── comics/          # Comic management views
│   │   ├── chapters/        # Chapter management views
│   │   └── users/           # User management views
│   ├── auth/
│   │   ├── login.ejs        # Login page
│   │   ├── profile.ejs      # User profile page
│   │   └── register.ejs     # Registration page
│   ├── comics/
│   │   ├── detail.ejs       # Comic detail page
│   │   ├── genre.ejs        # Genre filter page
│   │   ├── projects.ejs     # All projects page
│   │   └── search.ejs       # Search results page
│   ├── chapters/
│   │   └── reader.ejs       # Chapter reader (multipage)
│   ├── 404.ejs              # 404 error page
│   ├── error.ejs            # 500 error page
│   └── index.ejs            # Homepage
├── public/
│   ├── css/
│   │   └── style.css        # Main stylesheet
│   ├── images/              # Static images
│   └── js/                  # JavaScript files
├── uploads/
│   ├── comics/              # Uploaded comic covers
│   └── chapters/            # Uploaded chapter images
├── .env                     # Environment variables
├── database.sqlite          # SQLite database (auto-created)
├── package.json             # Project dependencies
├── server.js                # Main server file
└── README.md                # This file
```

## Database Schema

### Users Table
- id, username, email, password, role, created_at

### Comics Table
- id, title, slug, description, type, status, author, artist, cover_image, rating, views, genres, created_at, updated_at

### Chapters Table
- id, comic_id, chapter_number, title, slug, images, views, created_at

## API Endpoints

- `GET /api/comics` - Get all comics
- `GET /api/comics/:id` - Get single comic
- `GET /api/comics/:id/chapters` - Get comic chapters
- `GET /api/latest` - Get latest chapters
- `GET /api/search?q=query` - Search comics

## Environment Variables

Edit file `.env` untuk mengubah konfigurasi:

```
PORT=3000
NODE_ENV=development
SESSION_SECRET=komik-secret-key-change-in-production
```

## Troubleshooting

### Port sudah digunakan
Jika port 3000 sudah digunakan, ubah di file `.env`:
```
PORT=3001
```

### Masalah dengan uploads directory
Pastikan directory `uploads/comics` dan `uploads/chapters` memiliki permission write.

### Database error
Jika ada masalah dengan database, hapus file `database.sqlite` dan restart server. Database akan dibuat ulang.

## Development

Untuk development dengan nodemon (auto-reload saat file berubah):
```bash
npm run dev
```

## Production Deployment

Sebelum deploy ke production:
1. Ubah `SESSION_SECRET` di `.env` dengan string yang kuat
2. Ubah `NODE_ENV=production`
3. Ganti password admin default
4. Gunakan database production (PostgreSQL/MySQL) untuk better performance
5. Setup reverse proxy (nginx)
6. Enable HTTPS
7. Setup proper file storage (S3, CloudFront, dll)

## License

MIT

## Credits

Terinspirasi dari Cosmic Scans Indonesia
