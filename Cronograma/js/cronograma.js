/* ========================================
   RESIDENCIA CANAIMA
   CRONOGRAMA DE LIMPIEZA
   Modo administrador y visitante
======================================== */

const CRONOGRAMA_KEY = "canaimaCronograma";

/* ========================================
   DATOS INICIALES
======================================== */

const cronogramaInicial = [
    { dia: "Lunes", descripcion: "", habilitado: false },
    { dia: "Martes", descripcion: "", habilitado: false },
    { dia: "Miércoles", descripcion: "", habilitado: false },
    { dia: "Jueves", descripcion: "", habilitado: false },
    { dia: "Viernes", descripcion: "", habilitado: false },
    { dia: "Sábado", descripcion: "", habilitado: false },
    { dia: "Domingo", descripcion: "", habilitado: false }
];

/* ========================================
   INICIO
======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const scheduleTableBody = document.getElementById("scheduleTableBody");
    const scheduleAdminControls = document.getElementById("scheduleAdminControls");
    const saveScheduleBtn = document.getElementById("saveScheduleBtn");
    const scheduleSaveMessage = document.getElementById("scheduleSaveMessage");

    /* ========================================
       COMPROBAR ADMINISTRADOR
    ======================================== */

    function esAdministrador() {
        try {
            const sesion = JSON.parse(
                sessionStorage.getItem("canaimaSesion")
            );

            return sesion?.rol === "administrador";

        } catch {
            return false;
        }
    }

    /* ========================================
       CARGAR CRONOGRAMA
    ======================================== */

    function cargarCronograma() {

        const guardado = localStorage.getItem(CRONOGRAMA_KEY);

        if (guardado === null) {
            return cronogramaInicial.map(dia => ({ ...dia }));
        }

        try {

            const datos = JSON.parse(guardado);

            if (!Array.isArray(datos)) {
                return cronogramaInicial.map(dia => ({ ...dia }));
            }

            return cronogramaInicial.map(diaInicial => {

                const diaGuardado = datos.find(
                    dia => dia.dia === diaInicial.dia
                );

                if (!diaGuardado) {
                    return { ...diaInicial };
                }

                const descripcion =
                    typeof diaGuardado.descripcion === "string"
                        ? diaGuardado.descripcion
                        : "";

                return {
                    dia: diaInicial.dia,
                    descripcion: descripcion,
                    habilitado: descripcion.trim().length > 0
                };
            });

        } catch (error) {

            console.error(
                "Error al cargar el cronograma:",
                error
            );

            return cronogramaInicial.map(dia => ({ ...dia }));
        }
    }

    let cronograma = cargarCronograma();

    /* ========================================
       GUARDAR CRONOGRAMA
    ======================================== */

    function guardarCronograma() {

        // Recalcular estados antes de guardar
        cronograma.forEach(dia => {
            dia.habilitado = dia.descripcion.trim().length > 0;
        });

        localStorage.setItem(
            CRONOGRAMA_KEY,
            JSON.stringify(cronograma)
        );
    }

    /* ========================================
       RENDERIZAR CRONOGRAMA
    ======================================== */

    function renderizarCronograma() {

        const administrador = esAdministrador();

        scheduleAdminControls.hidden = !administrador;
        scheduleTableBody.innerHTML = "";

        // Encabezados: ocultar Estado para visitantes
        const encabezados = document.querySelectorAll(
            ".schedule-table thead th"
        );

        if (encabezados.length >= 3) {
            encabezados[2].hidden = !administrador;
        }

        cronograma.forEach((dia, index) => {

            const fila = document.createElement("tr");

            /* ========================================
               COLUMNA DÍA
            ======================================== */

            const celdaDia = document.createElement("td");

            celdaDia.textContent = dia.dia;

            /* ========================================
               COLUMNA DESCRIPCIÓN
            ======================================== */

            const celdaDescripcion = document.createElement("td");

            if (administrador) {

                const campoDescripcion = document.createElement("textarea");

                campoDescripcion.className = "schedule-description-input";
                campoDescripcion.value = dia.descripcion;
                campoDescripcion.rows = 2;

                campoDescripcion.placeholder = "Escribe la actividad del día...";

                campoDescripcion.setAttribute(
                    "aria-label",
                    `Descripción del día ${dia.dia}`
                );

                campoDescripcion.addEventListener("input", () => {

                    cronograma[index].descripcion = campoDescripcion.value;

                    // Activación automática según la descripción
                    cronograma[index].habilitado =
                        campoDescripcion.value.trim().length > 0;

                    scheduleSaveMessage.hidden = true;
                });

                celdaDescripcion.appendChild(campoDescripcion);

            } else {

                // El visitante solo ve la actividad o el mensaje predeterminado
                celdaDescripcion.textContent = dia.habilitado
                    ? dia.descripcion
                    : "No hay actividad";
            }

            fila.appendChild(celdaDia);
            fila.appendChild(celdaDescripcion);

            /* ========================================
               COLUMNA ESTADO
               EXCLUSIVA DEL ADMINISTRADOR
            ======================================== */

            if (administrador) {

                const celdaEstado = document.createElement("td");

                const estado = document.createElement("span");

                estado.className = dia.habilitado
                    ? "schedule-status-enabled"
                    : "schedule-status-disabled";

                estado.textContent = dia.habilitado
                    ? "Habilitado"
                    : "No habilitado";

                celdaEstado.appendChild(estado);

                fila.appendChild(celdaEstado);
            }

            scheduleTableBody.appendChild(fila);
        });
    }

    /* ========================================
       BOTÓN GUARDAR
    ======================================== */

    saveScheduleBtn.addEventListener("click", () => {

        if (!esAdministrador()) {
            return;
        }

        guardarCronograma();

        scheduleSaveMessage.hidden = false;

        scheduleSaveMessage.textContent =
            "Cronograma actualizado correctamente.";

        // Actualizar la vista con los estados definitivos
        renderizarCronograma();

        // Mantener el mensaje visible después del renderizado
        scheduleSaveMessage.hidden = false;
        scheduleSaveMessage.textContent =
            "Cronograma actualizado correctamente.";
    });

    /* ========================================
       RENDERIZADO INICIAL
    ======================================== */

    renderizarCronograma();

});

