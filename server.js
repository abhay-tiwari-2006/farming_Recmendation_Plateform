const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;

// JWT Secret (in production, use environment variable)
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

// Email configuration (for password reset)
const emailTransporter = nodemailer.createTransporter({
  service: 'gmail', // Change to your email service
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASS || 'your-app-password'
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serve static files from public directory
app.use(express.static('.')); // Also serve root files like index.html

// --- Simple in-memory Knowledge Base (FAQs) for retrieval-augmented answers ---
let KB_FAQS = [];
try {
  const faqsPath = path.join(__dirname, 'data', 'faqs.json');
  if (fs.existsSync(faqsPath)) {
    KB_FAQS = JSON.parse(fs.readFileSync(faqsPath, 'utf8'));
  }
} catch (e) {
  console.warn('Failed to load FAQs knowledge base:', e.message);
}

const STOP_WORDS = new Set(['the','is','are','a','an','and','or','to','of','in','on','for','with','at','by','from','how','what','when','which','do','i','we','you','it','this','that']);
function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .filter(w => !STOP_WORDS.has(w));
}
function scoreRelevance(query, doc) {
  const q = new Set(tokenize(query));
  const d = new Set(tokenize(`${doc.q} ${doc.a}`));
  let overlap = 0;
  q.forEach(w => { if (d.has(w)) overlap += 1; });
  return overlap;
}
function getRelevantFaqs(query, topK = 3) {
  if (!KB_FAQS.length) return [];
  return KB_FAQS
    .map(item => ({ item, score: scoreRelevance(query, item) }))
    .sort((a,b) => b.score - a.score)
    .slice(0, topK)
    .filter(x => x.score > 0)
    .map(x => x.item);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'public/uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage });

// Initialize SQLite database
const db = new sqlite3.Database('agriculture.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

// Create tables if they don't exist
function initializeDatabase() {
  // Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name TEXT,
      last_name TEXT,
      email TEXT UNIQUE,
      password_hash TEXT,
      phone TEXT,
      address TEXT,
      education TEXT,
      country TEXT,
      state TEXT,
      avatar_path TEXT,
      is_verified BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Password reset tokens table
  db.run(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      token TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      used BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Contact messages table
  db.run(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Seeds/Products table
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      category TEXT,
      price DECIMAL(10,2),
      image_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insert sample data
  insertSampleData();
}

function insertSampleData() {
  // Check if data already exists
  db.get("SELECT COUNT(*) as count FROM products", (err, row) => {
    if (err) {
      console.error('Error checking products:', err);
      return;
    }
    
    if (row.count === 0) {
      // Insert sample products
      const sampleProducts = [
        {
          name: "Tomato Seeds",
          description: "High-germination varieties for kitchen gardens and farms.",
          category: "vegetable",
          price: 15.99,
          image_url: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=300"
        },
        {
          name: "Apple Saplings",
          description: "Healthy, disease-resistant saplings ready to plant.",
          category: "fruit",
          price: 45.99,
          image_url: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=300"
        },
        {
          name: "Organic Compost",
          description: "Organic compost and micronutrients for better yield.",
          category: "nutrition",
          price: 25.99,
          image_url: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=300"
        }
      ];

      const stmt = db.prepare("INSERT INTO products (name, description, category, price, image_url) VALUES (?, ?, ?, ?, ?)");
      sampleProducts.forEach(product => {
        stmt.run(product.name, product.description, product.category, product.price, product.image_url);
      });
      stmt.finalize();
      console.log('Sample data inserted');
    }
  });
}

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// API Routes

// Authentication Routes

// Register new user
app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password, country } = req.body;

    // Check if user already exists
    db.get("SELECT id FROM users WHERE email = ?", [email], async (err, row) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (row) {
        return res.status(400).json({ message: 'User already exists with this email' });
      }

      // Hash password
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(password, saltRounds);

      // Insert new user
      const insertQuery = `
        INSERT INTO users (first_name, last_name, email, password_hash, phone, country)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      
      db.run(insertQuery, [firstName, lastName, email, passwordHash, phone, country], function(err) {
        if (err) {
          return res.status(500).json({ message: 'Failed to create user' });
        }

        // Generate JWT token
        const token = jwt.sign(
          { userId: this.lastID, email: email },
          JWT_SECRET,
          { expiresIn: '7d' }
        );

        res.status(201).json({
          message: 'User created successfully',
          token: token,
          user: {
            id: this.lastID,
            first_name: firstName,
            last_name: lastName,
            email: email
          }
        });
      });
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Login user
app.post('/api/auth/login', (req, res) => {
  const { email, password, rememberMe } = req.body;

  db.get("SELECT * FROM users WHERE email = ?", [email], async (err, user) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate JWT token
    const tokenExpiry = rememberMe ? '30d' : '7d';
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: tokenExpiry }
    );

    res.json({
      message: 'Login successful',
      token: token,
      user: {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        education: user.education,
        country: user.country,
        state: user.state,
        avatar_path: user.avatar_path
      }
    });
  });
});

// Verify token
app.get('/api/auth/verify', authenticateToken, (req, res) => {
  res.json({ 
    message: 'Token is valid',
    user: req.user 
  });
});

// Forgot password
app.post('/api/auth/forgot-password', (req, res) => {
  const { email } = req.body;

  // Check if user exists
  db.get("SELECT id, first_name FROM users WHERE email = ?", [email], (err, user) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour from now

    // Store reset token
    db.run(
      "INSERT INTO password_reset_tokens (email, token, expires_at) VALUES (?, ?, ?)",
      [email, resetToken, expiresAt.toISOString()],
      function(err) {
        if (err) {
          return res.status(500).json({ message: 'Failed to create reset token' });
        }

        // Send email (in production, implement actual email sending)
        const resetLink = `http://localhost:3000/forgot-password.html?token=${resetToken}&email=${encodeURIComponent(email)}`;
        
        // For demo purposes, we'll just log the link
        console.log(`Password reset link for ${email}: ${resetLink}`);
        
        // In production, send actual email:
        /*
        const mailOptions = {
          from: 'noreply@spower-agriculture.com',
          to: email,
          subject: 'Password Reset - S POWER Agriculture',
          html: `
            <h2>Password Reset Request</h2>
            <p>Hello ${user.first_name},</p>
            <p>You requested a password reset. Click the link below to reset your password:</p>
            <a href="${resetLink}">Reset Password</a>
            <p>This link will expire in 1 hour.</p>
            <p>If you didn't request this, please ignore this email.</p>
          `
        };

        emailTransporter.sendMail(mailOptions, (error, info) => {
          if (error) {
            console.error('Email error:', error);
            return res.status(500).json({ message: 'Failed to send email' });
          }
          res.json({ message: 'Password reset link sent to your email' });
        });
        */

        res.json({ message: 'Password reset link sent to your email' });
      }
    );
  });
});

