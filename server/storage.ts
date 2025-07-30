import { type User, type InsertUser, type MenuItem, type InsertMenuItem, type UpdateMenuItem, type Settings, type InsertSettings } from "@shared/schema";
import { randomUUID } from "crypto";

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

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private menuItems: Map<string, MenuItem>;
  private settings: Settings | undefined;

  constructor() {
    this.users = new Map();
    this.menuItems = new Map();
    this.settings = undefined;
    
    // Create default admin user
    this.createUser({ username: "admin", password: "admin123" });
    
    // Create default settings
    this.updateSettings({ fontFamily: "Inter" });
    
    // Add sample menu items
    this.addSampleData();
  }

  private addSampleData() {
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

    sampleItems.forEach((item, index) => {
      const id = randomUUID();
      const menuItem: MenuItem = {
        ...item,
        id,
        sortOrder: index,
        priceBgn: item.priceBgn.toString(),
        priceEur: item.priceEur.toString()
      };
      this.menuItems.set(id, menuItem);
    });
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Menu item operations
  async getMenuItems(): Promise<MenuItem[]> {
    return Array.from(this.menuItems.values()).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getMenuItemsByCategory(category: string): Promise<MenuItem[]> {
    return Array.from(this.menuItems.values())
      .filter(item => item.category === category)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getMenuItem(id: string): Promise<MenuItem | undefined> {
    return this.menuItems.get(id);
  }

  async createMenuItem(insertItem: InsertMenuItem): Promise<MenuItem> {
    const id = randomUUID();
    const maxOrder = Math.max(0, ...Array.from(this.menuItems.values()).map(item => item.sortOrder));
    const menuItem: MenuItem = { 
      ...insertItem, 
      id, 
      sortOrder: maxOrder + 1,
      priceBgn: insertItem.priceBgn.toString(),
      priceEur: insertItem.priceEur.toString(),
      imageUrl: insertItem.imageUrl || null,
      available: insertItem.available ?? true
    };
    this.menuItems.set(id, menuItem);
    return menuItem;
  }

  async updateMenuItem(id: string, updateData: Partial<UpdateMenuItem>): Promise<MenuItem | undefined> {
    const existingItem = this.menuItems.get(id);
    if (!existingItem) return undefined;

    const updatedItem: MenuItem = { 
      ...existingItem, 
      ...updateData,
      priceBgn: updateData.priceBgn ? updateData.priceBgn.toString() : existingItem.priceBgn,
      priceEur: updateData.priceEur ? updateData.priceEur.toString() : existingItem.priceEur,
      available: updateData.available !== undefined ? updateData.available : existingItem.available
    };
    this.menuItems.set(id, updatedItem);
    return updatedItem;
  }

  async deleteMenuItem(id: string): Promise<boolean> {
    return this.menuItems.delete(id);
  }

  async reorderMenuItems(items: { id: string; sortOrder: number }[]): Promise<void> {
    for (const { id, sortOrder } of items) {
      const item = this.menuItems.get(id);
      if (item) {
        this.menuItems.set(id, { ...item, sortOrder });
      }
    }
  }

  // Settings operations
  async getSettings(): Promise<Settings | undefined> {
    return this.settings;
  }

  async updateSettings(settingsData: InsertSettings): Promise<Settings> {
    const id = this.settings?.id || randomUUID();
    const fontFamily = settingsData.fontFamily || "Inter";
    this.settings = { id, fontFamily };
    return this.settings;
  }
}

export const storage = new MemStorage();
