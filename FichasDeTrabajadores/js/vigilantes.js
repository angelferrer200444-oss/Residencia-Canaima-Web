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
    let editando = false;
    let cambiosSinGuardar = false;

    const titulo = document.getElementById("vigilanteName");
    const posicion = document.getElementById("vigilantePosition");
    const tabla = document.getElementById("vigilanteTableBody");

    const controlesAdmin = document.getElementById("workerAdminControls");
    const editarBtn = document.getElementById("editWorkerBtn");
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

    function mostrarMensaje(texto) {
        mensaje.textContent = texto;
        mensaje.hidden = false;
    }

    function ocultarMensaje() {
        mensaje.textContent = "";
        mensaje.hidden = true;
    }

    function mostrarVigilante() {

        const datos = vigilantes[vigilanteActual];

        titulo.textContent = `Vigilante ${vigilanteActual + 1}`;

        posicion.textContent =
            `Vigilante ${vigilanteActual + 1} de ${vigilantes.length}`;

        campos.forEach(campo => {

            const celda = tabla.querySelector(
                `[data-field="${campo}"]`
            );

            if (celda) {
                celda.textContent = datos[campo] || "—";
            }

        });

        const sinNavegacion = vigilantes.length <= 1;
        anteriorBtn.disabled = sinNavegacion;
        siguienteBtn.disabled = sinNavegacion;
    }

    function activarEdicion() {

        if (!esAdministrador()) return;

        editando = true;
        cambiosSinGuardar = false;

        ocultarMensaje();

        const datos = vigilantes[vigilanteActual];

        campos.forEach(campo => {

            const celda = tabla.querySelector(
                `[data-field="${campo}"]`
            );

            const input = document.createElement("input");
            input.type = "text";
            input.className = "worker-edit-input";
            input.value = datos[campo] || "";
            input.dataset.field = campo;
            input.setAttribute(
                "aria-label",
                `Información de ${campo}`
            );

            input.addEventListener("input", comprobarCambios);

            celda.textContent = "";
            celda.appendChild(input);

        });

        editarBtn.hidden = true;
        guardarBtn.hidden = false;
        cancelarBtn.hidden = false;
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

        ocultarMensaje();
    }

    function guardarEdicion() {

        if (!editando) return;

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

        editando = false;
        cambiosSinGuardar = false;

        mostrarVigilante();
        restaurarBotones();

        mostrarMensaje("Información guardada correctamente.");
    }

    function restaurarBotones() {

        editarBtn.hidden = false;
        guardarBtn.hidden = true;
        cancelarBtn.hidden = true;
    }

    function cancelarEdicion() {

        if (!editando) return;

        if (
            cambiosSinGuardar &&
            !confirm("Tienes cambios sin guardar. ¿Estás seguro de que deseas descartarlos?")
        ) {
            return;
        }

        editando = false;
        cambiosSinGuardar = false;

        mostrarVigilante();
        restaurarBotones();
        ocultarMensaje();
    }

    function cambiarVigilante(nuevaPosicion) {

        if (editando) {

            if (
                cambiosSinGuardar &&
                !confirm("Tienes cambios sin guardar. ¿Deseas descartarlos y cambiar de vigilante?")
            ) {
                return;
            }

            editando = false;
            cambiosSinGuardar = false;
            restaurarBotones();
        }

        vigilanteActual = nuevaPosicion;

        mostrarVigilante();
        ocultarMensaje();
    }

    editarBtn.addEventListener("click", activarEdicion);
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

        if (editando && cambiosSinGuardar && esAdministrador()) {
            event.preventDefault();
            event.returnValue = "";
        }

    });

    if (esAdministrador()) {
        controlesAdmin.hidden = false;
    }

    mostrarVigilante();

});