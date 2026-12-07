import { AuthError, requireUser } from "../_shared/auth.ts";
import { corsHeaders, errorResponse, jsonResponse } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return errorResponse("Method not allowed", 405);
  }

  try {
    const { user, service } = await requireUser(req);

    // Wipe app rows first (profiles cascade covers most public tables)
    await service.from("profiles").delete().eq("id", user.id);

    const { error } = await service.auth.admin.deleteUser(user.id);
    if (error) {
      console.error(error);
      return errorResponse("Could not delete auth user", 500);
    }

    return jsonResponse({ deleted: true, user_id: user.id });
  } catch (err) {
    if (err instanceof AuthError) {
      return errorResponse(err.message, 401);
    }
    console.error(err);
    return errorResponse("Unexpected server error", 500);
  }
});
