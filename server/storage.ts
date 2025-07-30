import { 
  users,
  menuItems,
  settings,
  type User, 
  type InsertUser, 
  type MenuItem, 
  type InsertMenuItem, 
  type UpdateMenuItem, 
  type Settings, 
  type InsertSettings 
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Menu item operations
  getMenuItems(): Promise<MenuItem[]>;
  getMenuItemsByCategory(category: string): Promise<MenuItem[]>;
  getMenuItem(id: string): Promise<MenuItem | undefined>;
  createMenuItem(item: InsertMenuItem): Promise<MenuItem>;
  updateMenuItem(id: string, item: Partial<UpdateMenuItem>): Promise<MenuItem | undefined>;
  deleteMenuItem(id: string): Promise<boolean>;
  reorderMenuItems(items: { id: string; sortOrder: number }[]): Promise<void>;

  // Settings operations
  getSettings(): Promise<Settings | undefined>;
  updateSettings(settings: InsertSettings): Promise<Settings>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    // Initialize database with default data if needed
    this.initializeDefaults();
  }

  private async initializeDefaults() {
    try {
      // Check if admin user exists
      const adminUser = await this.getUserByUsername("admin");
      if (!adminUser) {
        await this.createUser({ username: "admin", password: "admin123" });
      }

      // Check if settings exist
      const existingSettings = await this.getSettings();
      if (!existingSettings) {
        await this.updateSettings({ fontFamily: "Inter" });
      }

      // Check if menu items exist
      const existingItems = await this.getMenuItems();
      if (existingItems.length === 0) {
        await this.addSampleData();
      }
    } catch (error) {
      console.log("Database initialization:", error);
    }
  }

  private async addSampleData() {
    // Sample menu items
    const sampleItems = [
      {
        nameBg: "Бургер класик",
        nameEn: "Classic Burger",
        descriptionBg: "Сочно телешко месо, кашкавал, лук, домати, маруля, сос",
        descriptionEn: "Juicy beef, cheese, onions, tomatoes, lettuce, sauce",
        priceBgn: 14.9,
        priceEur: 7.6,
        category: "menu",
        available: true,
        imageUrl: null
      },
      {
        nameBg: "Чийзбургер",
        nameEn: "Cheeseburger Deluxe",
        descriptionBg: "Двойно телешко месо, чедър, карамелизиран лук, специален сос",
        descriptionEn: "Double beef, cheddar, caramelized onions, special sauce",
        priceBgn: 18.9,
        priceEur: 9.7,
        category: "menu",
        available: true,
        imageUrl: null
      },
      {
        nameBg: "Хот-дог специален",
        nameEn: "Special Hot Dog",
        descriptionBg: "Наденица, карамелизиран лук, кисели краставички, горчица",
        descriptionEn: "Premium sausage, caramelized onions, pickles, mustard",
        priceBgn: 12.9,
        priceEur: 6.6,
        category: "menu",
        available: true,
        imageUrl: null
      },
      {
        nameBg: "Кока-кола",
        nameEn: "Coca-Cola",
        descriptionBg: "Класическа газирана напитка - 330мл",
        descriptionEn: "Classic soft drink - 330ml",
        priceBgn: 3.5,
        priceEur: 1.8,
        category: "drinks",
        available: true,
        imageUrl: null
      },
      {
        nameBg: "Бира",
        nameEn: "Beer",
        descriptionBg: "Студена бира - 500мл",
        descriptionEn: "Cold beer - 500ml",
        priceBgn: 4.5,
        priceEur: 2.3,
        category: "drinks",
        available: true,
        imageUrl: null
      }
    ];

    for (let index = 0; index < sampleItems.length; index++) {
      const item = sampleItems[index];
      await this.createMenuItem({
        ...item,
        priceBgn: item.priceBgn.toString(),
        priceEur: item.priceEur.toString()
      });
    }
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  // Menu item operations
  async getMenuItems(): Promise<MenuItem[]> {
    return await db.select().from(menuItems).orderBy(menuItems.sortOrder);
  }

  async getMenuItemsByCategory(category: string): Promise<MenuItem[]> {
    return await db.select().from(menuItems)
      .where(eq(menuItems.category, category))
      .orderBy(menuItems.sortOrder);
  }

  async getMenuItem(id: string): Promise<MenuItem | undefined> {
    const [item] = await db.select().from(menuItems).where(eq(menuItems.id, id));
    return item || undefined;
  }

  async createMenuItem(insertItem: InsertMenuItem): Promise<MenuItem> {
    // Get max sort order
    const existingItems = await this.getMenuItems();
    const maxOrder = Math.max(0, ...existingItems.map(item => item.sortOrder));
    
    const [menuItem] = await db
      .insert(menuItems)
      .values({
        ...insertItem,
        sortOrder: insertItem.sortOrder ?? maxOrder + 1,
        available: insertItem.available ?? true
      })
      .returning();
    return menuItem;
  }

  async updateMenuItem(id: string, updateData: Partial<UpdateMenuItem>): Promise<MenuItem | undefined> {
    // Convert numeric prices to strings for database
    const dbUpdateData = { ...updateData };
    if (updateData.priceBgn !== undefined) {
      dbUpdateData.priceBgn = updateData.priceBgn.toString();
    }
    if (updateData.priceEur !== undefined) {
      dbUpdateData.priceEur = updateData.priceEur.toString();
    }
    
    const [updatedItem] = await db
      .update(menuItems)
      .set(dbUpdateData)
      .where(eq(menuItems.id, id))
      .returning();
    return updatedItem || undefined;
  }

  async deleteMenuItem(id: string): Promise<boolean> {
    const result = await db.delete(menuItems).where(eq(menuItems.id, id));
    return true; // Drizzle doesn't return rowCount for deletes, assume success
  }

  async reorderMenuItems(items: { id: string; sortOrder: number }[]): Promise<void> {
    for (const { id, sortOrder } of items) {
      await db
        .update(menuItems)
        .set({ sortOrder })
        .where(eq(menuItems.id, id));
    }
  }

  // Settings operations
  async getSettings(): Promise<Settings | undefined> {
    const [setting] = await db.select().from(settings).limit(1);
    return setting || undefined;
  }

  async updateSettings(settingsData: InsertSettings): Promise<Settings> {
    // Check if settings exist
    const existingSetting = await this.getSettings();
    
    if (existingSetting) {
      const [updatedSetting] = await db
        .update(settings)
        .set(settingsData)
        .where(eq(settings.id, existingSetting.id))
        .returning();
      return updatedSetting;
    } else {
      const [newSetting] = await db
        .insert(settings)
        .values(settingsData)
        .returning();
      return newSetting;
    }
  }
}

export const storage = new DatabaseStorage();
