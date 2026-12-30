// ========================================
// CONFIGURACIÓN DE SUPABASE Y USUARIOS
// ========================================

// Limpiar cualquier registro antiguo en localStorage
try {
    localStorage.removeItem("canaimaUsuarios");
} catch {
    // Ignorar si localStorage no está disponible
}


// ========================================
// CUENTA DE EMERGENCIA
// ========================================

function obtenerConfigEmergencia() {
    return (
        window.CanaimaSupabase?.emergency ||
        window.CANAIMA_SUPABASE_CONFIG?.emergency ||
        null
    );
}

function hexABytes(hex) {
    const limpio = String(hex || "").trim();
    const bytes = new Uint8Array(limpio.length / 2);

    for (let i = 0; i < limpio.length; i += 2) {
        bytes[i / 2] = parseInt(limpio.slice(i, i + 2), 16);
    }

    return bytes;
}

function bytesAHex(buffer) {
    return Array.from(new Uint8Array(buffer))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}

function compararTextoConstante(a, b) {
    if (
        typeof a !== "string" ||
        typeof b !== "string" ||
        a.length !== b.length
    ) {
        return false;
    }

    let diff = 0;

    for (let i = 0; i < a.length; i++) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }

    return diff === 0;
}

async function derivarHashEmergencia(texto, saltHex, iterations) {
    if (!window.crypto || !window.crypto.subtle) {
        throw new Error(
            "El navegador requiere HTTPS o localhost para validar la clave de emergencia."
        );
    }

    const encoder = new TextEncoder();

    const claveBase = await window.crypto.subtle.importKey(
        "raw",
        encoder.encode(texto),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const bits = await window.crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: hexABytes(saltHex),
            iterations: Number(iterations) || 100000,
            hash: "SHA-256"
        },
        claveBase,
        256
    );

    return bytesAHex(bits);
}

async function esUsuarioEmergencia(usuario) {
    const emergency = obtenerConfigEmergencia();

    if (!emergency) return false;

    const normalizado = String(usuario || "").trim().toLowerCase();

    if (!normalizado) return false;

    if (emergency.userHash && emergency.userSalt) {
        const hash = await derivarHashEmergencia(
            normalizado,
            emergency.userSalt,
            emergency.iterations
        );

        return compararTextoConstante(hash, emergency.userHash);
    }

    if (typeof emergency.usuario === "string") {
        return compararTextoConstante(
            normalizado,
            emergency.usuario.trim().toLowerCase()
        );
    }

    return false;
}

async function verificarCredencialesEmergencia(usuario, contrasena) {
    const emergency = obtenerConfigEmergencia();

    if (!emergency) return null;

    const coincideUsuario = await esUsuarioEmergencia(usuario);

    if (!coincideUsuario) return null;

    let coincideContrasena = false;

    if (emergency.passHash && emergency.passSalt) {
        const hash = await derivarHashEmergencia(
            String(contrasena || ""),
            emergency.passSalt,
            emergency.iterations
        );

        coincideContrasena = compararTextoConstante(
            hash,
            emergency.passHash
        );

    } else if (typeof emergency.contrasena === "string") {
        coincideContrasena = compararTextoConstante(
            String(contrasena || ""),
            emergency.contrasena
        );
    }

    if (!coincideContrasena) return null;

    return {
        usuario: String(usuario).trim().toLowerCase(),
        rol: "administrador"
    };
}


// ========================================
// CONEXIÓN CON SUPABASE
// ========================================

function obtenerConexionSupabase() {
    if (!window.CanaimaSupabase) {
        throw new Error("No se inicializó la conexión con Supabase.");
    }

    return window.CanaimaSupabase;
}

async function llamarRpcSupabase(nombreFuncion, parametros = {}) {
    const conexion = obtenerConexionSupabase();

    if (conexion.cliente) {
        const { data, error } = await conexion.cliente.rpc(
            nombreFuncion,
            parametros
        );

        if (error) {
            const err = new Error(
                error.message || `Error al ejecutar ${nombreFuncion} en Supabase.`
            );

            err.code = error.code;

            throw err;
        }

        return data;
    }

    return conexion.restRequest(`rpc/${nombreFuncion}`, {
        method: "POST",
        body: parametros
    });
}

