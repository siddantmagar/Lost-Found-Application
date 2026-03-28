import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { Loader2, Package, CheckCircle, Archive, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

interface StatsData {
  totalItems: number;
  lostItems: number;
  collectedItems: number;
  archivedItems: number;
  monthlyData: { month: string; lost: number; collected: number }[];
}

export default function StatsPage() {
  const { user, loading } = useAuth();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Fetch total counts
      const { data: items, error } = await supabase
        .from('lost_items')
        .select('status, upload_date');

      if (error) throw error;

      const totalItems = items?.length || 0;
      const lostItems = items?.filter(item => item.status === 'lost').length || 0;
      const collectedItems = items?.filter(item => item.status === 'collected').length || 0;
      const archivedItems = items?.filter(item => item.status === 'archived').length || 0;

      // Process monthly data
      const monthlyStats = new Map<string, { lost: number; collected: number }>();
      
      items?.forEach(item => {
        const date = new Date(item.upload_date);
        const monthKey = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
        
        if (!monthlyStats.has(monthKey)) {
          monthlyStats.set(monthKey, { lost: 0, collected: 0 });
        }
        
        const stats = monthlyStats.get(monthKey)!;
        if (item.status === 'lost') {
          stats.lost += 1;
        } else if (item.status === 'collected') {
          stats.collected += 1;
        }
      });

      // Convert to array and sort by date
      const monthlyData = Array.from(monthlyStats.entries())
        .map(([month, data]) => ({ month, ...data }))
        .sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime())
        .slice(-12); // Last 12 months

      setStats({
        totalItems,
        lostItems,
        collectedItems,
        archivedItems,
        monthlyData,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
      toast({
        title: "Error",
        description: "Failed to fetch statistics",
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

  if (isLoading || !stats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const collectionRate = stats.totalItems > 0 
    ? Math.round((stats.collectedItems / stats.totalItems) * 100) 
    : 0;

  return (
    <div className="min-h-screen bg-muted/50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-primary mb-2">Statistics Dashboard</h1>
          <p className="text-muted-foreground">Lost and found item analytics and trends</p>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Items</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalItems}</div>
              <p className="text-xs text-muted-foreground">
                All time items reported
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Currently Lost</CardTitle>
              <TrendingUp className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{stats.lostItems}</div>
              <p className="text-xs text-muted-foreground">
                Awaiting collection
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Collected</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.collectedItems}</div>
              <p className="text-xs text-muted-foreground">
                Successfully returned
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Archived</CardTitle>
              <Archive className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-600">{stats.archivedItems}</div>
              <p className="text-xs text-muted-foreground">
                Auto-archived after 30 days
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Collection Rate */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Collection Success Rate</CardTitle>
            <CardDescription>Percentage of items successfully returned to owners</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-green-600 mb-2">{collectionRate}%</div>
            <div className="w-full bg-secondary rounded-full h-3">
              <div 
                className="bg-green-500 h-3 rounded-full transition-all duration-300" 
                style={{ width: `${collectionRate}%` }}
              />
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {stats.collectedItems} out of {stats.totalItems} items collected
            </p>
          </CardContent>
        </Card>

        {/* Monthly Trends */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Lost Items</CardTitle>
              <CardDescription>Number of items reported each month</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stats.monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="lost" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Collection Trends</CardTitle>
              <CardDescription>Lost vs collected items over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={stats.monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="lost" 
                    stroke="hsl(var(--destructive))" 
                    strokeWidth={2}
                    name="Lost Items"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="collected" 
                    stroke="hsl(var(--green))" 
                    strokeWidth={2}
                    name="Collected Items"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}