// Reset password
app.post('/api/auth/reset-password', (req, res) => {
  const { token, email, newPassword } = req.body;

  // Find valid reset token
  db.get(
    "SELECT * FROM password_reset_tokens WHERE token = ? AND email = ? AND used = 0 AND expires_at > datetime('now')",
    [token, email],
    async (err, resetToken) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (!resetToken) {
        return res.status(400).json({ message: 'Invalid or expired reset token' });
      }

      try {
        // Hash new password
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(newPassword, saltRounds);

        // Update user password
        db.run(
          "UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE email = ?",
          [passwordHash, email],
          function(err) {
            if (err) {
              return res.status(500).json({ message: 'Failed to update password' });
            }

            // Mark token as used
            db.run(
              "UPDATE password_reset_tokens SET used = 1 WHERE token = ?",
              [token],
              (err) => {
                if (err) {
                  console.error('Failed to mark token as used:', err);
                }
              }
            );

            res.json({ message: 'Password reset successfully' });
          }
        );
      } catch (error) {
        console.error('Password hashing error:', error);
        res.status(500).json({ message: 'Failed to reset password' });
      }
    }
  );
});

// Get all products
app.get('/api/products', (req, res) => {
  db.all("SELECT * FROM products ORDER BY created_at DESC", (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Get user profile
app.get('/api/profile/:email', (req, res) => {
  const email = req.params.email;
  db.get("SELECT * FROM users WHERE email = ?", [email], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(row || {});
  });
});

// Save/Update user profile
app.post('/api/profile', upload.single('avatar'), (req, res) => {
  const { first_name, last_name, email, phone, address, education, country, state } = req.body;
  const avatar_path = req.file ? req.file.path : null;

  // Check if user exists
  db.get("SELECT id FROM users WHERE email = ?", [email], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }

    if (row) {
      // Update existing user
      const updateQuery = `
        UPDATE users 
        SET first_name = ?, last_name = ?, phone = ?, address = ?, 
            education = ?, country = ?, state = ?, 
            avatar_path = COALESCE(?, avatar_path), updated_at = CURRENT_TIMESTAMP
        WHERE email = ?
      `;
      db.run(updateQuery, [first_name, last_name, phone, address, education, country, state, avatar_path, email], function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ message: 'Profile updated successfully', id: row.id });
      });
    } else {
      // Insert new user
      const insertQuery = `
        INSERT INTO users (first_name, last_name, email, phone, address, education, country, state, avatar_path)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      db.run(insertQuery, [first_name, last_name, email, phone, address, education, country, state, avatar_path], function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ message: 'Profile created successfully', id: this.lastID });
      });
    }
  });
});

// Save contact message
app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body;
  
  db.run("INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)", 
    [name, email, message], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Message sent successfully', id: this.lastID });
  });
});

// Image upload for chatbot (stores under public/uploads and returns URL)
app.post('/api/upload', upload.single('image'), (req, res) => {
  try{
    if(!req.file){ return res.status(400).json({ message: 'No image uploaded' }); }
    const relPath = req.file.path.replace(/\\/g,'/');
    const url = `${req.protocol}://${req.get('host')}/${relPath}`;
    return res.json({ message: 'Uploaded', url });
  }catch(err){
    console.error('Upload error:', err);
    return res.status(500).json({ message: 'Upload failed' });
  }
});

