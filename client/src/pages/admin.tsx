import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/useWebSocket";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Settings, LogOut, Utensils, Monitor, Smartphone, ExternalLink, Menu, X } from "lucide-react";
import logoImage from "@/assets/logo.png";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import MenuItemCard from "@/components/menu-item-card";
import MenuItemForm from "@/components/menu-item-form";
import SettingsModal from "@/components/settings-modal";
import type { MenuItem } from "@shared/schema";

export default function Admin() {
  const [activeCategory, setActiveCategory] = useState("menu");
  const [editingItem, setEditingItem] = useState<MenuItem | undefined>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const { logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Initialize WebSocket for real-time updates
  useWebSocket();

  const { data: menuItems = [], isLoading } = useQuery({
    queryKey: ["/api/menu-items"],
  });

  const { data: settings } = useQuery({
    queryKey: ["/api/settings"],
  });

  // Apply font family from settings
  useEffect(() => {
    const fontFamily = (settings as any)?.fontFamily;
    if (fontFamily) {
      document.documentElement.style.setProperty('--font-family', fontFamily);
      // Load Google Font
      const link = document.createElement('link');
      link.href = `https://fonts.googleapis.com/css2?family=${fontFamily.replace(' ', '+')}&display=swap`;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
  }, [settings]);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const nav = document.querySelector('nav');
      if (isMobileMenuOpen && nav && !nav.contains(event.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMobileMenuOpen]);

  const createItemMutation = useMutation({
    mutationFn: async (data: { formData: any; image: File | null }) => {
      console.log('Creating item with:', data);
      
      const formData = new FormData();
      Object.keys(data.formData).forEach(key => {
        const value = data.formData[key];
        console.log(`Appending ${key}: ${value}`);
        formData.append(key, value);
      });
      if (data.image) {
        console.log('Appending image:', data.image.name);
        formData.append('image', data.image);
      }
      
      await apiRequest("POST", "/api/menu-items", formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      toast({ title: "Success", description: "Menu item created successfully" });
    },
    onError: (error) => {
      console.error('Create mutation error:', error);
      toast({ title: "Error", description: "Failed to create menu item", variant: "destructive" });
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: async (data: { id: string; formData: any; image: File | null }) => {
      const formData = new FormData();
      Object.keys(data.formData).forEach(key => {
        formData.append(key, data.formData[key]);
      });
      if (data.image) {
        formData.append('image', data.image);
      }
      await apiRequest("PUT", `/api/menu-items/${data.id}`, formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      toast({ title: "Success", description: "Menu item updated successfully" });
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/menu-items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      toast({ title: "Success", description: "Menu item deleted successfully" });
    },
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: async (data: { id: string; available: boolean; item: MenuItem }) => {
      const formData = new FormData();
      formData.append('available', data.available.toString());
      
      await apiRequest("PUT", `/api/menu-items/${data.id}`, formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (items: { id: string; sortOrder: number }[]) => {
      await apiRequest("POST", "/api/menu-items/reorder", { items });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
    },
  });

  const filteredItems = (menuItems as MenuItem[]).filter((item: MenuItem) => item.category === activeCategory);

  const handleSaveItem = async (formData: any, image: File | null) => {
    if (editingItem) {
      await updateItemMutation.mutateAsync({ 
        id: editingItem.id, 
        formData, 
        image 
      });
    } else {
      await createItemMutation.mutateAsync({ formData, image });
    }
  };

  const handleMoveItem = (id: string, direction: 'up' | 'down') => {
    const currentIndex = filteredItems.findIndex((item: MenuItem) => item.id === id);
    if (
      (direction === 'up' && currentIndex === 0) ||
      (direction === 'down' && currentIndex === filteredItems.length - 1)
    ) {
      return;
    }

    const newItems = [...filteredItems];
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    
    // Swap items
    [newItems[currentIndex], newItems[targetIndex]] = [newItems[targetIndex], newItems[currentIndex]];
    
    // Update sort orders
    const reorderData = newItems.map((item, index) => ({
      id: item.id,
      sortOrder: index
    }));
    
    reorderMutation.mutate(reorderData);
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <nav className="bg-secondary-dark border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center">
              <img src={logoImage} alt="Meat & Bottles Logo" className="w-12 h-12 object-contain" />
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-4">
              {/* Navigation to Display Pages */}
              <div className="flex items-center space-x-2 border-r border-gray-600 pr-4">
                <Button
                  variant="ghost"
                  onClick={() => window.open('/digital-board', '_blank')}
                  className="text-text-secondary hover:text-white"
                  title="Open Digital Board (TV Display)"
                >
                  <Monitor className="w-4 h-4 mr-2" />
                  TV Display
                  <ExternalLink className="w-3 h-3 ml-1" />
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => window.open('/mobile-menu', '_blank')}
                  className="text-text-secondary hover:text-white"
                  title="Open Mobile Menu"
                >
                  <Smartphone className="w-4 h-4 mr-2" />
                  Mobile Menu
                  <ExternalLink className="w-3 h-3 ml-1" />
                </Button>
              </div>
              
              {/* Settings and Logout */}
              <Button
                variant="ghost"
                onClick={() => setIsSettingsOpen(true)}
                className="text-text-secondary hover:text-white"
              >
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Button>
              <Button
                variant="ghost"
                onClick={() => logout()}
                className="text-text-secondary hover:text-white"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <Button
                variant="ghost"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="text-text-secondary hover:text-white"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </Button>
            </div>
          </div>
          
          {/* Mobile Menu Dropdown */}
          {isMobileMenuOpen && (
            <div className="md:hidden">
              <div className="px-2 pt-2 pb-3 space-y-1 border-t border-gray-700 bg-secondary-dark">
                <Button
                  variant="ghost"
                  onClick={() => {
                    window.open('/digital-board', '_blank');
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full justify-start text-white hover:text-white hover:bg-gray-700"
                >
                  <Monitor className="w-4 h-4 mr-3" />
                  TV Display
                  <ExternalLink className="w-3 h-3 ml-2" />
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    window.open('/mobile-menu', '_blank');
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full justify-start text-white hover:text-white hover:bg-gray-700"
                >
                  <Smartphone className="w-4 h-4 mr-3" />
                  Mobile Menu
                  <ExternalLink className="w-3 h-3 ml-2" />
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setIsSettingsOpen(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full justify-start text-white hover:text-white hover:bg-gray-700"
                >
                  <Settings className="w-4 h-4 mr-3" />
                  Settings
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    logout();
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full justify-start text-white hover:text-white hover:bg-gray-700"
                >
                  <LogOut className="w-4 h-4 mr-3" />
                  Logout
                </Button>
              </div>
            </div>
          )}
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Menu Management</h1>
            <p className="text-text-secondary">Manage your digital menu items and settings</p>
          </div>
          <Button
            onClick={() => {
              setEditingItem(undefined);
              setIsFormOpen(true);
            }}
            className="bg-accent-gold text-black font-semibold hover:bg-yellow-500 mt-4 md:mt-0"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Item
          </Button>
        </div>

        {/* Category Tabs */}
        <Tabs value={activeCategory} onValueChange={setActiveCategory} className="mb-6">
          <TabsList className="bg-secondary-dark border-gray-700">
            <TabsTrigger value="menu" className="data-[state=active]:bg-accent-gold data-[state=active]:text-black">
              Menu Items
            </TabsTrigger>
            <TabsTrigger value="drinks" className="data-[state=active]:bg-accent-gold data-[state=active]:text-black">
              Drinks
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeCategory} className="mt-6">
            {isLoading ? (
              <div className="text-center py-8">
                <div className="text-text-secondary">Loading menu items...</div>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-text-secondary mb-4">No {activeCategory} items found</div>
                <Button
                  onClick={() => {
                    setEditingItem(undefined);
                    setIsFormOpen(true);
                  }}
                  className="bg-accent-gold text-black hover:bg-yellow-500"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add First Item
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredItems.map((item: MenuItem, index: number) => (
                  <MenuItemCard
                    key={item.id}
                    item={item}
                    onEdit={(item) => {
                      setEditingItem(item);
                      setIsFormOpen(true);
                    }}
                    onDelete={(id) => deleteItemMutation.mutate(id)}
                    onToggleAvailability={(id, available) => 
                      toggleAvailabilityMutation.mutate({ id, available, item })
                    }
                    onMoveUp={(id) => handleMoveItem(id, 'up')}
                    onMoveDown={(id) => handleMoveItem(id, 'down')}
                    isFirst={index === 0}
                    isLast={index === filteredItems.length - 1}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Modals */}
      <MenuItemForm
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        item={editingItem}
        onSave={handleSaveItem}
      />
      
      <SettingsModal
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
      />
    </div>
  );
}
