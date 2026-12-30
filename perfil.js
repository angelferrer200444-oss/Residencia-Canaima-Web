// ========================================
// CONFIGURACIÓN RÁPIDA (AJUSTA ESTO)
// ========================================

const PERFIL_CONFIG = {
    // ID real de tu botón en index.html
    botonId: "deleteAdminUserBtn",

    // Ruta del menú como visitante (relativa a index.html)
    // Si tu menú de visitante es otro archivo/ruta, cámbialo aquí.
    rutaMenuVisitante: "index.html"
};


// ========================================
// LÓGICA DE ELIMINACIÓN (NO HACE FALTA TOCAR)
// ========================================

(function () {
    "use strict";

    function obtenerConexionSupabase() {
        if (!window.CanaimaSupabase) {
            throw new Error("No se inicializó la conexión con Supabase.");
        }
        return window.CanaimaSupabase;
    }

    async function llamarFuncionSesionAdmin(datos) {
        const conexion = obtenerConexionSupabase();

        if (!conexion.url || !conexion.key) {
            throw new Error("La configuración de Supabase está incompleta.");
        }

        const url = `${conexion.url.replace(/\/+$/, "")}/functions/v1/gestionar-sesion-admin`;

        const respuesta = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": conexion.key,
                "Authorization": `Bearer ${conexion.key}`
            },
            body: JSON.stringify(datos)
        });

        let resultado;

        try {
            resultado = await respuesta.json();
        } catch {
            throw new Error(
                `Supabase devolvió una respuesta no válida (HTTP ${respuesta.status}).`
            );
        }

        if (!respuesta.ok || !resultado.exito) {
            throw new Error(
                resultado.error ||
                `No se pudo completar la operación (HTTP ${respuesta.status}).`
            );
        }

        return resultado;
    }

    function leerSesion() {
        try {
            return JSON.parse(sessionStorage.getItem("canaimaSesion") || "null");
        } catch {
            return null;
        }
    }

    async function eliminarCuentaActual(contrasena) {
        const sesion = leerSesion();

        if (!sesion || sesion.rol !== "administrador") {
            throw new Error("No hay una sesión administrativa activa.");
        }

        if (sesion.tipoCuenta === "emergencia" || !sesion.token) {
            throw new Error("La cuenta de emergencia no puede eliminarse desde aquí.");
        }

        if (!contrasena) {
            throw new Error("Debes introducir tu contraseña.");
        }

        const resultado = await llamarFuncionSesionAdmin({
            accion: "eliminar",
            usuario: sesion.usuario,
            contrasena: contrasena,
            token: sesion.token
        });

        // Limpiar sesión local
        sessionStorage.removeItem("canaimaSesion");

        // Pequeña pausa para que el usuario vea el estado "Eliminando..."
        await new Promise((resolve) => setTimeout(resolve, 400));

        // Redirigir al login
        window.location.replace(PERFIL_CONFIG.rutaMenuVisitante);

        return resultado;
    }

    // Exponer por si quieres llamarla manualmente desde consola u otro script
    window.eliminarCuentaActual = eliminarCuentaActual;

    function crearModalEliminar() {
        let overlay = document.getElementById("perfilModalEliminar");
        if (overlay) return overlay;

        overlay = document.createElement("div");
        overlay.id = "perfilModalEliminar";
        overlay.hidden = true;
        overlay.style.cssText = `
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.65);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            padding: 16px;
        `;

        overlay.innerHTML = `
            <div role="dialog" aria-modal="true" aria-labelledby="perfilModalTitulo"
                style="
                    background: #1e1e2e;
                    color: #ffffff;
                    padding: 24px;
                    border-radius: 12px;
                    max-width: 420px;
                    width: 100%;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
                    font-family: inherit;
                ">
                <h2 id="perfilModalTitulo" style="margin: 0 0 12px; font-size: 1.2rem;">
                    ¿Eliminar tu cuenta?
                </h2>
                <p style="margin: 0 0 16px; opacity: 0.85; line-height: 1.4; font-size: 0.95rem;">
                    Esta acción es <strong>irreversible</strong>. Se eliminará tu cuenta
                    de administrador y todas las sesiones activas asociadas.
                </p>

                <label style="display: block; margin-bottom: 16px; font-size: 0.9rem;">
                    Confirma con tu contraseña
                    <input type="password" id="perfilModalPassword"
                        autocomplete="current-password"
                        style="
                            display: block;
                            width: 100%;
                            margin-top: 6px;
                            padding: 10px;
                            border: 1px solid #444;
                            border-radius: 8px;
                            background: #111;
                            color: #fff;
                            font-size: 1rem;
                            box-sizing: border-box;
                        ">
                </label>

                <p id="perfilModalError"
                    style="
                        color: #ff6b6b;
                        min-height: 1.2em;
                        margin: 0 0 12px;
                        font-size: 0.9rem;
                    "></p>

                <div style="display: flex; gap: 12px; justify-content: flex-end;">
                    <button type="button" id="perfilModalCancelar"
                        style="
                            padding: 10px 16px;
                            border: 1px solid #444;
                            background: transparent;
                            color: #fff;
                            border-radius: 8px;
                            cursor: pointer;
                        ">
                        Cancelar
                    </button>
                    <button type="button" id="perfilModalConfirmar"
                        style="
                            padding: 10px 16px;
                            border: 0;
                            background: #dc2626;
                            color: #fff;
                            border-radius: 8px;
                            cursor: pointer;
                            font-weight: 600;
                        ">
                        Eliminar cuenta
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        return overlay;
    }

    function abrirModalEliminar() {
        const overlay = crearModalEliminar();
        const passwordEl = overlay.querySelector("#perfilModalPassword");
        const errorEl = overlay.querySelector("#perfilModalError");
        const btnConfirmar = overlay.querySelector("#perfilModalConfirmar");
        const btnCancelar = overlay.querySelector("#perfilModalCancelar");

        passwordEl.value = "";
        errorEl.textContent = "";
        passwordEl.disabled = false;
        btnConfirmar.disabled = false;
        btnConfirmar.textContent = "Eliminar cuenta";

        overlay.hidden = false;
        passwordEl.focus();

        function cerrar() {
            overlay.hidden = true;
        }

        async function confirmar() {
            const password = passwordEl.value;

            errorEl.textContent = "";

            if (!password) {
                errorEl.textContent = "Introduce tu contraseña.";
                passwordEl.focus();
                return;
            }

            btnConfirmar.disabled = true;
            btnConfirmar.textContent = "Eliminando...";
            passwordEl.disabled = true;

            try {
                await eliminarCuentaActual(password);
            } catch (error) {
                errorEl.textContent =
                    error.message || "No se pudo eliminar la cuenta.";
                btnConfirmar.disabled = false;
                btnConfirmar.textContent = "Eliminar cuenta";
                passwordEl.disabled = false;
                passwordEl.focus();
            }
        }

        btnCancelar.onclick = cerrar;
        btnConfirmar.onclick = confirmar;

        passwordEl.onkeydown = function (e) {
            if (e.key === "Enter") {
                e.preventDefault();
                confirmar();
            }
        };

        overlay.onclick = function (e) {
            if (e.target === overlay) cerrar();
        };

        overlay.onkeydown = function (e) {
            if (e.key === "Escape") cerrar();
        };
    }

    function conectarBotonEliminar() {
        const btn = document.getElementById(PERFIL_CONFIG.botonId);

        if (!btn) {
            console.warn(
                `[perfil] No se encontró el botón con id="${PERFIL_CONFIG.botonId}".`
            );
            return;
        }

        btn.addEventListener("click", abrirModalEliminar);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", conectarBotonEliminar);
    } else {
        conectarBotonEliminar();
    }
})();