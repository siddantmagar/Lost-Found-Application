import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { Upload, Loader2 } from "lucide-react";

interface AddItemFormData {
  item_description: string;
  found_location: string;
  collection_point: string;
  photo: FileList;
}

interface AddItemFormProps {
  onSuccess: () => void;
}

export function AddItemForm({ onSuccess }: AddItemFormProps) {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const { register, handleSubmit, reset, formState: { errors } } = useForm<AddItemFormData>();

  const uploadImage = async (file: File): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error } = await supabase.storage
      .from('lost-items')
      .upload(filePath, file);

    if (error) {
      console.error('Error uploading image:', error);
      return null;
    }

    const { data } = supabase.storage
      .from('lost-items')
      .getPublicUrl(filePath);

    return data.publicUrl;
  };

  const onSubmit = async (data: AddItemFormData) => {
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to add items",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);

    try {
      let photoUrl = null;

      if (data.photo && data.photo.length > 0) {
        setUploadProgress(50);
        photoUrl = await uploadImage(data.photo[0]);
        
        if (!photoUrl) {
          toast({
            title: "Error",
            description: "Failed to upload image",
            variant: "destructive",
          });
          setIsSubmitting(false);
          return;
        }
      }

      setUploadProgress(75);

      const { error } = await supabase
        .from('lost_items')
        .insert({
          item_description: data.item_description,
          found_location: data.found_location,
          collection_point: data.collection_point,
          photo_url: photoUrl,
          added_by: user.id,
        });

      if (error) {
        throw error;
      }

      setUploadProgress(100);
      
      toast({
        title: "Success",
        description: "Lost item added successfully",
      });

      reset();
      onSuccess();
    } catch (error) {
      console.error('Error adding item:', error);
      toast({
        title: "Error",
        description: "Failed to add lost item",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setUploadProgress(0);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add New Lost Item</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="item_description">Item Description</Label>
            <Textarea
              id="item_description"
              placeholder="Describe the lost item..."
              {...register("item_description", { required: "Item description is required" })}
            />
            {errors.item_description && (
              <p className="text-sm text-destructive">{errors.item_description.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="found_location">Where was it found?</Label>
            <Input
              id="found_location"
              placeholder="e.g., Classroom 101, Library, Cafeteria"
              {...register("found_location", { required: "Found location is required" })}
            />
            {errors.found_location && (
              <p className="text-sm text-destructive">{errors.found_location.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="collection_point">Collection Point</Label>
            <Input
              id="collection_point"
              placeholder="e.g., Main Office, Security Desk"
              {...register("collection_point", { required: "Collection point is required" })}
            />
            {errors.collection_point && (
              <p className="text-sm text-destructive">{errors.collection_point.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="photo">Photo (optional)</Label>
            <Input
              id="photo"
              type="file"
              accept="image/*"
              {...register("photo")}
            />
          </div>

          {uploadProgress > 0 && uploadProgress < 100 && (
            <div className="w-full bg-secondary rounded-full h-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300" 
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adding Item...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Add Lost Item
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}