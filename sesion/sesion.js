// ========================================
// CONFIGURACIÓN DE SUPABASE Y USUARIOS
// ========================================

const SUPABASE_TABLA_USUARIOS = "usuarios";

// Limpiar cualquier registro antiguo en localStorage para garantizar uso exclusivo de BD
try {
    localStorage.removeItem("canaimaUsuarios");
} catch {
    // Ignorar si localStorage no está disponible
}

const usuariosPredeterminados = [
    {
        usuario: "admin",
        contrasena: "admin123",
        rol: "administrador"
    },
    {
        usuario: "visitante",
        contrasena: "visitante123",
        rol: "visitante"
    }
];

function obtenerConexionSupabase() {
    if (!window.CanaimaSupabase) {
        throw new Error("No se inicializó la conexión con Supabase.");
    }

    return window.CanaimaSupabase;
}

async function buscarUsuarioSupabase(usuario) {
    const conexion = obtenerConexionSupabase();

    if (conexion.cliente) {
        const { data, error } = await conexion.cliente
            .from(SUPABASE_TABLA_USUARIOS)
            .select("usuario, contrasena, rol")
            .eq("usuario", usuario)
            .maybeSingle();

        if (error) {
            const err = new Error(
                error.message || "Error al consultar usuarios en Supabase."
            );
            err.code = error.code;
            throw err;
        }

        return data;
    }

    const datos = await conexion.restRequest(
        `${SUPABASE_TABLA_USUARIOS}?usuario=eq.${encodeURIComponent(usuario)}&select=usuario,contrasena,rol&limit=1`
    );

    return Array.isArray(datos) && datos.length > 0 ? datos[0] : null;
}

async function crearUsuarioSupabase(cuentaNueva) {
    const conexion = obtenerConexionSupabase();

    if (conexion.cliente) {
        const { data, error } = await conexion.cliente
            .from(SUPABASE_TABLA_USUARIOS)
            .insert([cuentaNueva])
            .select("usuario, rol")
            .single();

        if (error) {
            const err = new Error(
                error.message || "Error al registrar usuario en Supabase."
            );
            err.code = error.code;
            throw err;
        }

        if (!data || !data.usuario) {
            throw new Error(
                "La base de datos no confirmó el guardado del usuario."
            );
        }

        return data;
    }

    const datos = await conexion.restRequest(SUPABASE_TABLA_USUARIOS, {
        method: "POST",
        headers: {
            Prefer: "return=representation"
        },
        body: cuentaNueva
    });

    if (!Array.isArray(datos) || !datos[0]?.usuario) {
        throw new Error(
            "La base de datos no confirmó el guardado del usuario."
        );
    }

    return datos[0];
}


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

    } catch (error) {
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

botonMostrarRegistro?.addEventListener(
    "click",
    () => {

        if (!esAdministradorActivo()) {

            mostrarMensaje(
                "Solo un administrador puede registrar usuarios.",
                "error"
            );

            return;
        }

        mostrarFormularioRegistro();

    }
);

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

    try {
        const usuarioRemoto = await buscarUsuarioSupabase(usuarioIngresado);

        if (usuarioRemoto) {
            if (usuarioRemoto.contrasena === contrasenaIngresada) {
                usuarioEncontrado = usuarioRemoto;
            }
        } else {
            usuarioEncontrado = usuariosPredeterminados.find((u) => (
                u.usuario === usuarioIngresado &&
                u.contrasena === contrasenaIngresada
            )) || null;
        }
    } catch (error) {
        console.error("Error al consultar Supabase:", error);
        errorSupabase = error;

        usuarioEncontrado = usuariosPredeterminados.find((u) => (
            u.usuario === usuarioIngresado &&
            u.contrasena === contrasenaIngresada
        )) || null;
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

    const sesion = {
        usuario: usuarioEncontrado.usuario,
        rol: usuarioEncontrado.rol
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

    // Comprobar permisos administrativos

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

    // Comprobar campos vacíos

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

    // Validar formato del nombre de usuario

    if (!/^[a-z0-9_-]{4,30}$/.test(usuario)) {

        mostrarMensajeRegistro(
            "El usuario debe tener entre 4 y 30 caracteres. Solo se permiten letras, números, guiones y guiones bajos.",
            "error"
        );

        agitarTarjeta();

        return;
    }

    // Confirmar nombre de usuario

    if (usuario !== usuarioConfirmado) {

        mostrarMensajeRegistro(
            "Los nombres de usuario no coinciden.",
            "error"
        );

        agitarTarjeta();

        confirmarUsuario.focus();

        return;
    }

    // Validar seguridad de contraseña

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

    // Confirmar contraseña

    if (contrasena !== contrasenaConfirmada) {

        mostrarMensajeRegistro(
            "Las contraseñas no coinciden.",
            "error"
        );

        agitarTarjeta();

        confirmarContrasena.focus();

        return;
    }

    // Comprobar si el usuario ya existe en predeterminados o en Supabase

    if (botonRegistro) {
        botonRegistro.disabled = true;
        botonRegistro.textContent = "Creando cuenta...";
    }

    let usuarioExiste = usuariosPredeterminados.some(
        (u) => u.usuario === usuario
    );

    if (!usuarioExiste) {
        try {
            const usuarioRemoto = await buscarUsuarioSupabase(usuario);
            usuarioExiste = Boolean(usuarioRemoto);
        } catch (error) {
            console.error("Error al verificar usuario en Supabase:", error);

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

    // Crear cuenta administrativa en Supabase

    const cuentaNueva = {
        usuario: usuario,
        contrasena: contrasena,
        rol: "administrador"
    };

    try {

        await crearUsuarioSupabase(cuentaNueva);

    } catch (error) {

        console.error("Error al guardar usuario en Supabase:", error);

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

    // Registro correcto

    mostrarMensajeRegistro(
        "¡Usuario creado correctamente! Ya puedes iniciar sesión.",
        "exito"
    );

    formularioRegistro.reset();

    actualizarRequisitos();

    // Preparar el formulario de inicio de sesión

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
    mensaje.className = tipo ? `mensaje ${tipo}` : "mensaje";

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

    tarjetaLogin.classList.remove("error-shake");

    void tarjetaLogin.offsetWidth;

    tarjetaLogin.classList.add("error-shake");

}