async function verificarLoginSupabase(usuario, contrasena) {
    const data = await llamarRpcSupabase("verificar_login_canaima", {
        p_usuario: usuario,
        p_contrasena: contrasena
    });

    if (Array.isArray(data)) {
        return data.length > 0 ? data[0] : null;
    }

    return data || null;
}

async function usuarioExisteSupabase(usuario) {
    const existe = await llamarRpcSupabase("usuario_existe_canaima", {
        p_usuario: usuario
    });

    return Boolean(existe);
}

async function crearUsuarioSupabase(cuentaNueva) {
    const data = await llamarRpcSupabase("registrar_usuario_canaima", {
        p_usuario: cuentaNueva.usuario,
        p_contrasena: cuentaNueva.contrasena,
        p_rol: cuentaNueva.rol || "administrador"
    });

    const creado = Array.isArray(data) ? data[0] : data;

    if (!creado || !creado.usuario) {
        throw new Error(
            "La base de datos no confirmó el guardado del usuario."
        );
    }

    return creado;
}


// ========================================
// GESTIÓN DE SESIONES ADMINISTRATIVAS
// ========================================

async function llamarFuncionSesionAdmin(datos) {
    const conexion = obtenerConexionSupabase();

    if (!conexion.url || !conexion.key) {
        throw new Error("La configuración de Supabase está incompleta.");
    }

    const url = `${conexion.url.replace(/\/+$/, "")}/functions/v1/gestionar-sesion-admin`;

    console.log("[sesion-admin] Enviando:", {
        url,
        accion: datos.accion,
        usuario: datos.usuario,
        tieneToken: Boolean(datos.token)
    });

    const respuesta = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "apikey": conexion.key,
            // 🔑 CLAVE: sin este header, el gateway de Supabase
            // rechaza la petición antes de ejecutar la Edge Function.
            "Authorization": `Bearer ${conexion.key}`
        },
        body: JSON.stringify(datos)
    });

    console.log("[sesion-admin] Respuesta HTTP:", respuesta.status);

    let resultado;

    try {
        resultado = await respuesta.json();
    } catch {
        throw new Error(
            `Supabase devolvió una respuesta no válida (HTTP ${respuesta.status}).`
        );
    }

    console.log("[sesion-admin] Cuerpo:", resultado);

    if (!respuesta.ok || !resultado.exito) {
        throw new Error(
            resultado.error ||
            `No se pudo gestionar la sesión administrativa (HTTP ${respuesta.status}).`
        );
    }

    return resultado;
}


// ========================================
// ELIMINAR CUENTA ADMINISTRATIVA
// ========================================

