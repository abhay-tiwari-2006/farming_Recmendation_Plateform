# 🌱 S POWER Agriculture Website - Project Structure

## 📁 Folder Organization

```
agriculture-website/
├── 📁 public/                          # Frontend files (served to users)
│   ├── 📁 css/
│   │   └── styles.css                  # Main stylesheet
│   ├── 📁 js/
│   │   └── script.js                   # Main JavaScript file
│   ├── 📁 pages/                       # HTML pages
│   │   ├── login.html                  # Login page
│   │   ├── register.html               # Registration page
│   │   └── forgot-password.html        # Password reset page
│   ├── 📁 images/                      # Static images
│   └── 📁 uploads/                     # User uploaded files
├── 📁 src/                             # Source code (future use)
├── 📁 routes/                          # API route handlers (future use)
├── 📁 middleware/                      # Express middleware (future use)
├── 📁 models/                          # Database models (future use)
├── 📁 config/                          # Configuration files (future use)
├── index.html                          # Main homepage
├── server.js                           # Backend server
├── package.json                        # Dependencies
├── README.md                           # Documentation
├── setup.js                            # Setup script
└── PROJECT_STRUCTURE.md                # This file
```

## 🎯 Benefits of This Structure

### ✅ **Professional Organization**
- Clear separation of frontend and backend code
- Easy to find and maintain files
- Scalable for future growth

### ✅ **Better Development Experience**
- Logical file grouping
- Easier to work with in teams
- Clear project structure

### ✅ **Production Ready**
- Follows industry standards
- Easy to deploy
- Maintainable codebase

## 🚀 How to Use

### **Development**
```bash
# Install dependencies
npm install

# Start development server
npm start

# Access your website
# Main site: http://localhost:3000
# Login: http://localhost:3000/pages/login.html
# Register: http://localhost:3000/pages/register.html
```

### **File Paths**
- **CSS**: `public/css/styles.css`
- **JavaScript**: `public/js/script.js`
- **Pages**: `public/pages/[page-name].html`
- **Images**: `public/images/[image-name]`
- **Uploads**: `public/uploads/[uploaded-files]`

## 📝 File Responsibilities

### **Frontend Files (public/)**
- `css/styles.css` - All styling and responsive design
- `js/script.js` - Client-side functionality and API calls
- `pages/` - Individual HTML pages for different features

### **Backend Files (root)**
- `server.js` - Express server and API endpoints
- `package.json` - Dependencies and scripts
- `agriculture.db` - SQLite database (auto-created)

### **Future Expansion**
- `src/` - Additional source code
- `routes/` - API route modules
- `middleware/` - Custom middleware functions
- `models/` - Database models and schemas
- `config/` - Configuration files

## 🔧 Maintenance

### **Adding New Pages**
1. Create HTML file in `public/pages/`
2. Link to CSS: `../css/styles.css`
3. Link to JS: `../js/script.js`
4. Update navigation links

### **Adding New Styles**
1. Edit `public/css/styles.css`
2. Use CSS variables for consistency
3. Follow responsive design patterns

### **Adding New Features**
1. Add JavaScript to `public/js/script.js`
2. Create API endpoints in `server.js`
3. Update database schema if needed

## 🌟 Next Steps

1. **Add more pages** to `public/pages/`
2. **Organize images** in `public/images/`
3. **Create API modules** in `routes/`
4. **Add configuration** in `config/`
5. **Implement testing** in `src/`

This structure makes your agriculture website professional, maintainable, and ready for growth! 🌱
