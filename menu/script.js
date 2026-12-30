/* ==========================================================================
   Condominio Residencia Canaima - Interactivity & Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------------------
    // 1. Toast Notification Utility
    // -------------------------------------------------------------------------
    const toast = document.getElementById('toastMessage');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let toastTimeout;

    function crearAutoCarrusel({ intervaloMs, onAvanzar, contenedorPausa = null, respetarMovimientoReducido = false }) {
        let timer = null;
        let estaPausadoPorInteraccion = false;

        function pausar() {
            if (timer) {
                clearInterval(timer);
                timer = null;
            }
        }

        function iniciar() {
            pausar();
            if (document.hidden || estaPausadoPorInteraccion) return;
            if (respetarMovimientoReducido && reducedMotionQuery.matches) return;
            timer = setInterval(onAvanzar, intervaloMs);
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) pausar();
            else iniciar();
        });

        if (contenedorPausa) {
            contenedorPausa.addEventListener('mouseenter', () => {
                estaPausadoPorInteraccion = true;
                pausar();
            });
            contenedorPausa.addEventListener('mouseleave', () => {
                estaPausadoPorInteraccion = false;
                iniciar();
            });
            contenedorPausa.addEventListener('focusin', () => {
                estaPausadoPorInteraccion = true;
                pausar();
            });
            contenedorPausa.addEventListener('focusout', (e) => {
                if (!contenedorPausa.contains(e.relatedTarget)) {
                    estaPausadoPorInteraccion = false;
                    iniciar();
                }
            });
        }

        if (respetarMovimientoReducido) {
            reducedMotionQuery.addEventListener('change', () => {
                if (reducedMotionQuery.matches) pausar();
                else iniciar();
            });
        }

        return { iniciar, pausar };
    }

    function showToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, 2500);
    }

    // -------------------------------------------------------------------------
    // 2. User Profile (Visitante por defecto, Administrador si inició sesión)
    // -------------------------------------------------------------------------

    const userNameLabel = document.getElementById('userNameLabel');

    if (userNameLabel) {

        let esSesionActiva = false;

        try {
            const sesionGuardada = JSON.parse(
                sessionStorage.getItem('canaimaSesion')
            );

            esSesionActiva = Boolean(
                sesionGuardada &&
                sesionGuardada.usuario &&
                sesionGuardada.rol === 'administrador'
            );

        } catch (e) {
            esSesionActiva = false;
        }

        userNameLabel.textContent = esSesionActiva
            ? 'Administrador'
            : 'Visitante';
    }

    // BOTÓN DE PERFIL

    const userBtn = document.getElementById('userBtn');

    if (userBtn) {

        userBtn.addEventListener('click', () => {

            window.location.href = './sesion/sesion.html';

        });

    }


    // -------------------------------------------------------------------------
    // 3. Hero Carousel System (3s rotation, carga escalonada & fallback a fondo verde)
    // -------------------------------------------------------------------------
    const heroSlides = document.querySelectorAll('.hero-carousel-slide');
    const introSlide = document.getElementById('introCarouselSlide');
    const loadedSlideIndices = new Set([0]);
    let currentHeroSlide = 0;

    function markSlideAsLoaded(index) {
        loadedSlideIndices.add(index);
        if (index === 0 && introSlide) {
            introSlide.classList.add('is-loaded');
        }
        if (heroSlides[index]) {
            heroSlides[index].classList.add('is-loaded');
        }
    }

    const heroSlideMobileQuery = window.matchMedia('(max-width: 640px)');

    function loadHeroSlide(index) {
        const slide = heroSlides[index];
        if (!slide || loadedSlideIndices.has(index)) return;
        const src = (heroSlideMobileQuery.matches && slide.getAttribute('data-bg-mobile'))
            || slide.getAttribute('data-bg');
        if (!src) return;

        slide.style.backgroundImage = `url('${src}')`;
        slide.removeAttribute('data-bg');
        slide.removeAttribute('data-bg-mobile');

        const img = new Image();
        img.onload = () => markSlideAsLoaded(index);
        img.onerror = () => {
            console.warn(`[Hero Carousel] Fallo al cargar imagen ${index + 1}: ${src}`);
        };
        img.src = src;
        if (img.complete && img.naturalWidth > 0) {
            markSlideAsLoaded(index);
        }
    }

    function preloadDeferredHeroImages() {
        heroSlides.forEach((_, idx) => {
            if (idx > 0) loadHeroSlide(idx);
        });
    }

    function goToHeroSlide(nextIndex) {
        if (!heroSlides || heroSlides.length === 0) return;
        loadHeroSlide(nextIndex);
        heroSlides.forEach((slide, idx) => {
            if (idx === nextIndex) {
                slide.classList.add('active');
            } else {
                slide.classList.remove('active');
            }
        });
        currentHeroSlide = nextIndex;
    }

    function advanceHeroSlide() {
        if (!heroSlides || heroSlides.length === 0) return;
        const nextIndex = (currentHeroSlide + 1) % heroSlides.length;
        goToHeroSlide(nextIndex);
    }

    const heroAutoCarrusel = crearAutoCarrusel({
        intervaloMs: 3000,
        onAvanzar: advanceHeroSlide
    });

    // Cargar las imágenes secundarias justo antes del primer cambio de carrusel
    if (document.readyState === 'complete') {
        setTimeout(preloadDeferredHeroImages, 2200);
    } else {
        window.addEventListener('load', () => setTimeout(preloadDeferredHeroImages, 2200), { once: true });
    }
    heroAutoCarrusel.iniciar();

    // -------------------------------------------------------------------------
    // 4. Hero Card Mouse Interactive Hover (Brillo, inclinación 3D y parallax)
    // -------------------------------------------------------------------------
    const heroCard = document.getElementById('heroCard');

    if (heroCard) {
        function resetHeroHover() {
            heroCard.classList.remove('is-hovering');
            heroCard.style.setProperty('--hero-tilt-x', '0deg');
            heroCard.style.setProperty('--hero-tilt-y', '0deg');
            heroCard.style.setProperty('--hero-shift-x', '0px');
            heroCard.style.setProperty('--hero-shift-y', '0px');
        }

        heroCard.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse' || reducedMotionQuery.matches || document.body.classList.contains('intro-active')) {
                return;
            }

            const rect = heroCard.getBoundingClientRect();
            if (!rect.width || !rect.height) return;

            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const normX = (x / rect.width - 0.5) * 2;  // -1 a 1
            const normY = (y / rect.height - 0.5) * 2; // -1 a 1

            heroCard.classList.add('is-hovering');
            heroCard.style.setProperty('--hero-mouse-x', `${x.toFixed(1)}px`);
            heroCard.style.setProperty('--hero-mouse-y', `${y.toFixed(1)}px`);
            heroCard.style.setProperty('--hero-tilt-x', `${(-normY * 3.5).toFixed(2)}deg`);
            heroCard.style.setProperty('--hero-tilt-y', `${(normX * 4.5).toFixed(2)}deg`);
            heroCard.style.setProperty('--hero-shift-x', `${(normX * 8).toFixed(2)}px`);
            heroCard.style.setProperty('--hero-shift-y', `${(normY * 6).toFixed(2)}px`);
        });

        heroCard.addEventListener('pointerleave', resetHeroHover);
        heroCard.addEventListener('pointercancel', resetHeroHover);
    }

    // -------------------------------------------------------------------------
    // 5. Modal System
    // -------------------------------------------------------------------------
    const infoModal = document.getElementById('infoModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    const modalIcon = document.getElementById('modalIcon');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    const modalActionBtn = document.getElementById('modalActionBtn');

    function openModal({ title, body, iconSvg }) {
        if (!infoModal) return;
        if (modalTitle) modalTitle.textContent = title;
        if (modalBody) modalBody.innerHTML = body;
        if (modalIcon && iconSvg) modalIcon.innerHTML = iconSvg;
        infoModal.classList.add('active');
    }

    function closeModal() {
        if (infoModal) infoModal.classList.remove('active');
    }

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
    if (modalActionBtn) modalActionBtn.addEventListener('click', closeModal);
    if (infoModal) {
        infoModal.addEventListener('click', (e) => {
            if (e.target === infoModal) closeModal();
        });
    }

    // -------------------------------------------------------------------------
    // 6. Noticias Carousel System (< y > interactivos con deslizamiento)
    // -------------------------------------------------------------------------
    const noticiasData = window.CanaimaNoticias;

    function iniciarCarruselDeslizante({ track, viewport, prevBtn, nextBtn, slideSelector, gap = 8, autoMs = 0, wrapper = null }) {
        if (!track || !viewport) return null;

        let currentIndex = 0;

        function getMaxIndex() {
            return Math.max(0, track.querySelectorAll(slideSelector).length - 1);
        }

        function actualizarPosicion() {
            if (currentIndex === 0) {
                track.style.transform = 'translateX(0px)';
                return;
            }
            const firstSlide = track.querySelector(slideSelector);
            const slideWidth = firstSlide ? firstSlide.offsetWidth : viewport.clientWidth;
            const shift = currentIndex * (slideWidth + gap);
            track.style.transform = `translateX(-${shift}px)`;
        }

        function mover(delta) {
            const maxIndex = getMaxIndex();
            if (delta > 0) {
                currentIndex = currentIndex < maxIndex ? currentIndex + 1 : 0;
            } else {
                currentIndex = currentIndex > 0 ? currentIndex - 1 : maxIndex;
            }
            actualizarPosicion();
        }

        const autoCarrusel = autoMs > 0
            ? crearAutoCarrusel({
                intervaloMs: autoMs,
                onAvanzar: () => mover(1),
                contenedorPausa: wrapper,
                respetarMovimientoReducido: true
            })
            : null;

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                mover(-1);
                if (autoCarrusel) autoCarrusel.iniciar();
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                mover(1);
                if (autoCarrusel) autoCarrusel.iniciar();
            });
        }

        window.addEventListener('resize', () => {
            if (currentIndex > 0) actualizarPosicion();
        }, { passive: true });
        if (autoCarrusel) autoCarrusel.iniciar();

        return { actualizarPosicion, mover };
    }

    const noticiasWrapper = document.querySelector('.noticias-carousel-wrapper');
    const noticiasTrack = document.getElementById('noticiasTrack');
    const noticiasViewport = document.querySelector('.noticias-viewport');
    const noticiasPrevBtn = document.getElementById('noticiasPrevBtn');
    const noticiasNextBtn = document.getElementById('noticiasNextBtn');

    function renderNoticiasTrack() {
        if (!noticiasTrack) return;
        noticiasTrack.innerHTML = '';

        noticiasData.slice(0, 5).forEach((item, idx) => {
            const card = document.createElement('div');
            card.className = 'scene-card placeholder-card';
            card.setAttribute('data-index', idx);
            card.innerHTML = `
                <div class="placeholder-content">
                    <span class="card-caption">${item.title}</span>
                    <span class="scene-sub">${item.sub}</span>
                </div>
            `;

            card.addEventListener('click', () => {
                if (typeof window.CanaimaAbrirNoticia === 'function') {
                    window.CanaimaAbrirNoticia(item);
                } else {
                    openModal({
                        title: item.fullTitle,
                        body: `<p><strong>Fecha:</strong> ${item.date}</p><p style='margin-top:10px;'>${item.fullText}</p>`,
                        iconSvg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 3"></path></svg>`
                    });
                }
            });

            noticiasTrack.appendChild(card);
        });
    }

    renderNoticiasTrack();
    iniciarCarruselDeslizante({
        track: noticiasTrack,
        viewport: noticiasViewport,
        prevBtn: noticiasPrevBtn,
        nextBtn: noticiasNextBtn,
        slideSelector: '.scene-card',
        autoMs: 6000,
        wrapper: noticiasWrapper
    });

    // Carrusel de Norma del Trabajador / Fichas de vigilantes / Cronograma Limpieza
    iniciarCarruselDeslizante({
        track: document.getElementById('normasTrack'),
        viewport: document.querySelector('.normas-viewport'),
        prevBtn: document.getElementById('normasPrevBtn'),
        nextBtn: document.getElementById('normasNextBtn'),
        slideSelector: '.character-card'
    });

    // Carrusel Hidrolago / BANCAMIGA en Relación Gastos
    iniciarCarruselDeslizante({
        track: document.getElementById('gastosTrack'),
        viewport: document.querySelector('.gastos-viewport'),
        prevBtn: document.getElementById('gastosPrevBtn'),
        nextBtn: document.getElementById('gastosNextBtn'),
        slideSelector: '.gastos-slide'
    });

    // Carrusel de Norma de Convivencia / Enlace externo
    iniciarCarruselDeslizante({
        track: document.getElementById('convivenciaTrack'),
        viewport: document.getElementById('convivenciaTrack') ? document.getElementById('convivenciaTrack').closest('.normas-viewport') : null,
        prevBtn: document.getElementById('convivenciaPrevBtn'),
        nextBtn: document.getElementById('convivenciaNextBtn'),
        slideSelector: '.character-card'
    });

    // -------------------------------------------------------------------------
    // 7. Animación de Entrada Pantalla Completa ("Encaje Perfecto")
    // -------------------------------------------------------------------------
    function initIntroAnimation() {
        const introOverlay = document.getElementById('introOverlay');
        const introContent = document.getElementById('introContent');
        const introTitle = introContent ? introContent.querySelector('.intro-title') : null;
        const heroCenter = document.querySelector('.hero-center-content');
        const heroTitle = document.querySelector('.hero-main-title');

        if (!introOverlay || !introContent || !heroCenter || !heroTitle) {
            document.body.classList.remove('intro-active');
            document.body.classList.add('buttons-entered');
            return;
        }

        // Respetar preferencia de movimiento reducido
        if (reducedMotionQuery.matches) {
            document.body.classList.remove('intro-active');
            document.body.classList.add('buttons-entered');
            introOverlay.style.display = 'none';
            return;
        }

        // Bloquear desplazamiento mientras dura la intro
        document.body.classList.add('intro-active');
        if (window.scrollY !== 0) {
            window.scrollTo(0, 0);
        }

        async function startDocking() {
            // Esperar las fuentes como máximo 400 ms para no frenar la intro en redes móviles lentas
            if (document.fonts && document.fonts.ready) {
                try {
                    await Promise.race([
                        document.fonts.ready,
                        new Promise((resolve) => setTimeout(resolve, 400))
                    ]);
                } catch (e) {}
            }

            // Duración de la presentación en pantalla completa antes del encaje
            setTimeout(() => {
                // Medir posiciones en coordenadas del viewport
                const heroTitleRect = heroTitle.getBoundingClientRect();
                const introTitleRect = introTitle.getBoundingClientRect();

                if (!heroTitleRect.width || !introTitleRect.width) {
                    finishIntro();
                    return;
                }

                const heroCenterX = heroTitleRect.left + heroTitleRect.width / 2;
                const heroCenterY = heroTitleRect.top + heroTitleRect.height / 2;
                const introCenterX = introTitleRect.left + introTitleRect.width / 2;
                const introCenterY = introTitleRect.top + introTitleRect.height / 2;

                const deltaX = heroCenterX - introCenterX;
                const deltaY = heroCenterY - introCenterY;
                let scale = heroTitleRect.width / introTitleRect.width;
                if (Math.abs(scale - 1) < 0.05) {
                    scale = 1;
                }

                // Iniciar transición de encaje
                introOverlay.classList.add('docking');
                introContent.style.transform = `translate3d(${deltaX.toFixed(2)}px, ${deltaY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;

                // Concluir cuando termine la animación de desplazamiento y disparar aparición de botones
                setTimeout(finishIntro, 850);
            }, 1250);
        }

        function finishIntro() {
            // Revelar el título estático de la tarjeta hero
            heroCenter.style.opacity = '1';

            // Desvanecer suavemente el clon de la intro para una transición 100% natural sin saltos
            introContent.style.transition = 'opacity 0.2s ease';
            introContent.style.opacity = '0';

            document.body.classList.remove('intro-active');
            // Activa el efecto de aparición de los botones
            document.body.classList.add('buttons-entered');

            setTimeout(() => {
                introOverlay.classList.add('finished');
                introOverlay.style.display = 'none';
            }, 200);
        }

        startDocking();
    }

    // =========================================
    // PANEL DE ADMINISTRACIÓN
    // =========================================

    const adminMenuBtn = document.getElementById('adminMenuBtn');
    const adminPanel = document.getElementById('adminPanel');
    const adminBackdrop = document.getElementById('adminBackdrop');
    const adminCloseBtn = document.getElementById('adminCloseBtn');

    let esAdministrador = false;

    try {
        const sesion = JSON.parse(sessionStorage.getItem('canaimaSesion'));

        esAdministrador = Boolean(
            sesion &&
            sesion.usuario &&
            sesion.rol === 'administrador'
        );
    } catch (error) {
        esAdministrador = false;
    }

    // El botón solamente aparece para administradores
    if (adminMenuBtn) {
        adminMenuBtn.hidden = !esAdministrador;
    }

    function abrirPanelAdmin() {
        if (!esAdministrador || !adminPanel || !adminBackdrop) return;

        adminPanel.classList.add('active');
        adminBackdrop.classList.add('active');

        document.body.classList.add('admin-panel-open');

        adminMenuBtn.setAttribute('aria-expanded', 'true');
        adminPanel.setAttribute('aria-hidden', 'false');

        adminCloseBtn?.focus();
    }

    function cerrarPanelAdmin() {
        if (!adminPanel || !adminBackdrop) return;

        adminPanel.classList.remove('active');
        adminBackdrop.classList.remove('active');

        document.body.classList.remove('admin-panel-open');

        adminMenuBtn?.setAttribute('aria-expanded', 'false');
        adminPanel.setAttribute('aria-hidden', 'true');

        adminMenuBtn?.focus();
    }

    adminMenuBtn?.addEventListener('click', abrirPanelAdmin);
    adminCloseBtn?.addEventListener('click', cerrarPanelAdmin);
    adminBackdrop?.addEventListener('click', cerrarPanelAdmin);

    // Cerrar con Escape
    document.addEventListener('keydown', (event) => {
        if (
            event.key === 'Escape' &&
            adminPanel?.classList.contains('active')
        ) {
            cerrarPanelAdmin();
        }
    });


    /* VENTANA EDITAR URL Y ENLACES DE DOCUMENTOS (SUPABASE) */

    const SUPABASE_TABLA_URLS = 'documentos_urls';

    try {
        localStorage.removeItem('canaimaURLs');
    } catch {
        // Ignorar si localStorage no está disponible
    }

    const editUrlBtn = document.getElementById('editUrlBtn');
    const urlModalBackdrop = document.getElementById('urlModalBackdrop');
    const closeUrlModal = document.getElementById('closeUrlModal');
    const cancelUrlModal = document.getElementById('cancelUrlModal');
    const saveUrlChanges = document.getElementById('saveUrlChanges');

    const camposURL = {
        normaTrabajador: document.getElementById('urlNormaTrabajador'),
        normaConvivencia: document.getElementById('urlNormaConvivencia'),
        rif: document.getElementById('urlRif'),
        acta: document.getElementById('urlActa')
    };

    const nombresDocumentosURL = {
        normaTrabajador: 'Norma del trabajador',
        normaConvivencia: 'Norma de convivencia',
        rif: 'RIF Residencia',
        acta: 'Acta Constitutiva'
    };

    const botonesDocumentosURL = {
        normaTrabajador: document.getElementById('btnNormasTrabajadores'),
        normaConvivencia: document.getElementById('btnNormasConvivencia'),
        rif: document.getElementById('btnConvivenciaLink'),
        acta: document.getElementById('btnActaConstitutiva')
    };

    function normalizarUrlHttp(valor) {
        const limpio = String(valor || '').trim();
        if (!limpio) return '';

        try {
            const url = new URL(limpio);
            if (!['http:', 'https:'].includes(url.protocol)) {
                return '';
            }
            return url.href;
        } catch {
            return '';
        }
    }

    function aplicarURLsEnMenu(urls) {
        Object.entries(botonesDocumentosURL).forEach(([clave, boton]) => {
            if (!boton) return;

            const urlValida = normalizarUrlHttp(urls[clave]);

            if (urlValida) {
                boton.href = urlValida;
                boton.target = '_blank';
                boton.rel = 'noopener noreferrer';
                boton.dataset.urlConfigurada = 'true';
            } else {
                boton.setAttribute('href', '#');
                boton.removeAttribute('target');
                boton.removeAttribute('rel');
                boton.dataset.urlConfigurada = 'false';
            }
        });
    }

    Object.entries(botonesDocumentosURL).forEach(([clave, boton]) => {
        if (!boton) return;

        // Respetar enlaces iniciales mientras responde la consulta de BD
        const hrefInicial = boton.getAttribute('href') || '';
        boton.dataset.urlConfigurada = normalizarUrlHttp(hrefInicial) ? 'true' : 'false';

        boton.addEventListener('click', (event) => {
            if (boton.dataset.urlConfigurada !== 'true') {
                event.preventDefault();
                const nombre = nombresDocumentosURL[clave] || 'este documento';
                showToast(`Aún no se ha configurado el enlace de ${nombre}.`);
            }
        });
    });

    async function obtenerURLsSupabase() {
        const conexion = window.CanaimaSupabase;
        if (!conexion) {
            throw new Error('No se inicializó la conexión con Supabase.');
        }

        let registros = null;

        if (conexion.cliente) {
            const { data, error } = await conexion.cliente
                .from(SUPABASE_TABLA_URLS)
                .select('clave, url');

            if (error) {
                throw new Error(error.message || 'Error al consultar las URLs en Supabase.');
            }
            registros = data;
        } else {
            registros = await conexion.restRequest(`${SUPABASE_TABLA_URLS}?select=clave,url`);
        }

        const urls = {};
        if (Array.isArray(registros)) {
            registros.forEach((fila) => {
                if (fila && fila.clave) {
                    urls[fila.clave] = fila.url || '';
                }
            });
        }

        return urls;
    }

    async function llamarFuncionSesionAdmin(datos) {
        const conexion = window.CanaimaSupabase;

        if (!conexion || !conexion.url || !conexion.key) {
            throw new Error('La configuración de Supabase está incompleta.');
        }

        const url = `${conexion.url.replace(/\/+$/, '')}/functions/v1/gestionar-sesion-admin`;

        const respuesta = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': conexion.key,
                'Authorization': `Bearer ${conexion.key}`
            },
            body: JSON.stringify(datos)
        });

        let resultado;

        try {
            resultado = await respuesta.json();
        } catch {
            throw new Error(`Supabase devolvió una respuesta no válida (HTTP ${respuesta.status}).`);
        }

        if (!respuesta.ok || !resultado.exito) {
            throw new Error(
                resultado.error ||
                `No se pudo completar la operación (HTTP ${respuesta.status}).`
            );
        }

        return resultado;
    }

    async function guardarURLsSupabase(nuevasURLs) {
        let sesion;

        try {
            sesion = JSON.parse(sessionStorage.getItem('canaimaSesion') || 'null');
        } catch {
            sesion = null;
        }

        if (!sesion || sesion.rol !== 'administrador' || !sesion.token) {
            throw new Error('No hay una sesión administrativa válida. Inicia sesión de nuevo.');
        }

        const resultado = await llamarFuncionSesionAdmin({
            accion: 'actualizar_urls',
            token: sesion.token,
            urls: nuevasURLs
        });

        const datos = resultado.data;

        if (!Array.isArray(datos) || datos.length === 0) {
            throw new Error('La base de datos no confirmó el guardado de las URLs.');
        }

        return datos;
    }

    let urlsOriginales = {
        normaTrabajador: '',
        normaConvivencia: '',
        rif: '',
        acta: ''
    };

    function validarCampoURL(campo, mostrarAviso = false) {
        if (!campo) return true;

        const valor = campo.value.trim();
        let mensajeError = campo.parentElement?.querySelector('.url-field-error');

        if (!mensajeError && campo.parentElement) {
            mensajeError = document.createElement('small');
            mensajeError.className = 'url-field-error';
            mensajeError.setAttribute('role', 'alert');
            mensajeError.hidden = true;
            campo.parentElement.appendChild(mensajeError);
        }

        if (valor === '') {
            campo.classList.remove('is-invalid');
            campo.removeAttribute('aria-invalid');
            if (mensajeError) {
                mensajeError.textContent = '';
                mensajeError.hidden = true;
            }
            return true;
        }

        const urlValida = normalizarUrlHttp(valor);
        if (!urlValida) {
            campo.classList.add('is-invalid');
            campo.setAttribute('aria-invalid', 'true');
            if (mensajeError && (mostrarAviso || document.activeElement !== campo)) {
                mensajeError.textContent = 'Introduce una URL válida que comience con https:// o http://';
                mensajeError.hidden = false;
            }
            return false;
        }

        campo.classList.remove('is-invalid');
        campo.removeAttribute('aria-invalid');
        if (mensajeError) {
            mensajeError.textContent = '';
            mensajeError.hidden = true;
        }
        return true;
    }

    function capturarURLsActuales() {
        const estado = {};
        Object.entries(camposURL).forEach(([clave, campo]) => {
            estado[clave] = campo ? campo.value.trim() : '';
        });
        return estado;
    }

    function hayCambiosUrlSinGuardar() {
        if (!urlModalBackdrop || !urlModalBackdrop.classList.contains('active')) {
            return false;
        }

        return Object.entries(camposURL).some(([clave, campo]) => {
            if (!campo) return false;
            return campo.value.trim() !== (urlsOriginales[clave] || '');
        });
    }

    Object.values(camposURL).forEach((campo) => {
        if (!campo) return;

        campo.addEventListener('input', () => {
            validarCampoURL(campo, false);
        });

        campo.addEventListener('blur', () => {
            validarCampoURL(campo, true);
        });
    });

    // Cargar direcciones guardadas desde Supabase
    async function cargarURLs() {
        try {
            const urls = await obtenerURLsSupabase();

            Object.keys(camposURL).forEach((clave) => {
                if (camposURL[clave]) {
                    camposURL[clave].value = urls[clave] || '';
                    validarCampoURL(camposURL[clave], false);
                }
            });

            urlsOriginales = capturarURLsActuales();
            aplicarURLsEnMenu(urls);
        } catch (error) {
            console.error('Error al cargar las URL desde Supabase:', error);
        }
    }

    // Abrir ventana
    async function abrirVentanaUrl() {
        await cargarURLs();
        urlsOriginales = capturarURLsActuales();
        Object.values(camposURL).forEach((campo) => validarCampoURL(campo, false));
        urlModalBackdrop.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    // Cerrar ventana
    function cerrarVentanaUrl(forzar = false) {
        if (!forzar && hayCambiosUrlSinGuardar()) {
            const confirmar = confirm(
                'Tienes cambios sin guardar en las URLs.\n\n¿Estás seguro de que deseas cerrar y perder los cambios?'
            );

            if (!confirmar) {
                return false;
            }
        }

        urlModalBackdrop.classList.remove('active');
        document.body.style.overflow = '';
        return true;
    }

    // Eventos de apertura y cierre
    editUrlBtn?.addEventListener('click', abrirVentanaUrl);
    closeUrlModal?.addEventListener('click', () => cerrarVentanaUrl(false));
    cancelUrlModal?.addEventListener('click', () => cerrarVentanaUrl(false));

    urlModalBackdrop?.addEventListener('click', (event) => {
        if (event.target === urlModalBackdrop) {
            cerrarVentanaUrl(false);
        }
    });

    // Cerrar con Escape
    document.addEventListener('keydown', (event) => {
        if (
            event.key === 'Escape' &&
            urlModalBackdrop.classList.contains('active')
        ) {
            cerrarVentanaUrl(false);
        }
    });

    // Advertencia al intentar cerrar la pestaña o recargar con cambios sin guardar
    window.addEventListener('beforeunload', (event) => {
        if (hayCambiosUrlSinGuardar()) {
            event.preventDefault();
            event.returnValue = '';
        }
    });

    // Guardar URL en Supabase
    saveUrlChanges?.addEventListener('click', async () => {
        if (!esAdministrador) {
            alert('No tienes permisos para realizar esta acción.');
            return;
        }

        const nuevasURLs = {};

        for (const [clave, campo] of Object.entries(camposURL)) {
            const valor = campo.value.trim();

            if (valor !== '') {
                const urlValida = normalizarUrlHttp(valor);

                if (!urlValida) {
                    validarCampoURL(campo, true);
                    const nombre = nombresDocumentosURL[clave] || clave;
                    alert(`La dirección de "${nombre}" no es válida. Debe comenzar con https:// o http://`);
                    campo.focus();
                    return;
                }

                nuevasURLs[clave] = urlValida;
            } else {
                nuevasURLs[clave] = '';
            }
        }

        if (!hayCambiosUrlSinGuardar()) {
            alert('No has realizado ningún cambio para guardar.');
            return;
        }

        const textoOriginal = saveUrlChanges.textContent;
        saveUrlChanges.disabled = true;
        saveUrlChanges.textContent = 'Guardando...';

        try {
            await guardarURLsSupabase(nuevasURLs);
            urlsOriginales = { ...nuevasURLs };
            aplicarURLsEnMenu(nuevasURLs);

            alert('Las direcciones URL se han guardado correctamente en la base de datos.');
            cerrarVentanaUrl(true);
        } catch (error) {
            console.error('Error al guardar las URL en Supabase:', error);
            alert(`No se pudieron guardar las URLs en Supabase (${error.message}).`);
        } finally {
            saveUrlChanges.disabled = false;
            saveUrlChanges.textContent = textoOriginal;
        }
    });

    // Cargar al iniciar
    cargarURLs();

    const createAdminUserBtn = document.getElementById("createAdminUserBtn");

    createAdminUserBtn?.addEventListener("click", () => {
        window.location.href = "sesion/sesion.html?modo=registro";
    });

    const adminHistoryBtn = document.getElementById("adminHistoryBtn");

    adminHistoryBtn?.addEventListener("click", () => {
        window.location.href = "HistorialMovimiento/Historial.html";
    });





    initIntroAnimation();
});
