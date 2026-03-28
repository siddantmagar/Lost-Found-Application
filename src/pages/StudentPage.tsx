import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LostItemCard } from "@/components/LostItemCard";
import { DateRangePicker } from "@/components/DateRangePicker";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Loader2, Search, X } from "lucide-react";
import { DateRange } from "react-day-picker";
import { Database } from "@/integrations/supabase/types";

type LostItem = Database["public"]["Tables"]["lost_items"]["Row"];

export default function StudentPage() {
  const [items, setItems] = useState<LostItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<LostItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    filterItems();
  }, [items, searchQuery, dateRange]);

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

  const filterItems = () => {
    let filtered = items;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.item_description.toLowerCase().includes(query) ||
        item.found_location.toLowerCase().includes(query) ||
        item.collection_point.toLowerCase().includes(query)
      );
    }

    // Filter by date range
    if (dateRange?.from) {
      filtered = filtered.filter(item => {
        const itemDate = new Date(item.upload_date);
        const fromDate = dateRange.from;
        const toDate = dateRange.to || dateRange.from;
        
        return itemDate >= fromDate && itemDate <= toDate;
      });
    }

    setFilteredItems(filtered);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setDateRange(undefined);
  };

  const lostItems = filteredItems.filter(item => item.status === 'lost');
  const collectedItems = filteredItems.filter(item => item.status === 'collected');
  const archivedItems = filteredItems.filter(item => item.status === 'archived');

  return (
    <div className="min-h-screen bg-muted/50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <p className="text-foreground text-lg font-medium">Browse currently lost items, collected history, and archived items.</p>
        </div>

        {/* Search and Filter Controls */}
        <div className="bg-card p-6 rounded-lg shadow-sm mb-8">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label htmlFor="search" className="block text-sm font-medium mb-2">
                Search Items
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  type="text"
                  placeholder="Search by description, location, or collection point..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">
                Filter by Date
              </label>
              <DateRangePicker
                dateRange={dateRange}
                onDateRangeChange={setDateRange}
              />
            </div>

            {(searchQuery || dateRange) && (
              <Button variant="outline" onClick={clearFilters}>
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        <Tabs defaultValue="lost" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="lost">
              Current Lost Items ({lostItems.length})
            </TabsTrigger>
            <TabsTrigger value="collected">
              Collection History ({collectedItems.length})
            </TabsTrigger>
            <TabsTrigger value="archived">
              Archived Items ({archivedItems.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="lost" className="mt-6">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : lostItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchQuery || dateRange ? "No items match your search criteria" : "No lost items found"}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {lostItems.map((item) => (
                  <LostItemCard
                    key={item.id}
                    item={item}
                    showActions={false}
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
                {searchQuery || dateRange ? "No items match your search criteria" : "No collected items found"}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

          <TabsContent value="archived" className="mt-6">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : archivedItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchQuery || dateRange ? "No items match your search criteria" : "No archived items found"}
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
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}