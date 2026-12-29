// ========================================
// CONEXIÓN CENTRAL CON SUPABASE
// ========================================

(() => {
    const config = window.CANAIMA_SUPABASE_CONFIG || {};
    const SUPABASE_URL = String(config.url || "").trim().replace(/\/+$/, "");
    const SUPABASE_KEY = String(config.key || "").trim();

    if (!SUPABASE_URL || !SUPABASE_KEY) {
        console.error(
            "Falta la configuración de Supabase en supabase-config.js."
        );
        window.CanaimaSupabase = null;
        return;
    }

    let cliente = null;

    if (
        window.supabase &&
        typeof window.supabase.createClient === "function"
    ) {
        cliente = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
            auth: {
                persistSession: false,
                autoRefreshToken: false,
                detectSessionInUrl: false
            }
        });
    } else {
        console.warn(
            "No se pudo cargar @supabase/supabase-js; se usará conexión REST directa."
        );
    }

    async function restRequest(ruta, opciones = {}) {
        const headers = {
            apikey: SUPABASE_KEY,
            "Content-Type": "application/json",
            ...(opciones.headers || {})
        };

        const respuesta = await fetch(`${SUPABASE_URL}/rest/v1/${ruta}`, {
            method: opciones.method || "GET",
            headers,
            body: opciones.body ? JSON.stringify(opciones.body) : undefined
        });

        const texto = await respuesta.text();
        let datos = null;

        if (texto) {
            try {
                datos = JSON.parse(texto);
            } catch {
                datos = texto;
            }
        }

        if (!respuesta.ok) {
            const mensaje =
                (datos && datos.message) ||
                `Error HTTP ${respuesta.status}`;
            const error = new Error(mensaje);
            error.code = datos?.code;
            error.status = respuesta.status;
            throw error;
        }

        return datos;
    }

    window.CanaimaSupabase = {
        url: SUPABASE_URL,
        key: SUPABASE_KEY,
        emergency: config.emergency || null,
        cliente,
        restRequest
    };
})();
