document.addEventListener("DOMContentLoaded", () => {

    const VIGILANTES_KEY = "canaimaVigilantes";

    const campos = [
        "nombre",
        "apellido",
        "foto",
        "cedula",
        "inicio",
        "vacaciones",
        "copiaFoto",
        "copiaCedula",
        "buenaConducta",
        "cartaResidencia"
    ];

    const vigilantesIniciales = [
        {
            nombre: "",
            apellido: "",
            foto: "",
            cedula: "",
            inicio: "",
            vacaciones: "",
            copiaFoto: "",
            copiaCedula: "",
            buenaConducta: "",
            cartaResidencia: ""
        },
        {
            nombre: "",
            apellido: "",
            foto: "",
            cedula: "",
            inicio: "",
            vacaciones: "",
            copiaFoto: "",
            copiaCedula: "",
            buenaConducta: "",
            cartaResidencia: ""
        }
    ];

    let vigilantes = cargarVigilantes();
    let vigilanteActual = 0;
    let cambiosSinGuardar = false;

    const titulo = document.getElementById("vigilanteName");
    const posicion = document.getElementById("vigilantePosition");
    const tabla = document.getElementById("vigilanteTableBody");

    const controlesAdmin = document.getElementById("workerAdminControls");
    const guardarBtn = document.getElementById("saveWorkerBtn");
    const cancelarBtn = document.getElementById("cancelWorkerBtn");
    const mensaje = document.getElementById("workerSaveMessage");

    const anteriorBtn = document.getElementById("vigilantePrev");
    const siguienteBtn = document.getElementById("vigilanteNext");

    function esAdministrador() {
        try {
            const sesion = JSON.parse(
                sessionStorage.getItem("canaimaSesion")
            );

            return sesion && sesion.rol === "administrador";

        } catch (error) {
            return false;
        }
    }

    function cargarVigilantes() {
        try {
            const guardados = JSON.parse(
                localStorage.getItem(VIGILANTES_KEY)
            );

            if (!Array.isArray(guardados)) {
                return structuredClone(vigilantesIniciales);
            }

            return vigilantesIniciales.map((inicial, index) => ({
                ...inicial,
                ...(guardados[index] || {})
            }));

        } catch (error) {
            return structuredClone(vigilantesIniciales);
        }
    }

    function guardarVigilantes() {
        localStorage.setItem(
            VIGILANTES_KEY,
            JSON.stringify(vigilantes)
        );
    }

    function mostrarMensaje(texto, esNeutral = false) {
        mensaje.classList.toggle("is-neutral", esNeutral);
        mensaje.textContent = texto;
        mensaje.hidden = false;
    }

    function ocultarMensaje() {
        mensaje.classList.remove("is-neutral");
        mensaje.textContent = "";
        mensaje.hidden = true;
    }

    function mostrarVigilante() {

        const datos = vigilantes[vigilanteActual];
        const administrador = esAdministrador();

        cambiosSinGuardar = false;

        titulo.textContent = `Vigilante ${vigilanteActual + 1}`;

        posicion.textContent =
            `Vigilante ${vigilanteActual + 1} de ${vigilantes.length}`;

        campos.forEach(campo => {

            const celda = tabla.querySelector(
                `[data-field="${campo}"]`
            );

            if (!celda) return;

            if (administrador) {
                const input = document.createElement("input");
                input.type = "text";
                input.className = "worker-edit-input";
                input.value = datos[campo] || "";
                input.placeholder = "Escribir información...";
                input.dataset.field = campo;
                input.setAttribute(
                    "aria-label",
                    `Información de ${campo}`
                );

                input.addEventListener("input", comprobarCambios);

                celda.textContent = "";
                celda.appendChild(input);
            } else {
                celda.textContent = datos[campo] || "—";
            }

        });

        if (cancelarBtn) {
            cancelarBtn.hidden = true;
        }

        const sinNavegacion = vigilantes.length <= 1;
        anteriorBtn.disabled = sinNavegacion;
        siguienteBtn.disabled = sinNavegacion;
    }

    function comprobarCambios() {

        const datosOriginales = vigilantes[vigilanteActual];

        cambiosSinGuardar = campos.some(campo => {

            const input = tabla.querySelector(
                `[data-field="${campo}"] input`
            );

            return input &&
                input.value.trim() !== (datosOriginales[campo] || "");

        });

        if (cancelarBtn) {
            cancelarBtn.hidden = !cambiosSinGuardar;
        }

        ocultarMensaje();
    }

    function guardarEdicion() {

        if (!esAdministrador()) return;

        if (!cambiosSinGuardar) {
            mostrarMensaje("No hay cambios para guardar.", true);
            return;
        }

        const nuevosDatos = {};

        campos.forEach(campo => {

            const input = tabla.querySelector(
                `[data-field="${campo}"] input`
            );

            nuevosDatos[campo] = input
                ? input.value.trim()
                : "";

        });

        vigilantes[vigilanteActual] = nuevosDatos;

        guardarVigilantes();

        cambiosSinGuardar = false;

        mostrarVigilante();

        mostrarMensaje("Información guardada correctamente.");
    }

    function cancelarEdicion() {

        if (!esAdministrador()) return;

        if (
            cambiosSinGuardar &&
            !confirm("Tienes cambios sin guardar. ¿Estás seguro de que deseas descartarlos?")
        ) {
            return;
        }

        cambiosSinGuardar = false;

        mostrarVigilante();
        ocultarMensaje();
    }

    function cambiarVigilante(nuevaPosicion) {

        if (
            esAdministrador() &&
            cambiosSinGuardar &&
            !confirm("Tienes cambios sin guardar. ¿Deseas descartarlos y cambiar de vigilante?")
        ) {
            return;
        }

        cambiosSinGuardar = false;

        vigilanteActual = nuevaPosicion;

        mostrarVigilante();
        ocultarMensaje();
    }

    guardarBtn.addEventListener("click", guardarEdicion);
    cancelarBtn.addEventListener("click", cancelarEdicion);

    anteriorBtn.addEventListener("click", () => {
        if (vigilantes.length <= 1) return;
        const nuevaPosicion =
            (vigilanteActual - 1 + vigilantes.length) % vigilantes.length;
        cambiarVigilante(nuevaPosicion);
    });

    siguienteBtn.addEventListener("click", () => {
        if (vigilantes.length <= 1) return;
        const nuevaPosicion = (vigilanteActual + 1) % vigilantes.length;
        cambiarVigilante(nuevaPosicion);
    });

    window.addEventListener("beforeunload", event => {

        if (cambiosSinGuardar && esAdministrador()) {
            event.preventDefault();
            event.returnValue = "";
        }

    });

    if (esAdministrador()) {
        controlesAdmin.hidden = false;
    }

    mostrarVigilante();

});