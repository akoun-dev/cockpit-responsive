import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Non autorisé' }), { status: 401, headers: corsHeaders })
    }

    // Verify caller identity
    const anonClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const token = authHeader.replace('Bearer ', '')
    const { data: claimsData, error: claimsError } = await anonClient.auth.getClaims(token)
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: 'Token invalide' }), { status: 401, headers: corsHeaders })
    }

    const callerId = claimsData.claims.sub as string

    // Verify admin role
    const { data: roleData } = await anonClient.rpc('get_user_role', { _user_id: callerId })
    if (roleData !== 'admin') {
      return new Response(JSON.stringify({ error: 'Accès réservé aux administrateurs' }), { status: 403, headers: corsHeaders })
    }

    // Service role client for admin operations
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const body = await req.json()
    const { action } = body

    if (action === 'create') {
      const { email, password, full_name, role, direction, screens_access } = body

      if (!email || !password || !full_name) {
        return new Response(JSON.stringify({ error: 'Email, mot de passe et nom complet requis' }), { status: 400, headers: corsHeaders })
      }

      // Create user
      const { data: userData, error: createError } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name },
      })

      if (createError) {
        return new Response(JSON.stringify({ error: createError.message }), { status: 400, headers: corsHeaders })
      }

      // Update profile (trigger creates it with defaults, we update)
      // Small delay to let the trigger fire
      await new Promise(r => setTimeout(r, 500))

      const { error: updateError } = await adminClient
        .from('users_profiles')
        .update({
          full_name,
          role: role || 'ct',
          direction: direction || null,
          screens_access: screens_access || ['accueil'],
        })
        .eq('id', userData.user.id)

      if (updateError) {
        return new Response(JSON.stringify({ error: `Utilisateur créé mais profil non mis à jour: ${updateError.message}` }), { status: 207, headers: corsHeaders })
      }

      return new Response(JSON.stringify({ success: true, user_id: userData.user.id }), { headers: corsHeaders })
    }

    if (action === 'reset-password') {
      const { user_id, password } = body

      if (!user_id || !password) {
        return new Response(JSON.stringify({ error: 'ID utilisateur et mot de passe requis' }), { status: 400, headers: corsHeaders })
      }

      const { error } = await adminClient.auth.admin.updateUserById(user_id, { password })

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 400, headers: corsHeaders })
      }

      return new Response(JSON.stringify({ success: true }), { headers: corsHeaders })
    }

    return new Response(JSON.stringify({ error: 'Action inconnue' }), { status: 400, headers: corsHeaders })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders })
  }
})
