import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import multer from "multer";
import path from "path";
import { Client } from "@replit/object-storage";
import { insertMenuItemSchema, updateMenuItemSchema, insertSettingsSchema } from "@shared/schema";
import { z } from "zod";

// Create PostgreSQL session store
const PgSession = connectPgSimple(session);

// Initialize Replit Object Storage client with error handling and retry logic
let objectStorage: Client | null = null;
let objectStorageInitialized = false;

async function initializeObjectStorage(): Promise<void> {
  // Check if object storage environment variables are set
  if (!process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID) {
    console.warn('Object storage environment variables not set. Object storage features will be disabled.');
    objectStorageInitialized = false;
    return;
  }

  const maxRetries = 3;
  let retries = 0;
  
  while (retries < maxRetries && !objectStorageInitialized) {
    try {
      objectStorage = new Client();
      // Test that object storage is working by attempting a simple operation
      try {
        // This will validate the client is properly configured
        await objectStorage.list({ prefix: 'test' });
        objectStorageInitialized = true;
        console.log('Object storage initialized successfully');
        break;
      } catch (testError) {
        // If list fails, treat as initialization failure
        throw testError;
      }
    } catch (error) {
      retries++;
      console.warn(`Object storage initialization attempt ${retries}/${maxRetries} failed:`, error);
      
      if (retries < maxRetries) {
        // Wait before retrying with exponential backoff
        await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, retries - 1)));
      }
    }
  }
  
  if (!objectStorageInitialized) {
    console.error('Object storage initialization failed after all retries. Object storage features will be disabled.');
  }
}

// Configure multer for image uploads (store in memory for Object Storage or disk for fallback)
import fs from 'fs';

// Ensure uploads directory exists for fallback
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// WebSocket clients tracking
let wsClients: Set<any> = new Set();

