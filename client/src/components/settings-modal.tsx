import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const GOOGLE_FONTS = [
  "Inter",
  "Roboto",
  "Open Sans",
  "Lato",
  "Montserrat",
  "Oswald",
  "Source Sans Pro",
  "Raleway",
  "PT Sans",
  "Lora",
  "Nunito",
  "Poppins",
  "Playfair Display",
  "Merriweather",
  "Ubuntu",
];

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function SettingsModal({ open, onOpenChange }: SettingsModalProps) {
  const [selectedFont, setSelectedFont] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ["/api/settings"],
    enabled: open,
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: { fontFamily: string }) => {
      await apiRequest("PUT", "/api/settings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({
        title: "Settings Updated",
        description: "Font family has been updated successfully",
      });
      onOpenChange(false);
      
      // Apply font to document
      if (selectedFont) {
        document.documentElement.style.setProperty('--font-family', selectedFont);
        // Load Google Font
        const link = document.createElement('link');
        link.href = `https://fonts.googleapis.com/css2?family=${selectedFont.replace(' ', '+')}&display=swap`;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update settings",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (selectedFont) {
      updateSettingsMutation.mutate({ fontFamily: selectedFont });
    }
  };

  // Set initial font when settings load
  if (settings && !selectedFont) {
    setSelectedFont((settings as any).fontFamily || "Inter");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-secondary-dark border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle className="text-white">Settings</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <div>
            <Label className="text-text-secondary mb-3 block">Font Family</Label>
            <Select
              value={selectedFont}
              onValueChange={setSelectedFont}
              disabled={isLoading}
            >
              <SelectTrigger className="bg-primary-dark border-gray-600 text-white">
                <SelectValue placeholder="Select a font" />
              </SelectTrigger>
              <SelectContent className="bg-secondary-dark border-gray-600 max-h-60">
                {GOOGLE_FONTS.map((font) => (
                  <SelectItem key={font} value={font} className="text-white hover:bg-gray-700">
                    <span style={{ fontFamily: font }}>{font}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-4 pt-4">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1 border-gray-600 text-text-secondary hover:bg-gray-700"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={updateSettingsMutation.isPending || !selectedFont}
              className="flex-1 bg-accent-gold text-black hover:bg-yellow-500"
            >
              {updateSettingsMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
