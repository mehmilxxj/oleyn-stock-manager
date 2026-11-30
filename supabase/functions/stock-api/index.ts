import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

function respond(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "GET") {
    return respond({ error: "Method not allowed." }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return respond({ error: "Authentication required." }, 401);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: {
          headers: {
            Authorization: authHeader,
          },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(authHeader.slice(7));

    if (authError || !user) {
      return respond({ error: "Invalid or expired token." }, 401);
    }

    const { data: profile, error: profileError } =
      await supabase
        .from("profiles")
        .select("business_id, role")
        .eq("id", user.id)
        .single();

    if (
      profileError ||
      !profile?.business_id ||
      !["owner", "salesperson"].includes(profile.role)
    ) {
      return respond({ error: "Access denied." }, 403);
    }

    const { data, error } = await supabase
      .from("product_stock")
      .select(
        "product_id, name, sku, category, unit, selling_price, current_stock"
      )
      .eq("business_id", profile.business_id)
      .order("name")
      .order("product_id")
      .limit(1000);

    if (error) {
      console.error("Stock API error:", error.code);

      return respond(
        { error: "Unable to retrieve inventory." },
        500
      );
    }

    return respond({
      success: true,
      api_version: "1.0",
      currency: "BDT",
      generated_at: new Date().toISOString(),
      count: data.length,
      products: data,
    });
  } catch {
    return respond(
      { error: "Internal server error." },
      500
    );
  }
});