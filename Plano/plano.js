document.addEventListener("DOMContentLoaded", async () => {

    const contenedor = document.getElementById("contenedor-plano");

    try {
        const respuesta = await fetch("./plano.svg");

        if (!respuesta.ok) {
            throw new Error("No se pudo cargar plano.svg");
        }

        const contenidoSVG = await respuesta.text();

        contenedor.innerHTML = contenidoSVG;

        console.log("Plano SVG cargado correctamente");

        const tooltip = document.getElementById("plano-tooltip");
        const tituloTooltip = tooltip.querySelector(".plano-tooltip-title");
        const descripcionTooltip = tooltip.querySelector(".plano-tooltip-description");
        const objetivosTooltip = contenedor.querySelectorAll("[data-tooltip-title]");
        let objetivoActivo = null;
        let objetivoSeleccionado = null;

        objetivosTooltip.forEach((objetivo) => {
            objetivo.setAttribute("tabindex", "0");
            objetivo.classList.add("zona-seleccionable");
            const titulo = objetivo.getAttribute("data-tooltip-title");
            const descripcion = objetivo.getAttribute("data-tooltip-description") || "";
            objetivo.setAttribute(
                "aria-label",
                descripcion ? `${titulo}. ${descripcion}` : titulo
            );
        });

        function obtenerObjetivo(nodo) {
            return nodo instanceof Element ? nodo.closest("[data-tooltip-title]") : null;
        }

        contenedor.addEventListener("click", (evento) => {
            const objetivo = obtenerObjetivo(evento.target);
            if (!objetivo) {
                return;
            }

            if (objetivoSeleccionado === objetivo) {
                objetivo.classList.remove("zona-seleccionada");
                objetivoSeleccionado = null;
                return;
            }

            if (objetivoSeleccionado) {
                objetivoSeleccionado.classList.remove("zona-seleccionada");
            }

            objetivo.classList.add("zona-seleccionada");
            objetivoSeleccionado = objetivo;
        });

        function posicionarTooltip(x, y) {
            const margen = 8;
            const separacion = 14;
            const rectangulo = tooltip.getBoundingClientRect();
            let izquierda = x + separacion;
            let arriba = y + separacion;

            if (izquierda + rectangulo.width > window.innerWidth - margen) {
                izquierda = x - rectangulo.width - separacion;
            }

            if (arriba + rectangulo.height > window.innerHeight - margen) {
                arriba = y - rectangulo.height - separacion;
            }

            tooltip.style.left = `${Math.max(margen, izquierda)}px`;
            tooltip.style.top = `${Math.max(margen, arriba)}px`;
        }

        function mostrarTooltip(objetivo, x, y) {
            if (objetivoActivo && objetivoActivo !== objetivo) {
                objetivoActivo.removeAttribute("aria-describedby");
            }

            objetivoActivo = objetivo;
            tituloTooltip.textContent = objetivo.getAttribute("data-tooltip-title");
            const descripcion = objetivo.getAttribute("data-tooltip-description") || "";
            descripcionTooltip.textContent = descripcion;
            descripcionTooltip.hidden = !descripcion;
            objetivo.setAttribute("aria-describedby", "plano-tooltip");
            tooltip.hidden = false;
            tooltip.setAttribute("aria-hidden", "false");
            posicionarTooltip(x, y);
        }

        function ocultarTooltip() {
            if (objetivoActivo) {
                objetivoActivo.removeAttribute("aria-describedby");
                objetivoActivo = null;
            }

            tooltip.hidden = true;
            tooltip.setAttribute("aria-hidden", "true");
        }

        contenedor.addEventListener("pointerover", (evento) => {
            if (evento.pointerType === "touch") {
                return;
            }

            const objetivo = obtenerObjetivo(evento.target);
            if (!objetivo || objetivo.contains(evento.relatedTarget)) {
                return;
            }

            mostrarTooltip(objetivo, evento.clientX, evento.clientY);
        });

        contenedor.addEventListener("pointermove", (evento) => {
            if (evento.pointerType === "touch") {
                return;
            }

            const objetivo = obtenerObjetivo(evento.target);
            if (objetivo && objetivo === objetivoActivo) {
                posicionarTooltip(evento.clientX, evento.clientY);
            }
        });

        contenedor.addEventListener("pointerout", (evento) => {
            const objetivo = obtenerObjetivo(evento.target);
            if (objetivo && objetivo === objetivoActivo && !objetivo.contains(evento.relatedTarget)) {
                ocultarTooltip();
            }
        });

        contenedor.addEventListener("focusin", (evento) => {
            const objetivo = obtenerObjetivo(evento.target);
            if (!objetivo) {
                return;
            }

            const rectangulo = objetivo.getBoundingClientRect();
            mostrarTooltip(objetivo, rectangulo.left + rectangulo.width / 2, rectangulo.top + rectangulo.height / 2);
        });

        contenedor.addEventListener("focusout", (evento) => {
            const objetivo = obtenerObjetivo(evento.target);
            if (objetivo && objetivo === objetivoActivo && !objetivo.contains(evento.relatedTarget)) {
                ocultarTooltip();
            }
        });

        console.log("Interacciones del plano activadas");

    } catch (error) {
        console.error("Error al cargar el plano:", error);
    }

});
