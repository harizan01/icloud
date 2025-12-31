# CloudStore - Personal Cloud Storage

A full-stack web application that functions as a personal cloud storage solution (like iCloud/Google Drive) with AWS S3 as the backend storage and a modern web interface for file management.

![CloudStore Dashboard](docs/dashboard-preview.png)

## Features

✅ **User Authentication**
- Secure registration and login with JWT tokens
- Password hashing with bcrypt
- Token refresh mechanism

✅ **File Management**
- Upload files with drag-and-drop support
- Create folders and organize files
- Download files via presigned S3 URLs
- Soft delete with trash functionality
- Copy and move files

✅ **File Sharing**
- Generate shareable links
- Password protection for shared files
- Expiration dates and download limits
- Public access without authentication

✅ **Storage Tracking**
- Real-time storage usage monitoring
- File type breakdown (images, videos, documents, etc.)
- Storage limit enforcement

✅ **Modern UI**
- Responsive design for all devices
- Dark mode support
- Grid and list view options
- Smooth animations and transitions

## Tech Stack

### Backend
- **Node.js** with Express.js
- **PostgreSQL** for metadata storage
- **AWS SDK** for S3 operations
- **JWT** for authentication
- **Multer** for file upload handling
- **Bcrypt** for password hashing

### Frontend
- **React.js** with TypeScript
- **TailwindCSS** for styling
- **Axios** for API calls
- **React Router** for navigation
- **React Query** for data fetching
- **React Dropzone** for file uploads

### Infrastructure
- **AWS S3** for file storage (LocalStack for development)
- **Docker** containers for deployment
- **PostgreSQL** database

## Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local development without Docker)

### Using Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/cloudstore.git
   cd cloudstore
   ```

2. **Start the application**
   ```bash
   docker-compose up -d
   ```

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - LocalStack S3: http://localhost:4566

### Local Development (Without Docker)

1. **Start PostgreSQL**
   ```bash
   # Using Docker for just the database
   docker run -d --name cloudstore-db \
     -e POSTGRES_USER=cloudstore \
     -e POSTGRES_PASSWORD=cloudstore \
     -e POSTGRES_DB=cloudstore \
     -p 5432:5432 \
     postgres:15-alpine
   ```

2. **Start LocalStack for S3**
   ```bash
   docker run -d --name localstack \
     -e SERVICES=s3 \
     -p 4566:4566 \
     localstack/localstack
   ```

3. **Setup Backend**
   ```bash
   cd backend
   npm install
   npm run migrate
   npm run dev
   ```

4. **Setup Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## API Documentation

### Authentication

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | Register new user |
| `/api/auth/login` | POST | Login user |
| `/api/auth/logout` | POST | Logout user |
| `/api/auth/me` | GET | Get current user |
| `/api/auth/refresh` | POST | Refresh access token |

### Files

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/files/upload` | POST | Upload file(s) |
| `/api/files` | GET | List files |
| `/api/files/:id` | GET | Get file metadata |
| `/api/files/:id/download` | GET | Get download URL |
| `/api/files/:id` | PUT | Update file |
| `/api/files/:id` | DELETE | Delete file |
| `/api/files/:id/copy` | POST | Copy file |
| `/api/files/restore/:id` | POST | Restore deleted file |

### Folders

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/folders` | POST | Create folder |
| `/api/folders` | GET | List folders |
| `/api/folders/:id` | GET | Get folder contents |
| `/api/folders/:id` | PUT | Update folder |
| `/api/folders/:id` | DELETE | Delete folder |
| `/api/folders/tree` | GET | Get folder tree |

### Sharing

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/share/create` | POST | Create share link |
| `/api/share/:token` | GET | Access shared file |
| `/api/share/:id` | DELETE | Revoke share link |
| `/api/share` | GET | List share links |

### Storage

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/storage/usage` | GET | Get storage usage |
| `/api/storage/breakdown` | GET | Storage by file type |
| `/api/storage/recent` | GET | Recent files |
| `/api/storage/stats` | GET | Dashboard stats |

## Environment Variables

### Backend (.env)
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://cloudstore:cloudstore@localhost:5432/cloudstore
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRE=30d
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
S3_BUCKET_NAME=cloudstore-files
S3_PRESIGNED_URL_EXPIRE=900
USE_LOCALSTACK=true
LOCALSTACK_ENDPOINT=http://localhost:4566
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000/api
```

## Project Structure

```
cloudstore/
├── backend/
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Express middleware
│   │   ├── routes/         # API routes
│   │   ├── utils/          # Utility functions
│   │   └── app.js          # Express app
│   ├── migrations/         # Database migrations
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── context/        # React context
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   ├── types/          # TypeScript types
│   │   ├── utils/          # Utility functions
│   │   └── App.tsx         # Main app
│   ├── Dockerfile
│   └── package.json
├── scripts/                # Setup scripts
├── docker-compose.yml
└── README.md
```

## Security Considerations

- All API endpoints (except public share links) require JWT authentication
- Passwords are hashed with bcrypt (12 rounds)
- S3 presigned URLs expire after 15 minutes
- Rate limiting on all endpoints
- File type and size validation
- Path traversal prevention in filenames
- HTTPS recommended in production

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