// Broadcast updates to all connected clients
function broadcastUpdate(type: string, data: any) {
  const message = JSON.stringify({ type, data });
  wsClients.forEach(client => {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(message);
    }
  });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize object storage with retry logic
  await initializeObjectStorage();
  
  // Trust proxy for deployment environments
  app.set('trust proxy', 1);
  
  // Configure persistent session storage for production autoscale deployment
  const sessionStore = process.env.DATABASE_URL 
    ? new PgSession({
        conString: process.env.DATABASE_URL,
        tableName: 'session',
        createTableIfMissing: true
      })
    : undefined; // Fallback to memory store only in development without DATABASE_URL

  // Session configuration optimized for production autoscale deployment
  app.use(session({
    store: sessionStore,
    secret: process.env.SESSION_SECRET || 'meat-and-bottles-secret-key-' + Date.now(),
    resave: false,
    saveUninitialized: false, // Changed to false for production (better security and performance)
    cookie: { 
      secure: process.env.NODE_ENV === 'production', // Use secure cookies in production
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'lax',
      domain: undefined // Let browser set domain automatically
    },
    name: 'meat-bottles-session' // Custom session name
  }));

  // Serve local uploads for backward compatibility and fallback
  app.get('/uploads/:filename', (req, res) => {
    const filename = req.params.filename;
    const filePath = path.join(uploadsDir, filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Image not found" });
    }
    
    // Determine content type from filename extension
    const ext = path.extname(filename).toLowerCase();
    let contentType = 'image/jpeg'; // default
    if (ext === '.png') contentType = 'image/png';
    else if (ext === '.gif') contentType = 'image/gif';
    else if (ext === '.webp') contentType = 'image/webp';
    
    res.setHeader('Content-Type', contentType);
    res.sendFile(filePath);
  });

  // Serve images from Object Storage (conditional on initialization)
  app.get('/api/images/:filename', async (req, res) => {
    if (!objectStorageInitialized || !objectStorage) {
      return res.status(503).json({ message: "Object storage not available" });
    }
    
    try {
      const filename = req.params.filename;
      
      // Download image from Object Storage
      const result = await objectStorage.downloadAsBytes(filename);
      const imageBuffer = result.ok ? result.value[0] : null;
      
      if (!imageBuffer) {
        return res.status(404).json({ message: "Image not found" });
      }
      
      // Determine content type from filename extension
      const ext = path.extname(filename).toLowerCase();
      let contentType = 'image/jpeg'; // default
      if (ext === '.png') contentType = 'image/png';
      else if (ext === '.gif') contentType = 'image/gif';
      else if (ext === '.webp') contentType = 'image/webp';
      
      res.set('Content-Type', contentType);
      res.set('Content-Length', imageBuffer.length.toString());
      res.send(imageBuffer);
    } catch (error) {
      console.error('Error serving image:', error);
      res.status(404).json({ message: "Image not found" });
    }
  });

  // Authentication middleware
  const requireAuth = (req: any, res: any, next: any) => {
    console.log('Auth check - Session:', req.session?.userId ? 'EXISTS' : 'MISSING');
    console.log('Auth check - Session data:', req.session);
    
    if (!req.session?.userId) {
      return res.status(401).json({ message: "Unauthorized", debug: { hasSession: !!req.session, userId: req.session?.userId } });
    }
    next();
  };

  // Auth routes
  app.post('/api/auth/login', async (req, res) => {
    try {
      console.log('Login attempt for:', req.body.username);
      console.log('Session before login:', req.session);
      
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);
      
      if (!user || user.password !== password) {
        console.log('Invalid credentials for user:', username);
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Force session regeneration for deployment
      req.session.regenerate((err) => {
        if (err) {
          console.error('Session regeneration error:', err);
          return res.status(500).json({ message: "Session error" });
        }
        
        (req.session as any).userId = user.id;
        req.session.save((err) => {
          if (err) {
            console.error('Session save error:', err);
            return res.status(500).json({ message: "Session save error" });
          }
          
          console.log('Login successful, session userId set to:', user.id);
          console.log('Session after login:', req.session);
          res.json({ user: { id: user.id, username: user.username } });
        });
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: "Login failed", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out" });
    });
  });

  app.get('/api/auth/me', requireAuth, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ user: { id: user.id, username: user.username } });
    } catch (error) {
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  // Menu item routes
  app.get('/api/menu-items', async (req, res) => {
    try {
      const category = req.query.category as string;
      const items = category 
        ? await storage.getMenuItemsByCategory(category)
        : await storage.getMenuItems();
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch menu items" });
    }
  });

  app.get('/api/menu-items/:id', async (req, res) => {
    try {
      const item = await storage.getMenuItem(req.params.id);
      if (!item) {
        return res.status(404).json({ message: "Menu item not found" });
      }
      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch menu item" });
    }
  });

  app.post('/api/menu-items', requireAuth, upload.single('image'), async (req, res) => {
    try {
      console.log('Raw body:', req.body);
      console.log('File uploaded:', req.file ? req.file.filename : 'none');
      
      // Handle image upload to Object Storage or local fallback
      let imageUrl = null;
      if (req.file) {
        const fileExtension = path.extname(req.file.originalname);
        const filename = `menu-item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}${fileExtension}`;
        
        if (objectStorageInitialized && objectStorage) {
          try {
            // Upload to Object Storage
            await objectStorage.uploadFromBytes(filename, req.file.buffer);
            imageUrl = `/api/images/${filename}`;
          } catch (error) {
            console.error('Failed to upload image to object storage:', error);
            // Fall back to local storage
            const localPath = path.join(uploadsDir, filename);
            fs.writeFileSync(localPath, req.file.buffer);
            imageUrl = `/uploads/${filename}`;
          }
        } else {
          // Use local file storage as fallback
          const localPath = path.join(uploadsDir, filename);
          fs.writeFileSync(localPath, req.file.buffer);
          imageUrl = `/uploads/${filename}`;
        }
      }

      // Parse form data properly - multipart forms send strings that may need conversion
      const formData = {
        nameBg: req.body.nameBg || '',
        nameEn: req.body.nameEn || '',
        descriptionBg: req.body.descriptionBg || '',
        descriptionEn: req.body.descriptionEn || '',
        priceBgn: req.body.priceBgn || '0',
        priceEur: req.body.priceEur || '0',
        category: req.body.category || 'menu',
        available: req.body.available !== undefined ? (req.body.available === 'true' || req.body.available === true || req.body.available === 'on') : true,
        imageUrl: imageUrl
      };
      
      // Validation check - reject empty required fields
      if (!formData.nameBg || !formData.nameEn || !formData.descriptionBg || !formData.descriptionEn) {
        return res.status(400).json({ 
          message: "All fields are required", 
          debug: { received: formData, body: req.body }
        });
      }
      
      console.log('Processed form data:', formData);
      
      const data = insertMenuItemSchema.parse(formData);
      console.log('Validated data:', data);
      
      const item = await storage.createMenuItem(data);
      console.log('Created item:', item);
      
      broadcastUpdate('menu-items-updated', await storage.getMenuItems());
      res.status(201).json(item);
    } catch (error) {
      console.error('Error creating menu item:', error);
      if (error instanceof z.ZodError) {
        console.error('Validation errors:', error.errors);
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create menu item", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.put('/api/menu-items/:id', requireAuth, upload.single('image'), async (req, res) => {
    try {
      console.log('Update raw body:', req.body);
      console.log('Update file:', req.file ? req.file.filename : 'none');
      
      // Handle image upload to Object Storage or local fallback if new image provided
      let imageUrl;
      if (req.file) {
        const fileExtension = path.extname(req.file.originalname);
        const filename = `menu-item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}${fileExtension}`;
        
        // Clean up existing image if updating
        const existingItem = await storage.getMenuItem(req.params.id);
        if (existingItem && existingItem.imageUrl) {
          if (existingItem.imageUrl.startsWith('/api/images/') && objectStorageInitialized && objectStorage) {
            // Delete from Object Storage
            const oldFilename = existingItem.imageUrl.split('/api/images/')[1];
            try {
              await objectStorage.delete(oldFilename);
            } catch (error) {
              console.log('Could not delete old image from object storage:', oldFilename);
            }
          } else if (existingItem.imageUrl.startsWith('/uploads/')) {
            // Delete from local storage
            const oldFilename = existingItem.imageUrl.split('/uploads/')[1];
            const oldPath = path.join(uploadsDir, oldFilename);
            try {
              if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            } catch (error) {
              console.log('Could not delete old local image:', oldFilename);
            }
          }
        }
        
        if (objectStorageInitialized && objectStorage) {
          try {
            // Upload new image to Object Storage
            await objectStorage.uploadFromBytes(filename, req.file.buffer);
            imageUrl = `/api/images/${filename}`;
          } catch (error) {
            console.error('Failed to upload to object storage, using local fallback:', error);
            // Fall back to local storage
            const localPath = path.join(uploadsDir, filename);
            fs.writeFileSync(localPath, req.file.buffer);
            imageUrl = `/uploads/${filename}`;
          }
        } else {
          // Use local file storage as fallback
          const localPath = path.join(uploadsDir, filename);
          fs.writeFileSync(localPath, req.file.buffer);
          imageUrl = `/uploads/${filename}`;
        }
      }
      
      // Parse form data properly for updates
      const formData = {
        id: req.params.id,
        ...(req.body.nameBg && { nameBg: req.body.nameBg }),
        ...(req.body.nameEn && { nameEn: req.body.nameEn }),
        ...(req.body.descriptionBg && { descriptionBg: req.body.descriptionBg }),
        ...(req.body.descriptionEn && { descriptionEn: req.body.descriptionEn }),
        ...(req.body.priceBgn && { priceBgn: req.body.priceBgn }),
        ...(req.body.priceEur && { priceEur: req.body.priceEur }),
        ...(req.body.category && { category: req.body.category }),
        ...(req.body.available !== undefined && { available: req.body.available === 'true' || req.body.available === true || req.body.available === 'on' }),
        ...(imageUrl && { imageUrl: imageUrl })
      };
      
      console.log('Processed update data:', formData);
      
      const updateData = updateMenuItemSchema.parse(formData);
      
      const item = await storage.updateMenuItem(req.params.id, updateData);
      if (!item) {
        return res.status(404).json({ message: "Menu item not found" });
      }
      broadcastUpdate('menu-items-updated', await storage.getMenuItems());
      res.json(item);
    } catch (error) {
      console.error('Update error:', error);
      if (error instanceof z.ZodError) {
        console.error('Update validation errors:', error.errors);
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update menu item", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.delete('/api/menu-items/:id', requireAuth, async (req, res) => {
    try {
      // Get item to potentially clean up image
      const item = await storage.getMenuItem(req.params.id);
      if (item && item.imageUrl) {
        if (item.imageUrl.startsWith('/api/images/') && objectStorageInitialized && objectStorage) {
          // Delete from Object Storage
          const filename = item.imageUrl.split('/api/images/')[1];
          try {
            await objectStorage.delete(filename);
          } catch (error) {
            console.log('Could not delete image from object storage:', filename);
          }
        } else if (item.imageUrl.startsWith('/uploads/')) {
          // Delete from local storage
          const filename = item.imageUrl.split('/uploads/')[1];
          const filePath = path.join(uploadsDir, filename);
          try {
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          } catch (error) {
            console.log('Could not delete local image:', filename);
          }
        }
      }
      
      const deleted = await storage.deleteMenuItem(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Menu item not found" });
      }
      broadcastUpdate('menu-items-updated', await storage.getMenuItems());
      res.json({ message: "Menu item deleted" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete menu item" });
    }
  });

  app.post('/api/menu-items/reorder', requireAuth, async (req, res) => {
    try {
      const { items } = req.body;
      await storage.reorderMenuItems(items);
      broadcastUpdate('menu-items-updated', await storage.getMenuItems());
      res.json({ message: "Items reordered" });
    } catch (error) {
      res.status(500).json({ message: "Failed to reorder items" });
    }
  });

  // Settings routes
  app.get('/api/settings', async (req, res) => {
    try {
      const settings = await storage.getSettings();
      res.json(settings || { fontFamily: 'Inter' });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  app.put('/api/settings', requireAuth, async (req, res) => {
    try {
      const data = insertSettingsSchema.parse(req.body);
      const settings = await storage.updateSettings(data);
      res.json(settings);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  const httpServer = createServer(app);
  
  // Setup WebSocket server
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws) => {
    wsClients.add(ws);
    console.log('WebSocket client connected');
    
    ws.on('close', () => {
      wsClients.delete(ws);
      console.log('WebSocket client disconnected');
    });
    
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      wsClients.delete(ws);
    });
  });
  
  return httpServer;
}
