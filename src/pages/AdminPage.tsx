import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { AddItemForm } from "@/components/AddItemForm";
import { LostItemCard } from "@/components/LostItemCard";
import { toast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2 } from "lucide-react";
import { Database } from "@/integrations/supabase/types";

type LostItem = Database["public"]["Tables"]["lost_items"]["Row"];

export default function AdminPage() {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<LostItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const { data, error } = await supabase
        .from('lost_items')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Error fetching items:', error);
      toast({
        title: "Error",
        description: "Failed to fetch lost items",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkCollected = async (itemId: string) => {
    try {
      const { error } = await supabase
        .from('lost_items')
        .update({ status: 'collected' })
        .eq('id', itemId);

      if (error) throw error;

      setItems(prev => 
        prev.map(item => 
          item.id === itemId ? { ...item, status: 'collected' as const } : item
        )
      );

      toast({
        title: "Success",
        description: "Item marked as collected",
      });
    } catch (error) {
      console.error('Error updating item:', error);
      toast({
        title: "Error",
        description: "Failed to mark item as collected",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const lostItems = items.filter(item => item.status === 'lost');
  const collectedItems = items.filter(item => item.status === 'collected');

  return (
    <div className="min-h-screen bg-muted/50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-primary mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage lost and found items</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <AddItemForm onSuccess={fetchItems} />
          </div>

          <div className="lg:col-span-2">
            <Tabs defaultValue="lost" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="lost">
                  Lost Items ({lostItems.length})
                </TabsTrigger>
                <TabsTrigger value="collected">
                  History ({collectedItems.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="lost" className="mt-6">
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : lostItems.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No lost items found
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {lostItems.map((item) => (
                      <LostItemCard
                        key={item.id}
                        item={item}
                        onMarkCollected={handleMarkCollected}
                        showActions={true}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="collected" className="mt-6">
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : collectedItems.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No collected items found
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {collectedItems.map((item) => (
                      <LostItemCard
                        key={item.id}
                        item={item}
                        showActions={false}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}