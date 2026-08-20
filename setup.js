#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🌱 S POWER Agriculture Website Setup');
console.log('=====================================\n');

// Check if package.json exists
if (!fs.existsSync('package.json')) {
  console.error('❌ package.json not found. Please run this from the project directory.');
  process.exit(1);
}

console.log('📦 Installing dependencies...');
console.log('Run: npm install\n');

console.log('🚀 Starting the server...');
console.log('Run: npm start\n');

console.log('🌐 Access your website:');
console.log('- Main site: http://localhost:3000');
console.log('- Login: http://localhost:3000/login.html');
console.log('- Register: http://localhost:3000/register.html');
console.log('- Forgot Password: http://localhost:3000/forgot-password.html\n');

console.log('📧 Email Configuration (for password reset):');
console.log('To enable email sending, update these environment variables:');
console.log('- EMAIL_USER=your-email@gmail.com');
console.log('- EMAIL_PASS=your-app-password');
console.log('- JWT_SECRET=your-super-secret-jwt-key\n');

console.log('🔐 Default JWT Secret (CHANGE IN PRODUCTION):');
console.log('your-super-secret-jwt-key-change-in-production\n');

console.log('📊 Database:');
console.log('- SQLite database will be created automatically');
console.log('- File: agriculture.db');
console.log('- Tables: users, password_reset_tokens, contact_messages, products\n');

console.log('✅ Setup complete! Your agriculture website is ready to go!');
console.log('\nFor more information, see README.md');
