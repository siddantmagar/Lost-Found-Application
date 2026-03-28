import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, User } from "lucide-react";
import { Database } from "@/integrations/supabase/types";

type LostItem = Database["public"]["Tables"]["lost_items"]["Row"];

interface LostItemCardProps {
  item: LostItem;
  onMarkCollected?: (id: string) => void;
  showActions?: boolean;
}

export function LostItemCard({ item, onMarkCollected, showActions = false }: LostItemCardProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "lost":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "collected":
        return "bg-green-100 text-green-800 border-green-200";
      case "archived":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg font-semibold">{item.item_description}</CardTitle>
          <Badge variant="outline" className={getStatusColor(item.status)}>
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {item.photo_url && (
          <div className="aspect-video w-full overflow-hidden rounded-md">
            <img
              src={item.photo_url}
              alt={item.item_description}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4" />
            <span>Found at: {item.found_location}</span>
          </div>
          
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <User className="h-4 w-4" />
            <span>Collect from: {item.collection_point}</span>
          </div>
          
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>Posted: {formatDate(item.upload_date)}</span>
          </div>
        </div>
      </CardContent>

      {showActions && item.status === "lost" && onMarkCollected && (
        <CardFooter>
          <Button 
            onClick={() => onMarkCollected(item.id)} 
            className="w-full"
            variant="outline"
          >
            Mark as Collected
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}