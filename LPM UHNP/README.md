# LPM UHNP Website

Website resmi Lembaga Penjaminan Mutu (LPM) Universitas HKBP Nommensen Pematangsiantar dengan sistem akreditasi terintegrasi dan fitur penjaminan mutu berbasis digital.

## 🚀 Fitur Utama

### 1. Sistem Akreditasi Terintegrasi
- **Formulir Online Multi-tahap**: Proses pengajuan akreditasi yang terstruktur dan mudah diikuti
- **Pelacakan Status Real-time**: Monitoring progress akreditasi secara langsung
- **Upload Dokumen Terenkripsi**: Keamanan dokumen terjamin dengan enkripsi SSL
- **Sistem Notifikasi Otomatis**: Pemberitahuan status melalui email dan dashboard

### 2. Pemantauan Mutu
- **Dashboard Real-time**: Visualisasi data mutu dengan chart interaktif
- **Sistem Early Warning**: Peringatan dini untuk indikator mutu menurun
- **Pelaporan Otomatis**: Laporan berkala yang dihasilkan secara otomatis
- **Grafik Trend Kualitas**: Analisis tren kualitas pendidikan

### 3. Knowledge Base
- **Repository Dokumen**: Penyimpanan dokumen mutu yang terorganisir
- **FAQ Interaktif**: Jawaban atas pertanyaan umum
- **Video Panduan**: Tutorial penggunaan sistem
- **Forum Diskusi**: Platform kolaborasi untuk peningkatan mutu

### 4. Pengaduan Mutu
- **Form Pengaduan Anonim**: Perlindungan identitas pelapor
- **Sistem Ticketing**: Nomor tiket untuk tracking pengaduan
- **Escalation Matrix**: Alur eskalasi untuk penanganan cepat
- **Pelacakan Resolusi**: Monitoring status penyelesaian pengaduan

## 🛠️ Teknologi yang Digunakan

### Frontend
- **HTML5 & CSS3**: Struktur dan styling modern
- **Tailwind CSS**: Utility-first CSS framework
- **JavaScript ES6+**: Interaktivitas dan dinamika
- **Animation Libraries**:
  - Anime.js untuk animasi smooth
  - Typed.js untuk efek typewriter
  - ECharts.js untuk visualisasi data
  - Splide.js untuk carousel
  - p5.js untuk efek visual kreatif

### Backend
- **Node.js**: Runtime JavaScript server-side
- **Express.js**: Web framework minimalis
- **MySQL**: Database relasional
- **JWT**: Autentikasi berbasis token
- **Bcrypt**: Hashing password yang aman

### Security Features
- **Helmet.js**: Security headers
- **Rate Limiting**: Pembatasan request
- **CORS**: Cross-origin resource sharing
- **Input Validation**: Validasi data input
- **File Upload Security**: Validasi dan sanitasi file
- **SQL Injection Prevention**: Prepared statements
- **XSS Protection**: Content Security Policy

## 📁 Struktur Proyek

```
├── public/                 # File statis (CSS, JS, images)
│   ├── css/               # Stylesheet
│   ├── js/                # JavaScript files
│   └── images/            # Gambar dan assets
├── uploads/               # File upload directory
├── database/              # Database schema dan seeder
│   ├── schema.sql         # Database structure
│   └── seeders/           # Sample data
├── middleware/            # Custom middleware
├── routes/               # API routes
├── controllers/          # Business logic
├── models/              # Data models
├── utils/               # Utility functions
├── tests/               # Test files
├── docs/                # Documentation
├── .env.example         # Environment template
├── server.js           # Main server file
├── package.json        # Dependencies
└── README.md          # Documentation
```

## 🚦 Instalasi dan Penggunaan

### Prasyarat
- Node.js versi 16 atau lebih tinggi
- MySQL versi 5.7 atau lebih tinggi
- NPM atau Yarn package manager

### Langkah Instalasi

1. **Clone Repository**
   ```bash
   git clone https://github.com/yourusername/lpm-uhnp-website.git
   cd lpm-uhnp-website
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Setup Database**
   ```bash
   # Import database schema
   mysql -u root -p lpm_uhnp < database/schema.sql
   
   # Jalankan seeder (optional)
   npm run setup-db
   ```

4. **Konfigurasi Environment**
   ```bash
   # Copy environment template
   cp .env.example .env
   
   # Edit file .env dengan konfigurasi Anda
   nano .env
   ```

5. **Jalankan Server**
   ```bash
   # Mode development dengan auto-reload
   npm run dev
   
   # Mode production
   npm start
   ```

6. **Akses Website**
   - Frontend: `http://localhost:3000`
   - API: `http://localhost:3000/api`
   - Health Check: `http://localhost:3000/api/health`

