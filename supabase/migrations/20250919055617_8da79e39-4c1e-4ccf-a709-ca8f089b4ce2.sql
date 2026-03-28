-- Create enum for item status
CREATE TYPE public.item_status AS ENUM ('lost', 'collected', 'archived');

-- Create lost_items table
CREATE TABLE public.lost_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  item_description TEXT NOT NULL,
  found_location TEXT NOT NULL,
  collection_point TEXT NOT NULL,
  photo_url TEXT,
  upload_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  status item_status NOT NULL DEFAULT 'lost',
  added_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.lost_items ENABLE ROW LEVEL SECURITY;

-- Create policies for lost_items
CREATE POLICY "Anyone can view lost items" 
ON public.lost_items 
FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can insert lost items" 
ON public.lost_items 
FOR INSERT 
WITH CHECK (auth.uid() = added_by);

CREATE POLICY "Authenticated users can update their own lost items" 
ON public.lost_items 
FOR UPDATE 
USING (auth.uid() = added_by);

-- Create storage bucket for lost items
INSERT INTO storage.buckets (id, name, public) VALUES ('lost-items', 'lost-items', true);

-- Create storage policies
CREATE POLICY "Anyone can view lost item images" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'lost-items');

CREATE POLICY "Authenticated users can upload lost item images" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'lost-items' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update their uploaded images" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'lost-items' AND auth.uid() IS NOT NULL);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_lost_items_updated_at
BEFORE UPDATE ON public.lost_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();