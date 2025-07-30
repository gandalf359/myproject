import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/useWebSocket";
import { Utensils, Image } from "lucide-react";
import type { MenuItem } from "@shared/schema";
import logoImage from "@/assets/logo.png";

export default function DigitalBoard() {
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  
  // Initialize WebSocket for real-time updates
  useWebSocket();

  const { data: menuItems = [], refetch } = useQuery({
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

  const allMenuItems = (menuItems as MenuItem[]).filter((item: MenuItem) => 
    item.category === 'menu'
  );
  
  // Sort available items by sort order
  const availableItems = allMenuItems
    .filter(item => item.available)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  
  // Sort unavailable items by sort order
  const unavailableItems = allMenuItems
    .filter(item => !item.available)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-8 py-12">
        {/* Header with Logo */}
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <img src={logoImage} alt="Meat & Bottles Logo" className="w-32 h-32 object-contain" />
          </div>
        </div>

        {/* Available Items Grid */}
        <div className="grid grid-cols-3 gap-8 max-w-7xl mx-auto mb-16">
          {availableItems.map((item: MenuItem) => (
            <div
              key={item.id}
              className="bg-secondary-dark rounded-2xl overflow-hidden shadow-2xl"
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
              </div>
              
              {/* Content Section - Single Dark Gray Container */}
              <div className="bg-gray-800 p-6 min-h-[200px] flex flex-col justify-between">
                {/* Names and Prices */}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-accent-gold font-bold text-2xl mb-1 leading-tight">
                      {item.nameBg}
                    </h3>
                    <p className="text-accent-gold text-lg font-semibold">
                      {item.nameEn}
                    </p>
                  </div>
                  <div className="text-right ml-6">
                    <div className="text-accent-gold font-bold text-2xl">
                      {item.priceBgn} ЛВ
                    </div>
                    <div className="text-accent-gold font-bold text-lg">
                      {item.priceEur} €
                    </div>
                  </div>
                </div>
                
                {/* Description Section */}
                <div className="mt-auto">
                  <p className="text-white text-base mb-2 leading-relaxed">
                    {item.descriptionBg}
                  </p>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {item.descriptionEn}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Unavailable Items Section */}
        {unavailableItems.length > 0 && (
          <div className="max-w-7xl mx-auto">
            <h2 className="text-2xl font-bold text-text-secondary text-center mb-8">
              Временно изчерпани • Temporarily Out of Stock
            </h2>
            <div className="grid grid-cols-3 gap-8">
              {unavailableItems.map((item: MenuItem) => (
                <div
                  key={item.id}
                  className="bg-secondary-dark rounded-2xl overflow-hidden shadow-2xl opacity-60"
                >
                  {/* Food image */}
                  <div className="relative">
                    {item.imageUrl && !imageErrors[item.id] ? (
                      <img
                        src={item.imageUrl}
                        alt={item.nameEn}
                        className="w-full h-64 object-cover grayscale"
                        onError={() => handleImageError(item.id)}
                      />
                    ) : (
                      <div className="w-full h-64 bg-gray-600 flex items-center justify-center">
                        <Utensils className="text-gray-400 text-4xl" />
                      </div>
                    )}
                    
                    <div className="absolute inset-0 bg-gradient-to-br from-black/60 via-black/40 to-transparent flex items-center justify-center">
                      <div className="bg-red-600/90 backdrop-blur-sm rounded-xl px-6 py-4 text-center">
                        <span className="text-white font-bold text-lg block">
                          ВРЕМЕННО ИЗЧЕРПАН
                        </span>
                        <span className="text-white/90 font-semibold text-sm mt-1 block">
                          TEMPORARILY OUT OF STOCK
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Content Section - Single Dark Gray Container for Unavailable */}
                  <div className="bg-gray-800 p-6 min-h-[200px] flex flex-col justify-between relative overflow-hidden">
                    {/* Modern Unavailable Badge */}
                    <div className="absolute top-4 right-4 bg-red-600 text-white text-sm font-bold px-4 py-2 rounded-full shadow-lg">
                      ИЗЧЕРПАН • OUT OF STOCK
                    </div>
                    
                    {/* Names and Prices - Clean but Dimmed */}
                    <div className="flex justify-between items-start mb-4 opacity-60">
                      <div className="flex-1">
                        <h3 className="text-white font-bold text-2xl mb-1 leading-tight">
                          {item.nameBg}
                        </h3>
                        <p className="text-gray-300 text-lg font-semibold">
                          {item.nameEn}
                        </p>
                      </div>
                      <div className="text-right ml-6">
                        <div className="text-gray-400 font-bold text-2xl">
                          {item.priceBgn} ЛВ
                        </div>
                        <div className="text-gray-400 font-bold text-lg">
                          {item.priceEur} €
                        </div>
                      </div>
                    </div>
                    
                    {/* Description Section - Clean and Readable */}
                    <div className="mt-auto opacity-50">
                      <p className="text-gray-300 text-base mb-2 leading-relaxed">
                        {item.descriptionBg}
                      </p>
                      <p className="text-gray-400 text-sm leading-relaxed">
                        {item.descriptionEn}
                      </p>
                    </div>
                    
                    {/* Elegant Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-red-900/5 pointer-events-none"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {allMenuItems.length === 0 && (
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
