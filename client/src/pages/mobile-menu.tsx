import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/useWebSocket";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Utensils, Image } from "lucide-react";
import type { MenuItem } from "@shared/schema";
import logoImage from "@/assets/logo.png";

export default function MobileMenu() {
  const [activeCategory, setActiveCategory] = useState("menu");
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  
  // Initialize WebSocket for real-time updates
  useWebSocket();

  const { data: menuItems = [] } = useQuery({
    queryKey: ["/api/menu-items"],
    // Remove refetchInterval as WebSocket will handle updates
  });

  const { data: settings } = useQuery({
    queryKey: ["/api/settings"],
    refetchInterval: 30000,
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

  const handleImageError = (itemId: string) => {
    setImageErrors(prev => ({ ...prev, [itemId]: true }));
  };

  const allItems = (menuItems as MenuItem[]).filter((item: MenuItem) => item.category === activeCategory);
  
  // Sort available items by sort order
  const availableItems = allItems
    .filter((item: MenuItem) => item.available)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  
  // Sort unavailable items by sort order
  const unavailableItems = allItems
    .filter((item: MenuItem) => !item.available)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="min-h-screen">
      <div className="max-w-md mx-auto">
        {/* Mobile Header */}
        <div className="text-center py-8 px-4">
          <div className="flex justify-center mb-6">
            <img src={logoImage} alt="Meat & Bottles Logo" className="w-24 h-24 object-contain" />
          </div>
        </div>

        {/* Category Tabs for Mobile */}
        <Tabs value={activeCategory} onValueChange={setActiveCategory} className="px-4">
          <TabsList className="w-full bg-secondary-dark border-gray-700 mb-6">
            <TabsTrigger 
              value="menu" 
              className="flex-1 data-[state=active]:bg-accent-gold data-[state=active]:text-black"
            >
              МЕНЮ
            </TabsTrigger>
            <TabsTrigger 
              value="drinks" 
              className="flex-1 data-[state=active]:bg-accent-gold data-[state=active]:text-black"
            >
              НАПИТКИ
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeCategory}>
            {/* Available Items */}
            <div className="space-y-4 mb-8">
              {availableItems.map((item: MenuItem) => (
                <Card key={item.id} className="bg-secondary-dark border-gray-700 shadow-lg">
                  <CardContent className="p-0">
                    <div className="flex h-32">
                      {/* Image Container - Fixed Size */}
                      <div className="w-32 h-32 flex-shrink-0">
                        {item.imageUrl && !imageErrors[item.id] ? (
                          <img
                            src={item.imageUrl}
                            alt={item.nameEn}
                            className="w-full h-full object-cover rounded-l-lg"
                            onError={() => handleImageError(item.id)}
                          />
                        ) : (
                          <div className="w-full h-full bg-gray-600 flex items-center justify-center rounded-l-lg">
                            <Utensils className="text-gray-400 text-lg" />
                          </div>
                        )}
                      </div>
                      
                      {/* Content Container - Equal Size to Image */}
                      <div className="flex-1 h-32 bg-gray-800 flex flex-col justify-between p-4 rounded-r-lg">
                        {/* Names and Prices */}
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-bold text-accent-gold text-lg leading-tight">
                              {item.nameBg}
                            </h3>
                            <p className="text-accent-gold text-sm font-semibold">
                              {item.nameEn}
                            </p>
                          </div>
                          <div className="text-right ml-4 flex-shrink-0">
                            <div className="text-accent-gold font-bold text-lg">
                              {item.priceBgn} ЛВ
                            </div>
                            <div className="text-accent-gold font-bold text-sm">
                              {item.priceEur} €
                            </div>
                          </div>
                        </div>
                        
                        {/* Description Section */}
                        <div className="mt-2">
                          <p className="text-white text-sm mb-1 leading-tight line-clamp-2">
                            {item.descriptionBg}
                          </p>
                          <p className="text-gray-300 text-xs leading-tight line-clamp-1">
                            {item.descriptionEn}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Unavailable Items */}
            {unavailableItems.length > 0 && (
              <div className="space-y-4 mb-8">
                <h3 className="text-text-secondary text-sm font-semibold px-2">
                  Временно изчерпани • Temporarily Out of Stock
                </h3>
                {unavailableItems.map((item: MenuItem) => (
                  <Card key={item.id} className="bg-secondary-dark border-gray-700 shadow-lg opacity-60">
                    <CardContent className="p-0">
                      <div className="flex h-32">
                        {/* Image Container - Fixed Size */}
                        <div className="relative w-32 h-32 flex-shrink-0">
                          {item.imageUrl && !imageErrors[item.id] ? (
                            <img
                              src={item.imageUrl}
                              alt={item.nameEn}
                              className="w-full h-full object-cover rounded-l-lg grayscale"
                              onError={() => handleImageError(item.id)}
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-600 flex items-center justify-center rounded-l-lg">
                              <Utensils className="text-gray-400 text-lg" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-br from-black/70 via-black/50 to-transparent flex items-center justify-center rounded-l-lg">
                            <div className="bg-red-600/90 backdrop-blur-sm rounded-lg px-2 py-1 text-center">
                              <span className="text-white text-xs font-bold block">
                                ВРЕМЕННО
                              </span>
                              <span className="text-white text-xs font-bold block">
                                ИЗЧЕРПАН
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        {/* Content Container - Equal Size to Image */}
                        <div className="flex-1 h-32 bg-gray-800 flex flex-col justify-between p-4 rounded-r-lg relative overflow-hidden">
                          {/* Unavailable Badge */}
                          <div className="absolute top-2 right-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full">
                            ИЗЧЕРПАН
                          </div>
                          
                          {/* Names and Prices - Dimmed but Clean */}
                          <div className="flex justify-between items-start opacity-60">
                            <div className="flex-1">
                              <h3 className="font-bold text-white text-lg leading-tight">
                                {item.nameBg}
                              </h3>
                              <p className="text-gray-300 text-sm font-semibold">
                                {item.nameEn}
                              </p>
                            </div>
                            <div className="text-right ml-4 flex-shrink-0">
                              <div className="text-gray-400 font-bold text-lg">
                                {item.priceBgn} ЛВ
                              </div>
                              <div className="text-gray-400 font-bold text-sm">
                                {item.priceEur} €
                              </div>
                            </div>
                          </div>
                          
                          {/* Description Section - Clean and Dimmed */}
                          <div className="mt-2 opacity-50">
                            <p className="text-gray-300 text-sm mb-1 leading-tight line-clamp-2">
                              {item.descriptionBg}
                            </p>
                            <p className="text-gray-400 text-xs leading-tight line-clamp-1">
                              {item.descriptionEn}
                            </p>
                          </div>
                          
                          {/* Subtle Diagonal Pattern Overlay */}
                          <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-black/10 pointer-events-none"></div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {allItems.length === 0 && (
              <div className="text-center py-12">
                <div className="text-text-secondary mb-4">
                  No {activeCategory === 'menu' ? 'menu' : 'drink'} items available
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>



        {/* Auto-refresh indicator for mobile */}
        <div className="fixed bottom-4 right-4">
          <div className="bg-secondary-dark rounded-full px-3 py-2 flex items-center space-x-2 shadow-lg">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-text-secondary text-xs">Live</span>
          </div>
        </div>
      </div>
    </div>
  );
}