### Environment Variables

```env
# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=lpm_uhnp

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=24h

# Server
PORT=3000
NODE_ENV=development

# Security
BCRYPT_ROUNDS=12
SESSION_SECRET=your-session-secret
```

## 🔐 Keamanan

### Fitur Keamanan Implementasi

1. **Autentikasi Multi-Faktor**
   - JWT token dengan expiry
   - Role-based access control
   - Session management

2. **Password Security**
   - Bcrypt hashing dengan salt rounds
   - Password strength validation
   - Failed login attempt tracking

3. **Data Protection**
   - SQL injection prevention
   - XSS protection via CSP
   - Input sanitization
   - File upload validation

4. **Rate Limiting**
   - Login attempt limiting
   - API request throttling
   - Brute force protection

5. **Audit Trail**
   - Comprehensive logging
   - User activity tracking
   - Security event monitoring

### Best Practices
- Selalu gunakan HTTPS di production
- Regular security updates
- Backup database secara berkala
- Monitor failed login attempts
- Implementasi 2FA untuk admin

## 📊 Database Schema

### Tabel Utama

#### Users
```sql
- id (PK)
- username (UNIQUE)
- email (UNIQUE)
- password_hash
- role (admin/staff/reviewer/public)
- is_active
- failed_login_attempts
- last_login
```

#### Accreditation Applications
```sql
- id (PK)
- application_code (UNIQUE)
- applicant_name
- program_name
- application_type
- status
- submission_date
- reviewer_id
```

#### Quality Metrics
```sql
- id (PK)
- metric_name
- category
- value
- target_value
- measurement_date
- period_year
- period_semester
```

#### Complaints
```sql
- id (PK)
- ticket_number (UNIQUE)
- reporter_type
- category
- subject
- description
- priority
- status
- assigned_to
```

## 🎯 Role dan Permissions

### Admin
- Full access ke semua fitur
- Manajemen user
- Konfigurasi sistem
- Audit trail

### Staff
- Manajemen akreditasi
- Input data mutu
- Penanganan pengaduan
- Laporan

### Reviewer
- Review aplikasi akreditasi
- Visitasi lapangan
- Penilaian

### Public
- Pengajuan akreditasi
- Tracking status
- Pengaduan mutu
- Akses knowledge base

## 🧪 Testing

### Unit Testing
```bash
# Jalankan semua test
npm test

# Test dengan coverage
npm run test:coverage

# Test specific file
npm test -- auth.test.js
```

### Manual Testing
1. **Login Testing**: Test berbagai scenario login
2. **Role Testing**: Verifikasi permissions per role
3. **Security Testing**: SQL injection, XSS attempts
4. **Performance Testing**: Load testing dengan tools

## 🚀 Deployment

### Production Checklist
- [ ] Environment variables diatur
- [ ] SSL certificate terinstall
- [ ] Database backup routine
- [ ] Security headers enabled
- [ ] Rate limiting aktif
- [ ] Monitoring setup
- [ ] Error logging konfigurasi

### Deployment Options
1. **VPS/Dedicated Server**
2. **Cloud Platforms** (AWS, Google Cloud, Azure)
3. **Shared Hosting** dengan Node.js support
4. **Docker Containerization**

## 📈 Monitoring

### Health Checks
- Database connectivity
- Memory usage
- Response time
- Error rates

### Alerts
- Failed login attempts
- System errors
- Performance degradation
- Security threats

## 🤝 Kontribusi

1. Fork repository
2. Buat branch fitur (`git checkout -b feature/AmazingFeature`)
3. Commit perubahan (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buat Pull Request

## 📄 Lisensi

Proyek ini dilisensikan di bawah MIT License - lihat file [LICENSE](LICENSE) untuk detail.

## 👥 Tim Pengembang

- **Lead Developer**: [Nama Developer]
- **UI/UX Designer**: [Nama Designer]
- **Database Admin**: [Nama DBA]
- **Quality Assurance**: [Nama QA]

## 📞 Kontak

- **Email**: lpm@uhnp.ac.id
- **Phone**: (0622) 123-4567
- **Website**: https://lpm.uhnp.ac.id
- **Support**: support@lpm.uhnp.ac.id

## 🙏 Acknowledgments

- Universitas HKBP Nommensen Pematangsiantar
- BAN-PT (Badan Akreditasi Nasional Perguruan Tinggi)
- Tim LPM UHNP
- Kontributor Open Source

---

**© 2024 LPM UHNP - Universitas HKBP Nommensen Pematangsiantar**

*Terakhir diperbarui: 15 Juni 2024*