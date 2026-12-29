(() => {

    let cambiosSinGuardar = false;

    // ========================================
    // COMPROBAR SESIÓN
    // ========================================

    function esAdministrador() {
        try {
            const sesion = JSON.parse(
                sessionStorage.getItem("canaimaSesion") || "null"
            );

            return Boolean(
                sesion &&
                sesion.usuario &&
                sesion.rol === "administrador"
            );

        } catch (error) {
            return false;
        }
    }


    // ========================================
    // UTILIDADES
    // ========================================

    function parsearLinea(linea) {
        return linea.split(";").map(dato => dato.trim());
    }

    function obtenerIndicesTexto(configuracion) {
        return configuracion.indicesTexto ||
            Array.from(
                { length: configuracion.camposTexto },
                (_, indice) => indice
            );
    }

    function ajustarAnchoNumero(input, minCh = 9) {
        const longitud = (input.value || "").length;
        input.style.minWidth = `${Math.max(longitud + 3, minCh)}ch`;
    }

    function crearInput(valor, indiceDato) {
        const esDescripcion = indiceDato === 1;

        const input = document.createElement(
            esDescripcion ? "textarea" : "input"
        );

        if (esDescripcion) {
            input.rows = 1;

            // Ajustar altura automáticamente según el texto.
            const ajustarAltura = () => {
                input.style.height = "auto";
                if (input.scrollHeight > 0) {
                    input.style.height = `${input.scrollHeight}px`;
                }
            };

            input.addEventListener("input", ajustarAltura);

            if (typeof ResizeObserver !== "undefined") {
                let ultimoAncho = 0;
                const observador = new ResizeObserver(() => {
                    if (input.clientWidth !== ultimoAncho) {
                        ultimoAncho = input.clientWidth;
                        ajustarAltura();
                    }
                });
                observador.observe(input);
            }

        } else {
            input.type = "text";
        }

        input.value = valor ?? "";
        input.className = "admin-cell-input";
        input.dataset.datoIndex = String(indiceDato);

        input.setAttribute(
            "aria-label",
            `Editar dato ${indiceDato + 1}`
        );

        // Ajustar también cuando se carga una descripción existente.
        if (esDescripcion) {
            requestAnimationFrame(() => {
                input.style.height = "auto";
                input.style.height = `${input.scrollHeight}px`;
            });
        }

        return input;
    }



    function insertarInputEditable(celda, input) {
        const texto = document.createElement("span");

        texto.className = "admin-cell-text-index";
        texto.textContent = input.value;

        input.addEventListener("input", () => {
            texto.textContent = input.value;
        });

        celda.appendChild(input);
        celda.appendChild(texto);
    }


    // ========================================
    // CELDAS EDITABLES
    // ========================================

    function crearFilaEditable(
        datos,
        configuracion,
        indiceOriginal = null
    ) {
        const fila = document.createElement("tr");

        fila.classList.add("admin-movement-row");

        if (indiceOriginal !== null) {
            fila.dataset.lineaIndex = String(indiceOriginal);
        } else {
            fila.dataset.adminNewRow = "true";
        }

        const indicesTexto = obtenerIndicesTexto(configuracion);

        indicesTexto.forEach((indiceDato, indiceCampo) => {
            const celda = document.createElement("td");

            const valor = datos[indiceDato] || "";
            const input = crearInput(valor, indiceDato);

            const indiceNumericoInicial =
                configuracion.indiceNumericoInicial === undefined
                    ? 2
                    : configuracion.indiceNumericoInicial;

            if (indiceDato === 0) {
                ajustarAnchoNumero(input, 7);
                input.addEventListener("input", () => {
                    ajustarAnchoNumero(input, 7);
                });
            }

            if (
                configuracion.tieneNumeros &&
                indiceCampo >= indiceNumericoInicial
            ) {
                celda.classList.add("number");
                ajustarAnchoNumero(input);
                input.addEventListener("input", () => {
                    ajustarAnchoNumero(input);
                });
            }

            insertarInputEditable(celda, input);

            fila.appendChild(celda);
        });

        // Celda de factura.
        const celdaFactura = document.createElement("td");
        celdaFactura.classList.add("invoice-cell");

        const inputFactura = crearInput(
            datos[configuracion.indiceFactura] || "",
            configuracion.indiceFactura
        );

        insertarInputEditable(celdaFactura, inputFactura);

        fila.appendChild(celdaFactura);

        // Celda para eliminar.
        const celdaAcciones = document.createElement("td");

        celdaAcciones.className = "admin-actions-cell";

        const botonEliminar = document.createElement("button");

        botonEliminar.type = "button";
        botonEliminar.className = "admin-delete-row";
        botonEliminar.textContent = "Eliminar";
        botonEliminar.title = "Eliminar este movimiento";

        botonEliminar.addEventListener("click", () => {
            const confirmar = confirm(
                "¿Seguro que deseas eliminar este movimiento?"
            );

            if (confirmar) {
                cambiosSinGuardar = true;
                botonEliminar.disabled = true;

                fila.classList.add("admin-row-disintegrate");

                fila.querySelectorAll("td").forEach((celda, indice) => {
                    celda.style.animationDelay = `${indice * 70}ms`;
                });

                fila.addEventListener("animationend", (evento) => {
                    if (evento.target === fila) {
                        fila.remove();
                    }
                }, { once: true });

                // Respaldo por si el navegador no dispara animationend.
                setTimeout(() => {
                    if (fila.isConnected) {
                        fila.remove();
                    }
                }, 1200);
            }
        });


        celdaAcciones.appendChild(botonEliminar);
        fila.appendChild(celdaAcciones);

        return fila;
    }


    // ========================================
    // BOTONES DE ACCIÓN (AGREGAR Y GUARDAR)
    // ========================================

    function crearBotonAgregar(configuracion, tabla) {
        const boton = document.createElement("button");

        boton.type = "button";
        boton.className = "admin-add-button";
        boton.textContent = "+ Agregar movimiento";

        boton.addEventListener("click", () => {
            const datos = Array(
                configuracion.maxDatos
            ).fill("");

            const nuevaFila = crearFilaEditable(
                datos,
                configuracion
            );

            tabla.appendChild(nuevaFila);

            cambiosSinGuardar = true;

            nuevaFila.classList.add("admin-row-enter");

            nuevaFila.addEventListener("animationend", () => {
                nuevaFila.classList.remove("admin-row-enter");
            }, { once: true });

            const primerInput = nuevaFila.querySelector("input, textarea");

            if (primerInput) {
                primerInput.focus();
            }
        });

        return boton;
    }


    // ========================================
    // RESUMEN EDITABLE
    // ========================================

    function actualizarResumenEditable(
        resumen,
        configuracion
    ) {
        if (
            !configuracion.resumen ||
            !resumen ||
            resumen.length < 5
        ) {
            return;
        }

        resumen.forEach((elemento, indice) => {
            const valorActual = elemento.textContent.trim();

            elemento.textContent = "";

            const input = document.createElement("input");

            input.type = "text";
            input.className = "admin-summary-input";
            input.value = valorActual === "—" ? "" : valorActual;
            input.dataset.summaryIndex = String(indice);

            input.setAttribute(
                "aria-label",
                `Editar valor del resumen ${indice + 1}`
            );

            ajustarAnchoNumero(input, 10);
            input.addEventListener("input", () => {
                ajustarAnchoNumero(input, 10);
            });

            elemento.appendChild(input);
        });
    }


    // ========================================
    // BOTÓN GUARDAR
    // ========================================

    function crearContenedorGuardar(tabla, configuracion) {
        let contenedor = document.getElementById(
            "admin-save-container"
        );

        if (contenedor) {
            contenedor.remove();
        }

        contenedor = document.createElement("div");

        contenedor.id = "admin-save-container";
        contenedor.className = "admin-save-container";

        const botonAgregar = crearBotonAgregar(configuracion, tabla);

        const boton = document.createElement("button");

        boton.type = "button";
        boton.className = "admin-save-button";
        boton.textContent = "Guardar cambios";

        const mensaje = document.createElement("p");

        mensaje.className = "admin-save-message";
        mensaje.setAttribute("aria-live", "polite");

        contenedor.appendChild(botonAgregar);
        contenedor.appendChild(boton);
        contenedor.appendChild(mensaje);

        const tablaContenedora =
            tabla.closest(".table-wrap") ||
            tabla.closest(".ledger") ||
            tabla;

        tablaContenedora.insertAdjacentElement(
            "afterend",
            contenedor
        );

        return { contenedor, boton, mensaje };
    }


    // ========================================
    // RECUPERAR LOS DATOS EDITADOS
    // ========================================

    function obtenerDatosFila(fila, datosOriginales) {
        const datos = [...datosOriginales];

        fila.querySelectorAll(
            "input[data-dato-index], textarea[data-dato-index]"
        ).forEach(input => {
            const indice = Number(input.dataset.datoIndex);

            datos[indice] = input.value.trim();
        });

        return datos;
    }



    // ========================================
    // ACTUALIZAR LÍNEA RESUMEN
    // ========================================

    function obtenerResumenEditado(lineas, resumen, configuracion) {
        if (
            !configuracion.resumen ||
            !resumen ||
            resumen.length < 5
        ) {
            return lineas;
        }

        const valores = Array.from(
            resumen
        ).slice(0, 5).map(elemento => {
            const input = elemento.querySelector(
                "input[data-summary-index]"
            );

            return input ? input.value.trim() : elemento.textContent.trim();
        });

        const indiceResumen = lineas.findIndex(linea => {
            return parsearLinea(linea)[0] === "RESUMEN";
        });

        if (indiceResumen !== -1) {
            const datos = parsearLinea(lineas[indiceResumen]);

            for (let i = 0; i < 5; i++) {
                datos[i + 1] = valores[i];
            }

            lineas[indiceResumen] = datos.join(";");

        } else {
            lineas.push(["RESUMEN", ...valores].join(";"));
        }

        return lineas;
    }


    // ========================================
    // CONSTRUIR DATOS PARA GUARDAR
    // ========================================

    function construirDatosActualizados(contexto) {
        const {
            lineas,
            tabla,
            resumen,
            configuracion
        } = contexto;

        const lineasOriginales = [...lineas];

        const movimientosEditados = new Map();
        const movimientosNuevos = [];

        const filas = tabla.querySelectorAll(
            "tr.admin-movement-row"
        );

        filas.forEach(fila => {
            const indiceOriginal = fila.dataset.lineaIndex;

            if (indiceOriginal !== undefined) {
                const indice = Number(indiceOriginal);

                const datosOriginales = parsearLinea(
                    lineasOriginales[indice]
                );

                const datosActualizados = obtenerDatosFila(
                    fila,
                    datosOriginales
                );

                movimientosEditados.set(
                    indice,
                    datosActualizados.join(";")
                );

            } else {
                const datos = Array(
                    configuracion.maxDatos
                ).fill("");

                const datosActualizados = obtenerDatosFila(
                    fila,
                    datos
                );

                const tieneContenido = datosActualizados.some(
                    dato => dato.trim() !== ""
                );

                if (tieneContenido) {
                    movimientosNuevos.push(
                        datosActualizados.join(";")
                    );
                }
            }
        });

        const resultado = [];

        lineasOriginales.forEach((linea, indice) => {
            const datos = parsearLinea(linea);

            const esMovimiento =
                datos[0] !== "CIERRE" &&
                datos[0] !== "RESUMEN";

            if (!esMovimiento) {
                resultado.push(linea);
                return;
            }

            // Si el movimiento sigue presente, actualizamos su contenido.
            // Si fue eliminado, no lo añadimos al resultado.
            if (movimientosEditados.has(indice)) {
                resultado.push(
                    movimientosEditados.get(indice)
                );
            }
        });

        // Los movimientos nuevos se agregan al final.
        resultado.push(...movimientosNuevos);

        return obtenerResumenEditado(
            resultado,
            resumen,
            configuracion
        );
    }


    // ========================================
    // GUARDAR CAMBIOS
    // ========================================

    function guardarCambios(contexto) {
        if (!cambiosSinGuardar) {
            const mensajeActual = document.querySelector(
                "#admin-save-container .admin-save-message"
            );

            if (mensajeActual) {
                mensajeActual.classList.add("is-neutral");
                mensajeActual.textContent = "No hay cambios para guardar.";
            }

            return;
        }

        const {
            tipo,
            mes,
            anio,
            tabla,
            onGuardar
        } = contexto;

        const clave = `canaimaGastos_${tipo}_${mes}_${anio}`;

        const nuevasLineas = construirDatosActualizados(
            contexto
        );

        try {
            localStorage.setItem(
                clave,
                JSON.stringify(nuevasLineas)
            );

            cambiosSinGuardar = false;

            // Actualizamos la tabla principal.
            if (typeof onGuardar === "function") {
                onGuardar(nuevasLineas);
            }

            // El editor se reconstruye después de actualizar la tabla.
            const mensajeActual = document.querySelector(
                "#admin-save-container .admin-save-message"
            );

            const botonActual = document.querySelector(
                "#admin-save-container .admin-save-button"
            );

            if (mensajeActual) {
                mensajeActual.classList.remove("is-neutral");
                mensajeActual.textContent =
                    "Cambios guardados correctamente.";
            }

            if (botonActual) {
                botonActual.textContent = "Guardado";
                botonActual.disabled = true;

                setTimeout(() => {
                    const botonNuevo = document.querySelector(
                        "#admin-save-container .admin-save-button"
                    );

                    if (botonNuevo) {
                        botonNuevo.textContent = "Guardar cambios";
                        botonNuevo.disabled = false;
                    }
                }, 1800);
            }

        } catch (error) {
            console.error("Error al guardar los cambios:", error);

            const mensaje = document.querySelector(
                "#admin-save-container .admin-save-message"
            );

            if (mensaje) {
                mensaje.textContent =
                    "No se pudieron guardar los cambios.";
            }
        }
    }


    // ========================================
    // ACTIVAR MODO ADMINISTRADOR
    // ========================================

    function actualizar(contexto) {
        cambiosSinGuardar = false;

        if (!esAdministrador()) {
            document.body.classList.remove(
                "admin-gastos-active"
            );

            const contenedor = document.getElementById(
                "admin-save-container"
            );

            if (contenedor) {
                contenedor.remove();
            }

            contexto.encabezados
                .querySelectorAll("[data-admin-column]")
                .forEach(elemento => elemento.remove());

            return;
        }

        const {
            lineas,
            tabla,
            encabezados,
            resumen,
            configuracion
        } = contexto;

        document.body.classList.add(
            "admin-gastos-active"
        );

        // Evitamos duplicar la columna de acciones.
        encabezados
            .querySelectorAll("[data-admin-column]")
            .forEach(elemento => elemento.remove());

        const thAcciones = document.createElement("th");

        thAcciones.textContent = "Acciones";
        thAcciones.dataset.adminColumn = "true";

        encabezados.appendChild(thAcciones);

        // Reconstruimos las filas con sus campos editables.
        tabla.innerHTML = "";

        lineas.forEach((linea, indice) => {
            const datos = parsearLinea(linea);

            if (
                datos[0] === "CIERRE" ||
                datos[0] === "RESUMEN"
            ) {
                return;
            }

            if (
                datos.length < configuracion.minDatos ||
                datos.length > configuracion.maxDatos
            ) {
                return;
            }

            const fila = crearFilaEditable(
                datos,
                configuracion,
                indice
            );

            tabla.appendChild(fila);
        });

        // Habilitamos la edición del resumen.
        actualizarResumenEditable(
            resumen,
            configuracion
        );

        // Creamos los botones de agregar movimiento y guardar cambios fuera del scroll de la tabla.
        const { boton } = crearContenedorGuardar(tabla, configuracion);

        boton.addEventListener("click", () => {
            guardarCambios(contexto);
        });
    }

    


    // ========================================
    // ADVERTENCIA DE CAMBIOS SIN GUARDAR
    // ========================================

    document.addEventListener("input", (event) => {
        if (!esAdministrador()) return;

        if (event.target.matches(".admin-cell-input, .admin-summary-input")) {
            cambiosSinGuardar = true;
        }
    });

    document.addEventListener("click", (event) => {
        if (!esAdministrador() || !cambiosSinGuardar) return;

        const accionSalida = event.target.closest(
            ".back-button, a[href], .period-select-menu button, .period-select-option"
        );

        if (!accionSalida) return;

        const confirmar = confirm(
            "Tienes cambios sin guardar. ¿Estás seguro de que deseas salir y perder los cambios?"
        );

        if (!confirmar) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
        } else {
            cambiosSinGuardar = false;
        }
    }, true);

    window.addEventListener("beforeunload", (event) => {
        if (esAdministrador() && cambiosSinGuardar) {
            event.preventDefault();
            event.returnValue = "";
        }
    });

    // ========================================
    // EXPONER FUNCIONES
    // ========================================

    window.CanaimaAdminGastos = {
        actualizar
    };

})();

document.addEventListener("DOMContentLoaded", () => {
    const tabla = document.querySelector(".ledger");
    if (!tabla) return;

    let presionando = false;
    let inicioX = 0;
    let desplazamientoInicial = 0;

    tabla.addEventListener("mousedown", (e) => {
        if (e.target.closest("input, button, a, select")) return;

        presionando = true;
        inicioX = e.pageX;
        desplazamientoInicial = tabla.scrollLeft;
    });

    document.addEventListener("mouseup", () => {
        presionando = false;
    });

    document.addEventListener("mousemove", (e) => {
        if (!presionando) return;

        e.preventDefault();
        const movimiento = e.pageX - inicioX;
        tabla.scrollLeft = desplazamientoInicial - movimiento;
    });
});


