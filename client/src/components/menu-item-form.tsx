import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import type { MenuItem } from "@shared/schema";

const formSchema = z.object({
  nameBg: z.string().min(1, "Bulgarian name is required"),
  nameEn: z.string().min(1, "English name is required"),
  descriptionBg: z.string().min(1, "Bulgarian description is required"),
  descriptionEn: z.string().min(1, "English description is required"),
  priceBgn: z.string().min(1, "BGN price is required"),
  priceEur: z.string().min(1, "EUR price is required"),
  category: z.enum(["menu", "drinks"]),
  available: z.boolean(),
});

type FormData = z.infer<typeof formSchema>;

interface MenuItemFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: MenuItem;
  onSave: (data: FormData, image: File | null) => Promise<void>;
}

export default function MenuItemForm({ open, onOpenChange, item, onSave }: MenuItemFormProps) {
  const [image, setImage] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nameBg: "",
      nameEn: "",
      descriptionBg: "",
      descriptionEn: "",
      priceBgn: "",
      priceEur: "",
      category: "menu",
      available: true,
    },
  });

  // Reset form when item changes or dialog opens
  useEffect(() => {
    if (open) {
      form.reset({
        nameBg: item?.nameBg || "",
        nameEn: item?.nameEn || "",
        descriptionBg: item?.descriptionBg || "",
        descriptionEn: item?.descriptionEn || "",
        priceBgn: item?.priceBgn || "",
        priceEur: item?.priceEur || "",
        category: item?.category as "menu" | "drinks" || "menu",
        available: item?.available ?? true,
      });
      setImage(null);
    }
  }, [open, item, form]);

  const handleSubmit = async (data: FormData) => {
    try {
      setIsSubmitting(true);
      console.log('Form data being submitted:', data);
      console.log('Image being submitted:', image);
      
      await onSave(data, image);
      onOpenChange(false);
      form.reset();
      setImage(null);
      toast({
        title: "Success",
        description: `Menu item ${item ? "updated" : "created"} successfully`,
      });
    } catch (error) {
      console.error('Form submission error:', error);
      toast({
        title: "Error",
        description: `Failed to ${item ? "update" : "create"} menu item`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-secondary-dark border-gray-700 text-white max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white">
            {item ? "Edit Menu Item" : "Add Menu Item"}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="nameBg" className="text-text-secondary">Name (Bulgarian)</Label>
              <Input
                id="nameBg"
                {...form.register("nameBg")}
                className="bg-primary-dark border-gray-600 text-white"
                placeholder="Bulgarian name"
              />
              {form.formState.errors.nameBg && (
                <p className="text-red-400 text-sm mt-1">{form.formState.errors.nameBg.message}</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="nameEn" className="text-text-secondary">Name (English)</Label>
              <Input
                id="nameEn"
                {...form.register("nameEn")}
                className="bg-primary-dark border-gray-600 text-white"
                placeholder="English name"
              />
              {form.formState.errors.nameEn && (
                <p className="text-red-400 text-sm mt-1">{form.formState.errors.nameEn.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="descriptionBg" className="text-text-secondary">Description (Bulgarian)</Label>
              <Textarea
                id="descriptionBg"
                {...form.register("descriptionBg")}
                className="bg-primary-dark border-gray-600 text-white"
                placeholder="Bulgarian description"
                rows={3}
              />
              {form.formState.errors.descriptionBg && (
                <p className="text-red-400 text-sm mt-1">{form.formState.errors.descriptionBg.message}</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="descriptionEn" className="text-text-secondary">Description (English)</Label>
              <Textarea
                id="descriptionEn"
                {...form.register("descriptionEn")}
                className="bg-primary-dark border-gray-600 text-white"
                placeholder="English description"
                rows={3}
              />
              {form.formState.errors.descriptionEn && (
                <p className="text-red-400 text-sm mt-1">{form.formState.errors.descriptionEn.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="priceBgn" className="text-text-secondary">Price (BGN)</Label>
              <Input
                id="priceBgn"
                {...form.register("priceBgn")}
                className="bg-primary-dark border-gray-600 text-white"
                placeholder="0.00"
                type="number"
                step="0.01"
              />
              {form.formState.errors.priceBgn && (
                <p className="text-red-400 text-sm mt-1">{form.formState.errors.priceBgn.message}</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="priceEur" className="text-text-secondary">Price (EUR)</Label>
              <Input
                id="priceEur"
                {...form.register("priceEur")}
                className="bg-primary-dark border-gray-600 text-white"
                placeholder="0.00"
                type="number"
                step="0.01"
              />
              {form.formState.errors.priceEur && (
                <p className="text-red-400 text-sm mt-1">{form.formState.errors.priceEur.message}</p>
              )}
            </div>
            
            <div>
              <Label className="text-text-secondary">Category</Label>
              <Select value={form.watch("category")} onValueChange={(value) => form.setValue("category", value as "menu" | "drinks")}>
                <SelectTrigger className="bg-primary-dark border-gray-600 text-white">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="bg-secondary-dark border-gray-600">
                  <SelectItem value="menu">Menu</SelectItem>
                  <SelectItem value="drinks">Drinks</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="image" className="text-text-secondary">Image</Label>
            <Input
              id="image"
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files?.[0] || null)}
              className="bg-primary-dark border-gray-600 text-white"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="available"
              checked={form.watch("available")}
              onCheckedChange={(checked) => form.setValue("available", checked)}
            />
            <Label htmlFor="available" className="text-text-secondary">Available</Label>
          </div>

          <div className="flex gap-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1 border-gray-600 text-text-secondary hover:bg-gray-700"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-accent-gold text-black hover:bg-yellow-500"
            >
              {isSubmitting ? "Saving..." : item ? "Update" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