async function eliminarCuentaAdministrador(contrasena) {
    let sesion;

    try {
        sesion = JSON.parse(
            sessionStorage.getItem("canaimaSesion") || "null"
        );
    } catch {
        throw new Error("No se pudo leer la sesión administrativa.");
    }

    if (!sesion || sesion.rol !== "administrador") {
        throw new Error("No hay una sesión administrativa activa.");
    }

    if (sesion.tipoCuenta === "emergencia" || !sesion.token) {
        throw new Error(
            "La cuenta de emergencia no puede eliminarse desde aquí."
        );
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

    if (resultado.exito) {
        sessionStorage.removeItem("canaimaSesion");

        window.location.href = "../index.html";
    }

    return resultado;
}


// Exponer la función para conectarla desde la interfaz de perfil.
window.eliminarCuentaAdministrador = eliminarCuentaAdministrador;


// ========================================
// ELEMENTOS HTML
// ========================================

const formulario = document.getElementById("loginForm");
const campoUsuario = document.getElementById("usuario");
const campoContrasena = document.getElementById("contrasena");

const mensaje = document.getElementById("mensaje");
const botonLogin = document.getElementById("loginButton");
const botonMostrar = document.getElementById("togglePassword");

const formularioRegistro = document.getElementById("registerForm");

const nuevoUsuario = document.getElementById("nuevoUsuario");
const confirmarUsuario = document.getElementById("confirmarUsuario");

const nuevaContrasena = document.getElementById("nuevaContrasena");
const confirmarContrasena = document.getElementById("confirmarContrasena");

const mensajeRegistro = document.getElementById("registerMensaje");
const botonRegistro = document.getElementById("registerButton");

const botonMostrarNueva = document.getElementById("toggleNewPassword");

const botonMostrarRegistro = document.getElementById("showRegisterBtn");
const botonMostrarLogin = document.getElementById("showLoginBtn");

const tarjetaLogin = document.querySelector(".login-card");


// ========================================
// COMPROBAR SESIÓN ADMINISTRATIVA
// ========================================

function esAdministradorActivo() {
    try {
        const sesion = JSON.parse(
            sessionStorage.getItem("canaimaSesion")
        );

        return sesion && sesion.rol === "administrador";

    } catch {
        return false;
    }
}


// ========================================
// CAMBIAR ENTRE FORMULARIOS
// ========================================

function restaurarBotonRegistro() {
    if (!botonRegistro) return;

    botonRegistro.disabled = false;
    botonRegistro.textContent = "Crear cuenta";
}

function mostrarFormularioRegistro() {
    formulario.hidden = true;
    formularioRegistro.hidden = false;

    formularioRegistro.reset();

    mensajeRegistro.textContent = "";
    mensajeRegistro.className = "mensaje";

    restaurarBotonRegistro();

    actualizarRequisitos();
}

function mostrarFormularioLogin() {
    formularioRegistro.hidden = true;
    formulario.hidden = false;

    formulario.reset();

    mensaje.textContent = "";
    mensaje.className = "mensaje";

    botonLogin.disabled = false;
    botonLogin.textContent = "Iniciar sesión";
}


// ========================================
// ACCESO AL MODO REGISTRO
// ========================================

const parametros = new URLSearchParams(window.location.search);

const modoRegistro = parametros.get("modo") === "registro";

if (modoRegistro) {
    if (esAdministradorActivo()) {
        mostrarFormularioRegistro();
    } else {
        mostrarFormularioLogin();

        mostrarMensaje(
            "Debes iniciar sesión como administrador para registrar usuarios.",
            "error"
        );
    }
}

botonMostrarRegistro?.addEventListener("click", () => {
    if (!esAdministradorActivo()) {
        mostrarMensaje(
            "Solo un administrador puede registrar usuarios.",
            "error"
        );

        return;
    }

    mostrarFormularioRegistro();
});

botonMostrarLogin?.addEventListener(
    "click",
    mostrarFormularioLogin
);


// ========================================
// MOSTRAR / OCULTAR CONTRASEÑAS
// ========================================

function configurarVisibilidad(boton, campo) {
    if (!boton || !campo) return;

    boton.addEventListener("click", () => {
        const estaOculta = campo.type === "password";

        campo.type = estaOculta ? "text" : "password";

        boton.textContent = estaOculta ? "Ocultar" : "Mostrar";

        boton.setAttribute(
            "aria-label",
            estaOculta ? "Ocultar contraseña" : "Mostrar contraseña"
        );
    });
}

configurarVisibilidad(botonMostrar, campoContrasena);

configurarVisibilidad(botonMostrarNueva, nuevaContrasena);


// ========================================
// INICIO DE SESIÓN
// ========================================

formulario.addEventListener("submit", async (e) => {
    e.preventDefault();

    const usuarioIngresado = campoUsuario.value.trim().toLowerCase();
    const contrasenaIngresada = campoContrasena.value;

    mostrarMensaje("", "");

    if (!usuarioIngresado || !contrasenaIngresada) {
        mostrarMensaje(
            "Debes completar todos los campos.",
            "error"
        );

        agitarTarjeta();

        return;
    }

    botonLogin.disabled = true;
    botonLogin.textContent = "Verificando...";

    let usuarioEncontrado = null;
    let errorSupabase = null;
    let esEmergencia = false;

    try {
        const usuarioRemoto = await verificarLoginSupabase(
            usuarioIngresado,
            contrasenaIngresada
        );

        if (usuarioRemoto) {
            usuarioEncontrado = usuarioRemoto;
        }

    } catch (error) {
        console.error("Error al consultar Supabase:", error);

        errorSupabase = error;
    }

    if (!usuarioEncontrado) {
        try {
            usuarioEncontrado = await verificarCredencialesEmergencia(
                usuarioIngresado,
                contrasenaIngresada
            );

            if (usuarioEncontrado) {
                esEmergencia = true;
            }

        } catch (error) {
            console.error(
                "Error al validar usuario de emergencia:",
                error
            );

            if (!errorSupabase) {
                errorSupabase = error;
            }
        }
    }

    if (!usuarioEncontrado) {
        botonLogin.disabled = false;
        botonLogin.textContent = "Iniciar sesión";

        mostrarMensaje(
            errorSupabase
                ? `No se pudo conectar con Supabase (${errorSupabase.message}).`
                : "Usuario o contraseña incorrectos.",
            "error"
        );

        agitarTarjeta();

        campoContrasena.value = "";
        campoContrasena.focus();

        return;
    }

    // Crear sesión segura para cuentas almacenadas en Supabase.
    let tokenSesion = null;

    if (!esEmergencia) {
        try {
            const resultadoSesion = await llamarFuncionSesionAdmin({
                accion: "crear",
                usuario: usuarioIngresado,
                contrasena: contrasenaIngresada
            });

            tokenSesion = resultadoSesion.token;

            if (!tokenSesion) {
                throw new Error(
                    "Supabase no devolvió el token de sesión."
                );
            }

        } catch (error) {
            console.error(
                "Error al crear sesión administrativa:",
                error
            );

            botonLogin.disabled = false;
            botonLogin.textContent = "Iniciar sesión";

            mostrarMensaje(
                `No se pudo iniciar la sesión segura (${error.message}).`,
                "error"
            );

            agitarTarjeta();

            return;
        }
    }

    const sesion = {
        usuario: usuarioEncontrado.usuario,
        rol: usuarioEncontrado.rol,
        token: tokenSesion,
        tipoCuenta: esEmergencia ? "emergencia" : "supabase"
    };

    sessionStorage.setItem(
        "canaimaSesion",
        JSON.stringify(sesion)
    );

    mostrarMensaje(
        "¡Bienvenido! Redirigiendo...",
        "exito"
    );

    botonLogin.disabled = true;
    botonLogin.textContent = "Ingresando...";

    setTimeout(() => {
        window.location.href = "../index.html";
    }, 800);
});


// ========================================
// VALIDACIÓN DE CONTRASEÑA
// ========================================

function comprobarRequisitos() {
    const usuario = nuevoUsuario.value.trim().toLowerCase();
    const contrasena = nuevaContrasena.value;

    return {
        longitud: contrasena.length >= 12,

        mayuscula: /[A-Z]/.test(contrasena),

        minuscula: /[a-z]/.test(contrasena),

        numero: /[0-9]/.test(contrasena),

        especial: /[^A-Za-z0-9]/.test(contrasena),

        usuario: usuario.length > 0 &&
            !contrasena.toLowerCase().includes(usuario)
    };
}


// ========================================
// ACTUALIZAR INDICADORES VISUALES
// ========================================

function actualizarRequisitos() {
    const requisitos = comprobarRequisitos();

    const indicadores = {
        longitud: document.getElementById("ruleLength"),

        mayuscula: document.getElementById("ruleUpper"),

        minuscula: document.getElementById("ruleLower"),

        numero: document.getElementById("ruleNumber"),

        especial: document.getElementById("ruleSpecial"),

        usuario: document.getElementById("ruleUsername")
    };

    for (const [clave, elemento] of Object.entries(indicadores)) {
        if (!elemento) continue;

        const cumplido = requisitos[clave];

        elemento.classList.toggle("valid", cumplido);
        elemento.classList.toggle("invalid", !cumplido);

        const textoOriginal = elemento.textContent
            .replace(/^✓\s*/, "")
            .replace(/^○\s*/, "");

        elemento.textContent = cumplido
            ? `✓ ${textoOriginal}`
            : `○ ${textoOriginal}`;
    }
}

nuevoUsuario.addEventListener("input", actualizarRequisitos);

nuevaContrasena.addEventListener("input", actualizarRequisitos);


// ========================================
// REGISTRAR NUEVO USUARIO
// ========================================

formularioRegistro.addEventListener("submit", async (e) => {
    e.preventDefault();

    mensajeRegistro.textContent = "";
    mensajeRegistro.className = "mensaje";

    // Comprobar permisos administrativos.
    if (!esAdministradorActivo()) {
        mostrarMensajeRegistro(
            "No tienes autorización para crear usuarios.",
            "error"
        );

        return;
    }

    const usuario = nuevoUsuario.value.trim().toLowerCase();

    const usuarioConfirmado = confirmarUsuario.value
        .trim()
        .toLowerCase();

    const contrasena = nuevaContrasena.value;

    const contrasenaConfirmada = confirmarContrasena.value;

    // Comprobar campos vacíos.
    if (
        !usuario ||
        !usuarioConfirmado ||
        !contrasena ||
        !contrasenaConfirmada
    ) {
        mostrarMensajeRegistro(
            "Debes completar todos los campos.",
            "error"
        );

        agitarTarjeta();

        return;
    }

    // Validar formato del nombre de usuario.
    if (!/^[a-z0-9_-]{4,30}$/.test(usuario)) {
        mostrarMensajeRegistro(
            "El usuario debe tener entre 4 y 30 caracteres. Solo se permiten letras, números, guiones y guiones bajos.",
            "error"
        );

        agitarTarjeta();

        return;
    }

    // Confirmar nombre de usuario.
    if (usuario !== usuarioConfirmado) {
        mostrarMensajeRegistro(
            "Los nombres de usuario no coinciden.",
            "error"
        );

        agitarTarjeta();

        confirmarUsuario.focus();

        return;
    }

    // Validar seguridad de contraseña.
    const requisitos = comprobarRequisitos();

    const todosCumplidos = Object.values(requisitos).every(Boolean);

    if (!todosCumplidos) {
        mostrarMensajeRegistro(
            "La contraseña no cumple todos los requisitos de seguridad.",
            "error"
        );

        agitarTarjeta();

        return;
    }

    // Confirmar contraseña.
    if (contrasena !== contrasenaConfirmada) {
        mostrarMensajeRegistro(
            "Las contraseñas no coinciden.",
            "error"
        );

        agitarTarjeta();

        confirmarContrasena.focus();

        return;
    }

    // Comprobar si el usuario ya existe.
    if (botonRegistro) {
        botonRegistro.disabled = true;
        botonRegistro.textContent = "Creando cuenta...";
    }

    let usuarioExiste = false;

    try {
        usuarioExiste = await esUsuarioEmergencia(usuario);

    } catch (error) {
        console.error(
            "Error al verificar cuenta de emergencia:",
            error
        );
    }

    if (!usuarioExiste) {
        try {
            usuarioExiste = await usuarioExisteSupabase(usuario);

        } catch (error) {
            console.error(
                "Error al verificar usuario en Supabase:",
                error
            );

            restaurarBotonRegistro();

            mostrarMensajeRegistro(
                `No se pudo conectar con Supabase (${error.message}).`,
                "error"
            );

            return;
        }
    }

    if (usuarioExiste) {
        restaurarBotonRegistro();

        mostrarMensajeRegistro(
            "Ese nombre de usuario ya está registrado.",
            "error"
        );

        agitarTarjeta();

        nuevoUsuario.focus();

        return;
    }

    // Crear cuenta administrativa en Supabase.
    const cuentaNueva = {
        usuario: usuario,
        contrasena: contrasena,
        rol: "administrador"
    };

    try {
        await crearUsuarioSupabase(cuentaNueva);

    } catch (error) {
        console.error(
            "Error al guardar usuario en Supabase:",
            error
        );

        restaurarBotonRegistro();

        const mensajeError = error?.code === "23505"
            ? "Ese nombre de usuario ya está registrado."
            : `No se pudo guardar el usuario en Supabase (${error.message}).`;

        mostrarMensajeRegistro(
            mensajeError,
            "error"
        );

        return;
    }

    restaurarBotonRegistro();

    // Registro correcto.
    mostrarMensajeRegistro(
        "¡Usuario creado correctamente! Ya puedes iniciar sesión.",
        "exito"
    );

    formularioRegistro.reset();

    actualizarRequisitos();

    // Preparar el formulario de inicio de sesión.
    campoUsuario.value = usuario;

    setTimeout(() => {
        mostrarFormularioLogin();

        campoUsuario.value = usuario;

        campoContrasena.focus();

    }, 1500);
});


// ========================================
// FUNCIÓN PARA MOSTRAR MENSAJES
// ========================================

function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;

    mensaje.className = tipo
        ? `mensaje ${tipo}`
        : "mensaje";
}

function mostrarMensajeRegistro(texto, tipo) {
    mensajeRegistro.textContent = texto;

    mensajeRegistro.className = tipo
        ? `mensaje ${tipo}`
        : "mensaje";
}


// ========================================
// ANIMACIÓN DE ERROR: TEMBLOR
// ========================================

function agitarTarjeta() {
    if (!tarjetaLogin) return;

    tarjetaLogin.classList.remove("error-shake");

    void tarjetaLogin.offsetWidth;

    tarjetaLogin.classList.add("error-shake");
}