import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Calculate date 30 days ago
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    console.log('Auto-archive function started');
    console.log('Checking for items older than:', thirtyDaysAgo.toISOString());

    // Find items that are still "lost" and older than 30 days
    const { data: itemsToArchive, error: selectError } = await supabase
      .from('lost_items')
      .select('id, item_description, upload_date')
      .eq('status', 'lost')
      .lt('upload_date', thirtyDaysAgo.toISOString());

    if (selectError) {
      console.error('Error selecting items to archive:', selectError);
      throw selectError;
    }

    console.log(`Found ${itemsToArchive?.length || 0} items to archive`);

    if (!itemsToArchive || itemsToArchive.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No items to archive',
          archivedCount: 0 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    // Update items to archived status
    const itemIds = itemsToArchive.map(item => item.id);
    const { error: updateError } = await supabase
      .from('lost_items')
      .update({ status: 'archived' })
      .in('id', itemIds);

    if (updateError) {
      console.error('Error updating items to archived:', updateError);
      throw updateError;
    }

    console.log(`Successfully archived ${itemsToArchive.length} items`);

    // Log each archived item for tracking
    itemsToArchive.forEach(item => {
      console.log(`Archived item: ${item.item_description} (uploaded: ${item.upload_date})`);
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully archived ${itemsToArchive.length} items`,
        archivedCount: itemsToArchive.length,
        archivedItems: itemsToArchive.map(item => ({
          id: item.id,
          description: item.item_description,
          uploadDate: item.upload_date
        }))
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('Auto-archive function error:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});