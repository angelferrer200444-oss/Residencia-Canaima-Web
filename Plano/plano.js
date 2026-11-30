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

        // Interacción de selección de zonas
        const zonas = contenedor.querySelectorAll(".zona-interactiva");

        zonas.forEach((zona) => {
            zona.addEventListener("click", () => {
                zona.classList.toggle("seleccionada");
            });
        });

        console.log("Interacciones del plano activadas");

    } catch (error) {
        console.error("Error al cargar el plano:", error);
    }

});
