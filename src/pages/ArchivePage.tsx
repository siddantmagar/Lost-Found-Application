import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { LostItemCard } from "@/components/LostItemCard";
import { toast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { Database } from "@/integrations/supabase/types";

type LostItem = Database["public"]["Tables"]["lost_items"]["Row"];

export default function ArchivePage() {
  const { user, loading } = useAuth();
  const [archivedItems, setArchivedItems] = useState<LostItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchArchivedItems();
  }, []);

  const fetchArchivedItems = async () => {
    try {
      const { data, error } = await supabase
        .from('lost_items')
        .select('*')
        .eq('status', 'archived')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setArchivedItems(data || []);
    } catch (error) {
      console.error('Error fetching archived items:', error);
      toast({
        title: "Error",
        description: "Failed to fetch archived items",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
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

  return (
    <div className="min-h-screen bg-muted/50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-primary mb-2">Archived Items</h1>
          <p className="text-muted-foreground">
            Items that were not collected within 30 days have been automatically archived
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : archivedItems.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-muted-foreground text-lg">
              No archived items found
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Items will appear here after 30 days if not collected
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {archivedItems.map((item) => (
              <LostItemCard
                key={item.id}
                item={item}
                showActions={false}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}