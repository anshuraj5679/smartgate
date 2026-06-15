import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4"

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const supabase = createClient(supabaseUrl, supabaseServiceKey)

serve(async (req) => {
  try {
    const payload = await req.json()
    const { record } = payload

    if (!record || record.status !== 'pending') {
      return new Response(JSON.stringify({ message: 'Not a pending request' }), { status: 200 })
    }

    // Get all profiles with expo_push_token
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('expo_push_token')
      .not('expo_push_token', 'is', null)

    if (error) throw error

    const tokens = profiles.map(p => p.expo_push_token).filter(Boolean)

    if (tokens.length === 0) {
      return new Response(JSON.stringify({ message: 'No push tokens found' }), { status: 200 })
    }

    // Send notification via Expo Push API
    const messages = tokens.map(token => ({
      to: token,
      sound: 'default',
      title: 'Security Alert: Gate Access Request',
      body: `Unknown RFID card (${record.uid}) is requesting gate access.`,
      data: { requestId: record.id, screen: 'requests' },
    }))

    const expoRes = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    })

    const result = await expoRes.json()

    return new Response(JSON.stringify({ result }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
