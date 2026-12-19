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

    const zoomBtn = document.getElementById("zoomToggleBtn");
    const zoomMenu = document.getElementById("zoomMenu");
    const zoomInBtn = document.getElementById("zoomInBtn");
    const zoomOutBtn = document.getElementById("zoomOutBtn");
    const zoomResetBtn = document.getElementById("zoomResetBtn");

    if (zoomBtn && zoomMenu && zoomInBtn && zoomOutBtn && zoomResetBtn) {
        zoomBtn.innerHTML = `
            <svg class="zoom-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
        `;

        const mobileQuery = window.matchMedia("(max-width: 768px)");
        const DESKTOP_MIN = 50;
        const DESKTOP_MAX = 250;
        const DESKTOP_DEFAULT = 100;
        const MOVIL_MIN = 100;
        const MOVIL_MAX = 500;
        const MOVIL_DEFAULT = 350;
        const PASO = 25;

        let zoomDesktop = DESKTOP_DEFAULT;
        let zoomMovil = MOVIL_DEFAULT;

        function aplicarZoom() {
            const esMovil = mobileQuery.matches;

            if (esMovil) {
                document.body.classList.remove("plano-zoomed", "plano-zoomed-out");
                document.documentElement.style.setProperty("--plano-zoom-mobile", `${zoomMovil}vw`);
                zoomResetBtn.textContent = `${zoomMovil}%`;
                zoomInBtn.disabled = zoomMovil >= MOVIL_MAX;
                zoomOutBtn.disabled = zoomMovil <= MOVIL_MIN;
                zoomResetBtn.disabled = zoomMovil === MOVIL_DEFAULT;
            } else {
                document.body.classList.toggle("plano-zoomed", zoomDesktop > DESKTOP_DEFAULT);
                document.body.classList.toggle("plano-zoomed-out", zoomDesktop < DESKTOP_DEFAULT);
                document.documentElement.style.setProperty("--plano-zoom", `${zoomDesktop}%`);
                zoomResetBtn.textContent = `${zoomDesktop}%`;
                zoomInBtn.disabled = zoomDesktop >= DESKTOP_MAX;
                zoomOutBtn.disabled = zoomDesktop <= DESKTOP_MIN;
                zoomResetBtn.disabled = zoomDesktop === DESKTOP_DEFAULT;
            }
        }

        function cambiarZoom(delta) {
            if (mobileQuery.matches) {
                const siguiente = Math.min(MOVIL_MAX, Math.max(MOVIL_MIN, zoomMovil + delta));
                if (siguiente === zoomMovil) return;
                const ratioX = document.body.scrollWidth > document.body.clientWidth
                    ? (document.body.scrollLeft + document.body.clientWidth / 2) / document.body.scrollWidth
                    : 0.5;
                zoomMovil = siguiente;
                aplicarZoom();
                requestAnimationFrame(() => {
                    document.body.scrollLeft = ratioX * document.body.scrollWidth - document.body.clientWidth / 2;
                });
            } else {
                const siguiente = Math.min(DESKTOP_MAX, Math.max(DESKTOP_MIN, zoomDesktop + delta));
                if (siguiente === zoomDesktop) return;
                const ratioX = contenedor && contenedor.scrollWidth > contenedor.clientWidth
                    ? (contenedor.scrollLeft + contenedor.clientWidth / 2) / contenedor.scrollWidth
                    : 0.5;
                const ratioY = contenedor && contenedor.scrollHeight > contenedor.clientHeight
                    ? (contenedor.scrollTop + contenedor.clientHeight / 2) / contenedor.scrollHeight
                    : 0.5;
                zoomDesktop = siguiente;
                aplicarZoom();
                if (contenedor && zoomDesktop > DESKTOP_DEFAULT) {
                    requestAnimationFrame(() => {
                        contenedor.scrollLeft = ratioX * contenedor.scrollWidth - contenedor.clientWidth / 2;
                        contenedor.scrollTop = ratioY * contenedor.scrollHeight - contenedor.clientHeight / 2;
                    });
                }
            }
        }

        function toggleMenu(forzarEstado) {
            const abrir = typeof forzarEstado === "boolean" ? forzarEstado : zoomMenu.hidden;
            zoomMenu.hidden = !abrir;
            zoomBtn.setAttribute("aria-expanded", abrir ? "true" : "false");
        }

        zoomBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleMenu();
        });

        zoomInBtn.addEventListener("click", () => cambiarZoom(PASO));
        zoomOutBtn.addEventListener("click", () => cambiarZoom(-PASO));
        zoomResetBtn.addEventListener("click", () => {
            if (mobileQuery.matches) {
                zoomMovil = MOVIL_DEFAULT;
            } else {
                zoomDesktop = DESKTOP_DEFAULT;
            }
            aplicarZoom();
        });

        document.addEventListener("click", (e) => {
            if (!zoomMenu.hidden && !zoomMenu.contains(e.target) && !zoomBtn.contains(e.target)) {
                toggleMenu(false);
            }
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && !zoomMenu.hidden) {
                toggleMenu(false);
            }
        });

        if (mobileQuery.addEventListener) {
            mobileQuery.addEventListener("change", aplicarZoom);
        } else {
            window.addEventListener("resize", aplicarZoom);
        }

        aplicarZoom();
    }

    if (contenedor) {
        let arrastrando = false;
        let seMovio = false;
        let suprimirClick = false;
        let inicioX = 0;
        let inicioY = 0;
        let scrollInicioX = 0;
        let scrollInicioY = 0;

        contenedor.addEventListener("click", (e) => {
            if (suprimirClick) {
                suprimirClick = false;
                e.stopPropagation();
                e.preventDefault();
            }
        }, true);

        contenedor.addEventListener("pointerdown", (e) => {
            if (e.pointerType !== "mouse" || e.button !== 0) return;
            if (!document.body.classList.contains("plano-zoomed")) return;
            arrastrando = true;
            seMovio = false;
            inicioX = e.clientX;
            inicioY = e.clientY;
            scrollInicioX = contenedor.scrollLeft;
            scrollInicioY = contenedor.scrollTop;
        });

        window.addEventListener("pointermove", (e) => {
            if (!arrastrando) return;
            const dx = e.clientX - inicioX;
            const dy = e.clientY - inicioY;
            if (!seMovio && Math.hypot(dx, dy) > 4) {
                seMovio = true;
                contenedor.classList.add("is-panning");
            }
            if (seMovio) {
                contenedor.scrollLeft = scrollInicioX - dx;
                contenedor.scrollTop = scrollInicioY - dy;
            }
        });

        function terminarArrastre() {
            if (!arrastrando) return;
            arrastrando = false;
            contenedor.classList.remove("is-panning");
            if (seMovio) {
                suprimirClick = true;
                setTimeout(() => { suprimirClick = false; }, 0);
            }
        }

        window.addEventListener("pointerup", terminarArrastre);
        window.addEventListener("pointercancel", terminarArrastre);
    }

});
