import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Utensils, Image } from "lucide-react";
import type { MenuItem } from "@shared/schema";
import logoImage from "@/assets/logo.png";

export default function DigitalBoard() {
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const { data: menuItems = [], refetch } = useQuery({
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

  const availableMenuItems = (menuItems as MenuItem[]).filter((item: MenuItem) => 
    item.category === 'menu'
  );

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-8 py-12">
        {/* Header with Logo */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center space-x-4 mb-6">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center overflow-hidden">
              <img src={logoImage} alt="Meat & Bottles Logo" className="w-16 h-16 object-contain" />
            </div>
            <div>
              <h1 className="text-6xl font-bold text-white">MEAT & BOTTLES</h1>
              <p className="text-2xl text-accent-gold mt-2">МЕНЮ • MENU</p>
              <p className="text-text-secondary text-lg mt-1">SINCE 2018</p>
            </div>
          </div>
        </div>

        {/* Menu Grid for TV Display */}
        <div className="grid grid-cols-3 gap-8 max-w-7xl mx-auto">
          {availableMenuItems.map((item: MenuItem) => (
            <div
              key={item.id}
              className={`bg-secondary-dark rounded-2xl overflow-hidden shadow-2xl ${
                !item.available ? 'opacity-60' : ''
              }`}
            >
              {/* Food image */}
              <div className="relative">
                {item.imageUrl && !imageErrors[item.id] ? (
                  <img
                    src={item.imageUrl}
                    alt={item.nameEn}
                    className="w-full h-64 object-cover"
                    onError={() => handleImageError(item.id)}
                  />
                ) : (
                  <div className="w-full h-64 bg-gray-600 flex items-center justify-center">
                    <Utensils className="text-gray-400 text-4xl" />
                  </div>
                )}
                
                {!item.available && (
                  <div className="absolute inset-0 bg-black bg-opacity-75 flex items-center justify-center">
                    <span className="text-white font-bold text-2xl">НЕ Е НАЛИЧНО</span>
                  </div>
                )}
              </div>
              
              <div className="p-8">
                <div className="mb-4">
                  <h3 className="text-accent-gold font-bold text-2xl mb-2">
                    {item.nameBg}
                  </h3>
                  <p className="text-white text-lg font-medium">
                    {item.nameEn}
                  </p>
                </div>
                
                <p className="text-text-secondary text-base mb-6 min-h-[3rem]">
                  {item.descriptionBg}
                </p>
                
                <div className="text-right">
                  <div className="text-accent-gold font-bold text-3xl">
                    {item.priceBgn} ЛВ
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {availableMenuItems.length === 0 && (
          <div className="text-center py-16">
            <div className="text-text-secondary text-xl mb-4">No menu items available</div>
            <p className="text-text-secondary">Please add menu items from the admin panel</p>
          </div>
        )}

        {/* Auto-refresh indicator */}
        <div className="fixed bottom-8 right-8">
          <div className="bg-secondary-dark rounded-full px-4 py-2 flex items-center space-x-2 shadow-lg">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-text-secondary text-sm">Live</span>
          </div>
        </div>
      </div>
    </div>
  );
}
