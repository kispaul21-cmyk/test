import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const MOYSKLAD_API_URL = "https://api.moysklad.ru/api/remap/1.2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-ms-auth",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const url = new URL(req.url)

    // Получаем endpoint из query параметра или path
    const endpoint = url.searchParams.get("endpoint") || url.pathname.replace("/moysklad-proxy", "")

    if (!endpoint) {
      return new Response(
        JSON.stringify({ error: "Missing endpoint parameter" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    // Получаем авторизацию из заголовка
    const authHeader = req.headers.get("x-ms-auth") || req.headers.get("authorization")

    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    // Формируем URL для МойСклад
    const targetUrl = `${MOYSKLAD_API_URL}${endpoint}`

    console.log(`[moysklad-proxy] ${req.method} ${targetUrl}`)

    // Пересылаем запрос к МойСклад API
    const response = await fetch(targetUrl, {
      method: req.method,
      headers: {
        "Authorization": authHeader,
        "Content-Type": "application/json",
        "Accept-Encoding": "gzip",
      },
      body: req.method !== "GET" && req.method !== "HEAD" ? await req.text() : undefined,
    })

    // Получаем ответ
    const data = await response.text()

    console.log(`[moysklad-proxy] Response: ${response.status}`)

    return new Response(data, {
      status: response.status,
      headers: {
        ...corsHeaders,
        "Content-Type": response.headers.get("Content-Type") || "application/json",
      },
    })

  } catch (error) {
    console.error("[moysklad-proxy] Error:", error.message)

    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    )
  }
})
