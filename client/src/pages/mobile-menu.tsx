import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Utensils, Image, QrCode } from "lucide-react";
import type { MenuItem } from "@shared/schema";
import logoImage from "@/assets/logo.png";

export default function MobileMenu() {
  const [activeCategory, setActiveCategory] = useState("menu");
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const { data: menuItems = [] } = useQuery({
    queryKey: ["/api/menu-items"],
    refetchInterval: 30000, // Refresh every 30 seconds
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

  const filteredItems = (menuItems as MenuItem[]).filter((item: MenuItem) => item.category === activeCategory);
  const availableItems = filteredItems.filter((item: MenuItem) => item.available);
  const unavailableItems = filteredItems.filter((item: MenuItem) => !item.available);

  return (
    <div className="min-h-screen">
      <div className="max-w-md mx-auto">
        {/* Mobile Header */}
        <div className="text-center py-8 px-4">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 overflow-hidden">
            <img src={logoImage} alt="Meat & Bottles Logo" className="w-12 h-12 object-contain" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">MEAT & BOTTLES</h1>
          <p className="text-text-secondary">DIGITAL MENU</p>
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
                    <div className="flex">
                      <div className="w-24 h-24 flex-shrink-0">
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
                      
                      <div className="flex-1 p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex-1">
                            <h3 className="font-bold text-accent-gold text-lg leading-tight">
                              {item.nameBg}
                            </h3>
                            <p className="text-text-secondary text-sm">
                              {item.nameEn}
                            </p>
                          </div>
                          <div className="text-right ml-4 flex-shrink-0">
                            <div className="text-accent-gold font-bold text-lg">
                              {item.priceBgn} ЛВ
                            </div>
                          </div>
                        </div>
                        <p className="text-text-secondary text-sm line-clamp-2">
                          {item.descriptionBg}
                        </p>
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
                  Temporarily Unavailable
                </h3>
                {unavailableItems.map((item: MenuItem) => (
                  <Card key={item.id} className="bg-secondary-dark border-gray-700 shadow-lg opacity-60">
                    <CardContent className="p-0">
                      <div className="flex">
                        <div className="relative w-24 h-24 flex-shrink-0">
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
                          <div className="absolute inset-0 bg-black bg-opacity-75 flex items-center justify-center rounded-l-lg">
                            <span className="text-white text-xs font-bold text-center px-1">
                              НЕ Е НАЛИЧНО
                            </span>
                          </div>
                        </div>
                        
                        <div className="flex-1 p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex-1">
                              <h3 className="font-bold text-accent-gold text-lg leading-tight line-through">
                                {item.nameBg}
                              </h3>
                              <p className="text-text-secondary text-sm">
                                {item.nameEn}
                              </p>
                            </div>
                            <div className="text-right ml-4 flex-shrink-0">
                              <div className="text-accent-gold font-bold text-lg line-through">
                                {item.priceBgn} ЛВ
                              </div>
                            </div>
                          </div>
                          <p className="text-text-secondary text-sm line-clamp-2">
                            {item.descriptionBg}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {filteredItems.length === 0 && (
              <div className="text-center py-12">
                <div className="text-text-secondary mb-4">
                  No {activeCategory === 'menu' ? 'menu' : 'drink'} items available
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* QR Code Section */}
        <div className="p-4 mt-8">
          <Card className="bg-secondary-dark border-gray-700">
            <CardContent className="p-6 text-center">
              <h3 className="text-white font-bold mb-4">Share this menu</h3>
              <div className="w-32 h-32 bg-white rounded-lg mx-auto mb-4 flex items-center justify-center">
                <QrCode className="text-primary-dark text-4xl" />
              </div>
              <p className="text-text-secondary text-sm">
                Scan to view menu on your device
              </p>
            </CardContent>
          </Card>
        </div>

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
