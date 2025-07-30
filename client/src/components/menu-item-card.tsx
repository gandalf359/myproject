import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Eye, EyeOff, ArrowUp, ArrowDown, Image } from "lucide-react";
import type { MenuItem } from "@shared/schema";

interface MenuItemCardProps {
  item: MenuItem;
  onEdit: (item: MenuItem) => void;
  onDelete: (id: string) => void;
  onToggleAvailability: (id: string, available: boolean) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  isFirst: boolean;
  isLast: boolean;
}

export default function MenuItemCard({
  item,
  onEdit,
  onDelete,
  onToggleAvailability,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: MenuItemCardProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <Card className={`bg-secondary-dark border-gray-700 hover:shadow-xl transition-shadow ${!item.available ? 'opacity-60' : ''}`}>
      <CardContent className="p-0">
        <div className="relative">
          {item.imageUrl && !imageError ? (
            <img
              src={item.imageUrl}
              alt={item.nameEn}
              className="w-full h-48 object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-48 bg-gray-600 flex items-center justify-center">
              <Image className="text-gray-400 text-2xl" />
            </div>
          )}
          
          <div className="absolute top-3 right-3">
            <Badge
              variant={item.available ? "default" : "destructive"}
              className={item.available ? "bg-green-500 text-white" : "bg-red-500 text-white"}
            >
              {item.available ? "Available" : "Unavailable"}
            </Badge>
          </div>
          
          {!item.available && (
            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
              <span className="text-white font-bold text-lg">NOT AVAILABLE</span>
            </div>
          )}
        </div>
        
        <div className="p-6">
          <div className="flex justify-between items-start mb-3">
            <div className="flex-1">
              <h3 className="font-bold text-lg text-white mb-1">{item.nameBg}</h3>
              <p className="text-text-secondary text-sm">{item.nameEn}</p>
            </div>
            <div className="text-right ml-4">
              <div className="text-accent-gold font-bold text-lg">{item.priceBgn} ЛВ</div>
              <div className="text-text-secondary text-sm">€{item.priceEur}</div>
            </div>
          </div>
          
          <p className="text-text-secondary text-sm mb-4 line-clamp-2">
            {item.descriptionBg}
          </p>
          
          <div className="flex justify-between items-center">
            <div className="flex space-x-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onEdit(item)}
                className="text-blue-400 hover:text-blue-300 hover:bg-blue-400/10"
              >
                <Edit className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onDelete(item.id)}
                className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onToggleAvailability(item.id, !item.available)}
                className="text-gray-400 hover:text-gray-300 hover:bg-gray-400/10"
              >
                {item.available ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </Button>
            </div>
            <div className="flex space-x-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onMoveUp(item.id)}
                disabled={isFirst}
                className="text-gray-400 hover:text-gray-300 hover:bg-gray-400/10 disabled:opacity-30"
              >
                <ArrowUp className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onMoveDown(item.id)}
                disabled={isLast}
                className="text-gray-400 hover:text-gray-300 hover:bg-gray-400/10 disabled:opacity-30"
              >
                <ArrowDown className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
