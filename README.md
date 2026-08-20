# Agriculture Website with Database Integration

This is a modern agriculture website with database connectivity for storing user profiles, contact messages, and product information.

## Features

- **Complete Authentication System**: Login, registration, and password reset
- **User Profile Management**: Save and retrieve user profiles with avatar uploads
- **Contact Form**: Store contact messages in the database
- **Product Catalog**: Display agricultural products from the database
- **Weather Integration**: Real-time weather data
- **Password Security**: Bcrypt hashing and JWT tokens
- **Responsive Design**: Works on all devices

## Database Setup

### Option 1: SQLite (Recommended for Development)

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start the Server**:
   ```bash
   npm start
   ```
   Or for development with auto-restart:
   ```bash
   npm run dev
   ```

3. **Access the Website**:
   - Open `http://localhost:3000` in your browser
   - The database file `agriculture.db` will be created automatically

### Option 2: Other Database Systems

#### MySQL
Replace the SQLite connection in `server.js`:
```javascript
const mysql = require('mysql2');
const db = mysql.createConnection({
  host: 'localhost',
  user: 'your_username',
  password: 'your_password',
  database: 'agriculture_db'
});
```

#### PostgreSQL
```javascript
const { Pool } = require('pg');
const db = new Pool({
  user: 'your_username',
  host: 'localhost',
  database: 'agriculture_db',
  password: 'your_password',
  port: 5432,
});
```

#### MongoDB
```javascript
const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/agriculture_db');
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/verify` - Verify JWT token
- `POST /api/auth/forgot-password` - Send password reset email
- `POST /api/auth/reset-password` - Reset password with token

### User Management
- `GET /api/profile/:email` - Get user profile by email
- `POST /api/profile` - Save/update user profile (with file upload)

### Content
- `GET /api/products` - Get all products
- `POST /api/contact` - Save contact message
- `GET /api/admin/messages` - Get all contact messages (admin)

## File Structure

```
agriculture-website/
├── index.html              # Main HTML file
├── login.html              # Login page
├── register.html           # Registration page
├── forgot-password.html    # Password reset page
├── styles.css              # CSS styles
├── script.js               # Frontend JavaScript
├── server.js               # Backend server
├── package.json            # Dependencies
├── agriculture.db          # SQLite database (created automatically)
├── uploads/                # Uploaded files directory
└── README.md               # This file
```

## Database Schema

### Users Table
- `id` - Primary key
- `first_name`, `last_name` - User names
- `email` - Unique email address
- `password_hash` - Hashed password (bcrypt)
- `phone`, `address` - Contact information
- `education`, `country`, `state` - Additional info
- `avatar_path` - Path to uploaded avatar
- `is_verified` - Email verification status
- `created_at`, `updated_at` - Timestamps

### Password Reset Tokens Table
- `id` - Primary key
- `email` - User email
- `token` - Reset token
- `expires_at` - Token expiration
- `used` - Whether token has been used
- `created_at` - Timestamp

### Contact Messages Table
- `id` - Primary key
- `name`, `email`, `message` - Contact form data
- `created_at` - Timestamp

### Products Table
- `id` - Primary key
- `name`, `description` - Product details
- `category` - Product category
- `price` - Product price
- `image_url` - Product image
- `created_at` - Timestamp

## Authentication System

### Features
- **User Registration**: Create new accounts with email validation
- **Secure Login**: JWT-based authentication with password hashing
- **Password Reset**: Email-based password recovery system
- **Session Management**: Automatic token verification and refresh
- **Profile Management**: Secure user profile updates

### Security Features
- **Password Hashing**: Bcrypt with salt rounds
- **JWT Tokens**: Secure, stateless authentication
- **Token Expiration**: Configurable token lifetimes
- **Password Reset Tokens**: Time-limited, single-use tokens
- **Input Validation**: Server-side validation for all inputs

### Usage
1. **Register**: Visit `/register.html` to create an account
2. **Login**: Visit `/login.html` to sign in
3. **Forgot Password**: Visit `/forgot-password.html` to reset password
4. **Profile**: Click "User account" to manage your profile

## Security Considerations

1. **Input Validation**: Always validate user inputs
2. **SQL Injection**: Use parameterized queries (already implemented)
3. **File Uploads**: Validate file types and sizes
4. **CORS**: Configure CORS for production
5. **JWT Security**: Use strong secrets and proper expiration
6. **Password Policy**: Implement strong password requirements
7. **Rate Limiting**: Add rate limiting for auth endpoints
8. **HTTPS**: Use HTTPS in production

## Production Deployment

### Using Heroku
1. Create a `Procfile`:
   ```
   web: node server.js
   ```

2. Set environment variables:
   ```bash
   heroku config:set NODE_ENV=production
   ```

### Using Vercel
1. Create `vercel.json`:
   ```json
   {
     "version": 2,
     "builds": [
       {
         "src": "server.js",
         "use": "@vercel/node"
       }
     ]
   }
   ```

### Using DigitalOcean App Platform
1. Connect your GitHub repository
2. Set build command: `npm install`
3. Set run command: `npm start`

## Troubleshooting

### Common Issues

1. **Port Already in Use**:
   ```bash
   # Kill process on port 3000
   npx kill-port 3000
   ```

2. **Database Connection Error**:
   - Check if SQLite is installed
   - Verify file permissions

3. **CORS Issues**:
   - Make sure the frontend and backend are on the same domain
   - Or configure CORS properly for cross-origin requests

4. **File Upload Issues**:
   - Check if `uploads/` directory exists
   - Verify file permissions

## Next Steps

1. **Add Authentication**: Implement user login/logout
2. **Admin Panel**: Create admin interface for managing data
3. **Email Notifications**: Send emails for contact form submissions
4. **Image Optimization**: Compress uploaded images
5. **Search Functionality**: Add product search
6. **Shopping Cart**: Implement e-commerce features

## Support

For questions or issues, please check the troubleshooting section or create an issue in the repository.
