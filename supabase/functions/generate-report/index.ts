import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { user_id, format } = await req.json()

    // Fetch all user data for the report
    const [todosRes, filesRes, profileRes] = await Promise.all([
      supabaseClient
        .from('todos')
        .select('*')
        .eq('user_id', user_id)
        .order('created_at', { ascending: false }),
      supabaseClient
        .from('user_files')
        .select('file_name, file_size, created_at')
        .eq('user_id', user_id),
      supabaseClient
        .from('profiles')
        .select('username, plan, created_at')
        .eq('id', user_id)
        .single(),
    ])

    const reportData = {
      profile: profileRes.data,
      todos: todosRes.data,
      files: filesRes.data,
      generated_at: new Date().toISOString(),
    }

    // Store report in storage
    const reportPath = `reports/${user_id}/${Date.now()}.json`
    await supabaseClient.storage
      .from('reports')
      .upload(reportPath, JSON.stringify(reportData), { contentType: 'application/json' })

    // Get download URL
    const { data: { publicUrl } } = supabaseClient.storage
      .from('reports')
      .getPublicUrl(reportPath)

    // Save report record
    await supabaseClient
      .from('user_reports')
      .insert({ user_id, report_url: publicUrl, format, status: 'ready' })

    return new Response(JSON.stringify({ url: publicUrl, status: 'ready' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