// Get contact messages (admin endpoint)
app.get('/api/admin/messages', (req, res) => {
  db.all("SELECT * FROM contact_messages ORDER BY created_at DESC", (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// AI Chatbot endpoint: uses OpenAI-compatible API if configured, falls back to rule-based
app.post('/api/chat', async (req, res) => {
  try {
    const { message, imageUrl } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ reply: 'Please send a valid question.' });
    }

    const apiKey = process.env.OPENAI_API_KEY || process.env.AI_API_KEY;
    const baseUrl = process.env.OPENAI_BASE_URL || process.env.AI_BASE_URL || 'https://api.openai.com/v1';
    const model = process.env.OPENAI_MODEL || process.env.AI_MODEL || 'gpt-3.5-turbo';

    // Retrieve relevant FAQs to ground the answer
    const relatedFaqs = getRelevantFaqs(message, 3);
    const kbContext = relatedFaqs.length
      ? relatedFaqs.map((f, i) => `${i+1}. Q: ${f.q}\n   A: ${f.a}`).join('\n')
      : '';

    if (apiKey) {
      try {
        const messages = [
          {
            role: 'system',
            content: 'You are Farmer Assistant, a concise and practical agriculture expert. Provide step-by-step, actionable guidance for smallholder farmers in simple English. When possible, include quantities, timing, and caution notes. If the user asks for something unsafe or requires a licensed agronomist, advise caution and suggest contacting local extension services.'
          },
          ...(kbContext ? [{ role: 'system', content: `Use the following farm notes if relevant. If not relevant, ignore them.\n\n${kbContext}` }] : []),
        ];

        // If an image is provided, send a multimodal message (vision-capable models)
        if (imageUrl) {
          messages.push({ role: 'user', content: 'Give a clear, actionable answer. If crop-specific, state assumptions.' });
          messages.push({
            role: 'user',
            content: [
              { type: 'text', text: String(message) },
              { type: 'image_url', image_url: { url: String(imageUrl) } }
            ]
          });
        } else {
          messages.push({ role: 'user', content: 'Give a clear, actionable answer. If crop-specific, state assumptions.' });
          messages.push({ role: 'user', content: String(message) });
        }

        const resp = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({ model, temperature: 0.6, messages })
        });
        if (!resp.ok) throw new Error(`Upstream error ${resp.status}`);
        const data = await resp.json();
        const reply = data?.choices?.[0]?.message?.content?.trim();
        if (reply) return res.json({ reply });
      } catch (aiErr) {
        console.warn('AI provider failed, using fallback:', aiErr.message);
        // continue to fallback
      }
    }

    // Fallback: Basic knowledge base and heuristics
    const userText = String(message).trim().toLowerCase();
    const responses = [
      { k: ['seed', 'variety', 'choose', 'select'], a: 'Choose seeds suited to your climate and season. Check days-to-maturity and disease resistance. For rainfed areas, prefer early maturing, drought‑tolerant varieties.' },
      { k: ['soil', 'ph', 'testing'], a: 'Test soil pH (ideal 6.0–7.0 for most crops). Add compost for structure. If pH < 6, add lime; if > 7.5, add elemental sulfur or organic matter.' },
      { k: ['sow', 'plant', 'spacing', 'germination'], a: 'Sow at the right depth (2–3× seed size) and spacing per crop guide. Keep soil moist (not waterlogged) until germination.' },
      { k: ['water', 'irrigation', 'drip'], a: 'Water early morning. Prefer drip to save water and reduce disease. Deep, infrequent watering encourages strong roots.' },
      { k: ['fertilizer', 'manure', 'compost', 'npk'], a: 'Incorporate well‑decomposed compost before planting. Split N applications: basal + top‑dress at key growth stages. Avoid over‑fertilization to reduce pest/disease pressure.' },
      { k: ['mulch', 'weeds'], a: 'Use organic mulch to suppress weeds, conserve moisture, and regulate soil temperature. Hand‑weed early to prevent seed set.' },
      { k: ['pest', 'insect', 'aphid', 'caterpillar'], a: 'Scout weekly. Encourage beneficial insects. Use neem oil or Bt for caterpillars. Rotate crops and remove infested residues after harvest.' },
      { k: ['disease', 'blight', 'fungus'], a: 'Improve airflow, avoid overhead irrigation late day, sanitize tools. Use copper or bio‑fungicides as per label. Rotate away from related crops for 2–3 seasons.' },
      { k: ['harvest', 'storage', 'post-harvest'], a: 'Harvest at full size but before over‑ripening. Handle gently, shade immediately, pre‑cool if possible. Store at recommended temp/humidity per crop.' },
      { k: ['weather', 'rain', 'temperature', 'frost', 'heat'], a: 'Watch the forecast. In heat waves, irrigate and mulch; for frost, use row covers or irrigate before dawn to protect tender crops.' }
    ];
    let best = null;
    for (const r of responses) {
      if (r.k.some(key => userText.includes(key))) { best = r.a; break; }
    }
    const generic = 'I can help with seeds, soil, watering, fertilizer, pests, disease, and harvesting. Please ask a specific question, e.g., “Best fertilizer schedule for tomatoes?”';
    const reply = best || generic;
    return res.json({ reply });
  } catch (err) {
    console.error('Chat error:', err);
    return res.status(500).json({ reply: 'Sorry, I could not process that right now.' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Database: SQLite (agriculture.db)');
  console.log('API Endpoints:');
  console.log('  GET  /api/products - Get all products');
  console.log('  GET  /api/profile/:email - Get user profile');
  console.log('  POST /api/profile - Save/update user profile');
  console.log('  POST /api/contact - Save contact message');
  console.log('  GET  /api/admin/messages - Get all contact messages');
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('Database connection closed');
    }
    process.exit(0);
  });
});
