// ========================================
// HISTORIAL DE MOVIMIENTOS (SOLO ADMIN)
// ========================================

(function () {
    "use strict";

    const RUTA_LOGIN = "../sesion/sesion.html";
    const tbody = document.getElementById("historyTableBody");

    function redirigirLogin() {
        window.location.replace(RUTA_LOGIN);
    }

    function leerSesion() {
        try {
            return JSON.parse(sessionStorage.getItem("canaimaSesion") || "null");
        } catch {
            return null;
        }
    }

    function pintarEstado(texto) {
        if (!tbody) return;
        tbody.innerHTML = "";
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 3;
        td.textContent = texto;
        tr.appendChild(td);
        tbody.appendChild(tr);
    }

    function formatearFecha(iso) {
        if (!iso) return "—";
        try {
            const fecha = new Date(iso);
            return fecha.toLocaleString("es-VE", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            });
        } catch {
            return String(iso);
        }
    }

    function pintarFilas(filas) {
        if (!tbody) return;
        tbody.innerHTML = "";

        if (!Array.isArray(filas) || filas.length === 0) {
            pintarEstado("Sin movimientos registrados");
            return;
        }

        for (const fila of filas) {
            const tr = document.createElement("tr");

            const tdFecha = document.createElement("td");
            tdFecha.textContent = formatearFecha(fila.fecha);

            const tdUsuario = document.createElement("td");
            tdUsuario.textContent = fila.usuario || "—";

            const tdAccion = document.createElement("td");
            tdAccion.textContent = fila.accion || "—";

            tr.append(tdFecha, tdUsuario, tdAccion);
            tbody.appendChild(tr);
        }
    }

    async function llamarEdge(datos) {
        const conexion = window.CanaimaSupabase;

        if (!conexion || !conexion.url || !conexion.key) {
            throw new Error("La configuración de Supabase está incompleta.");
        }

        const url = `${conexion.url.replace(/\/+$/, "")}/functions/v1/gestionar-sesion-admin`;

        const respuesta = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": conexion.key,
                "Authorization": `Bearer ${conexion.key}`,
            },
            body: JSON.stringify(datos),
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
            const err = new Error(
                resultado.error ||
                `No se pudo completar la operación (HTTP ${respuesta.status}).`
            );
            err.status = respuesta.status;
            throw err;
        }

        return resultado;
    }

    async function cargarHistorial() {
        const sesion = leerSesion();

        if (!sesion || sesion.rol !== "administrador" || !sesion.token) {
            redirigirLogin();
            return;
        }

        pintarEstado("Cargando historial...");

        try {
            const resultado = await llamarEdge({
                accion: "listar_historial",
                token: sesion.token,
            });

            pintarFilas(resultado.data);
        } catch (error) {
            console.error("Error al cargar el historial:", error);

            if (error.status === 401 || error.status === 403) {
                sessionStorage.removeItem("canaimaSesion");
                redirigirLogin();
                return;
            }

            pintarEstado(
                `No se pudo cargar el historial (${error.message || "error desconocido"}).`
            );
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", cargarHistorial);
    } else {
        cargarHistorial();
    }
})();