// Quick View functionality
document.addEventListener('DOMContentLoaded', function () {
    // Quick View button click handler
    const quickViewButtons = document.querySelectorAll('.quick-view-btn');

    // Store zoom-related variables to clean up later
    let currentZoomInstance = null;
    let currentModal = null;

    quickViewButtons.forEach(button => {
        button.addEventListener('click', function () {
            const index = parseInt(this.getAttribute('data-index'));
            console.log('Quick view button clicked, index:', index);

            // Remove active class from all carousel items first
            const carouselItems = document.querySelectorAll('#imageCarousel .carousel-item');
            carouselItems.forEach(item => {
                item.classList.remove('active');
            });

            // Add active class to the target item
            if (carouselItems[index]) {
                carouselItems[index].classList.add('active');
            }

            // Show the modal
            const modalElement = document.getElementById('imageModal');
            currentModal = new bootstrap.Modal(modalElement);
            currentModal.show();

            // Initialize carousel to the correct index without animation
            modalElement.addEventListener('shown.bs.modal', function () {
                const carousel = bootstrap.Carousel.getInstance(document.getElementById('imageCarousel'));
                if (carousel) {
                    // Disable transition temporarily
                    document.getElementById('imageCarousel').classList.add('no-transition');
                    carousel.to(index);

                    // Re-enable transition after a short delay
                    setTimeout(() => {
                        document.getElementById('imageCarousel').classList.remove('no-transition');
                    }, 50);
                } else {
                    const newCarousel = new bootstrap.Carousel(document.getElementById('imageCarousel'), {
                        interval: false
                    });
                    newCarousel.to(index);
                }

                // Initialize zoom functionality for the current image
                currentZoomInstance = initializeZoom();
            }, { once: true });
        });
    });

    // Clean up when modal is closed
    document.getElementById('imageModal')?.addEventListener('hidden.bs.modal', function () {
        // Clean up zoom functionality
        if (currentZoomInstance) {
            cleanupZoom(currentZoomInstance);
            currentZoomInstance = null;
        }

        // Force remove any remaining backdrop
        removeModalBackdrop();

        // Reset modal state
        resetModalState();

        currentModal = null;
    });

    // Initialize zoom functionality when carousel slides
    document.getElementById('imageCarousel')?.addEventListener('slid.bs.carousel', function () {
        // Clean up previous zoom instance
        if (currentZoomInstance) {
            cleanupZoom(currentZoomInstance);
        }
        currentZoomInstance = initializeZoom();
    });

    // Function to remove modal backdrop
    function removeModalBackdrop() {
        // Remove Bootstrap backdrop
        const backdrops = document.querySelectorAll('.modal-backdrop');
        backdrops.forEach(backdrop => {
            backdrop.remove();
        });

        // Remove any inline styles that might be blocking interaction
        document.body.classList.remove('modal-open');
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';

        // Additional cleanup for any remaining overlay
        const overlays = document.querySelectorAll('.modal-overlay, .modal-backdrop');
        overlays.forEach(overlay => {
            overlay.remove();
        });
    }

    // Function to reset modal state
    function resetModalState() {
        const modalElement = document.getElementById('imageModal');
        if (modalElement) {
            modalElement.style.display = 'none';
            modalElement.classList.remove('show');
            modalElement.setAttribute('aria-hidden', 'true');
        }
    }

    // Zoom functionality
    function initializeZoom() {
        const currentImage = document.querySelector('#imageCarousel .carousel-item.active .zoomable-image');
        const imageContainer = document.querySelector('#imageCarousel .carousel-item.active .image-zoom-container');

        if (!currentImage || !imageContainer) return null;

        let currentZoom = 1;
        const zoomStep = 0.2;
        const maxZoom = 3;
        const minZoom = 1;
        let translateX = 0;
        let translateY = 0;

        // Remove existing zoom controls
        const existingControls = imageContainer.querySelector('.zoom-controls');
        const existingIndicator = imageContainer.querySelector('.zoom-indicator');
        if (existingControls) existingControls.remove();
        if (existingIndicator) existingIndicator.remove();

        // Create zoom controls
        const zoomControls = document.createElement('div');
        zoomControls.className = 'zoom-controls';
        zoomControls.innerHTML = `
            <button class="zoom-btn" id="zoomInBtn" title="Zoom In">
                <i class="bi bi-zoom-in"></i>
            </button>
            <button class="zoom-btn" id="zoomOutBtn" title="Zoom Out">
                <i class="bi bi-zoom-out"></i>
            </button>
            <button class="zoom-btn" id="resetZoomBtn" title="Reset Zoom">
                <i class="bi bi-arrow-counterclockwise"></i>
            </button>
        `;

        // Create zoom indicator
        const zoomIndicator = document.createElement('div');
        zoomIndicator.className = 'zoom-indicator';
        zoomIndicator.textContent = `${Math.round(currentZoom * 100)}%`;

        imageContainer.appendChild(zoomControls);
        imageContainer.appendChild(zoomIndicator);

        // Reset image zoom state
        resetZoom();

        // Event handler functions
        function handleZoomIn() {
            zoomIn();
        }

        function handleZoomOut() {
            zoomOut();
        }

        function handleResetZoom() {
            resetZoom();
        }

        function handleDoubleClick(e) {
            if (currentZoom === 1) {
                zoomIn(1); // Zoom to 2x
            } else {
                resetZoom();
            }
        }

        function handleClick(e) {
            // Only zoom if not clicking on zoom controls
            if (!e.target.closest('.zoom-controls')) {
                if (currentZoom === 1) {
                    zoomIn(1); // Zoom to 2x
                } else {
                    resetZoom();
                }
            }
        }

        function handleWheel(e) {
            e.preventDefault();

            // Get mouse position relative to image
            const rect = currentImage.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            // Calculate zoom origin (where the mouse is pointing)
            const originX = (mouseX / rect.width) * 100;
            const originY = (mouseY / rect.height) * 100;

            // Store current transform before zooming
            const oldZoom = currentZoom;

            // Determine zoom direction
            if (e.deltaY < 0) {
                // Scroll up - zoom in
                if (currentZoom < maxZoom) {
                    currentZoom = Math.min(currentZoom + zoomStep, maxZoom);
                    applyZoomWithOrigin(oldZoom, currentZoom, originX, originY);
                }
            } else {
                // Scroll down - zoom out
                if (currentZoom > minZoom) {
                    currentZoom = Math.max(currentZoom - zoomStep, minZoom);
                    applyZoomWithOrigin(oldZoom, currentZoom, originX, originY);
                }
            }

            updateZoomUI();
        }

        // Panning variables
        let isPanning = false;
        let startX, startY;

        function handleMouseDown(e) {
            if (currentZoom > 1) {
                isPanning = true;
                startX = e.clientX - translateX;
                startY = e.clientY - translateY;
                currentImage.style.cursor = 'grabbing';
                imageContainer.style.cursor = 'grabbing';
            }
        }

        function handleMouseMove(e) {
            if (!isPanning) return;

            translateX = e.clientX - startX;
            translateY = e.clientY - startY;

            applyTransform();
        }

        function handleMouseUp() {
            isPanning = false;
            if (currentZoom > 1) {
                currentImage.style.cursor = 'grab';
                imageContainer.style.cursor = 'grab';
            }
        }

        // Add event listeners
        document.getElementById('zoomInBtn').addEventListener('click', handleZoomIn);
        document.getElementById('zoomOutBtn').addEventListener('click', handleZoomOut);
        document.getElementById('resetZoomBtn').addEventListener('click', handleResetZoom);
        currentImage.addEventListener('dblclick', handleDoubleClick);
        currentImage.addEventListener('click', handleClick);
        imageContainer.addEventListener('wheel', handleWheel, { passive: false });
        currentImage.addEventListener('mousedown', handleMouseDown);
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        // Touch support for mobile
        function handleTouchStart(e) {
            if (currentZoom > 1 && e.touches.length === 2) {
                isPanning = true;
                startX = e.touches[0].clientX - translateX;
                startY = e.touches[0].clientY - translateY;
            }
        }

        function handleTouchMove(e) {
            if (!isPanning || e.touches.length !== 2) return;

            translateX = e.touches[0].clientX - startX;
            translateY = e.touches[0].clientY - startY;

            applyTransform();
            e.preventDefault();
        }

        function handleTouchEnd() {
            isPanning = false;
        }

        currentImage.addEventListener('touchstart', handleTouchStart);
        document.addEventListener('touchmove', handleTouchMove, { passive: false });
        document.addEventListener('touchend', handleTouchEnd);

        // Zoom functions
        function zoomIn(step = zoomStep) {
            if (currentZoom < maxZoom) {
                currentZoom = Math.min(currentZoom + step, maxZoom);
                applyTransform();
                updateZoomUI();
            }
        }

        function zoomOut(step = zoomStep) {
            if (currentZoom > minZoom) {
                currentZoom = Math.max(currentZoom - step, minZoom);
                applyTransform();
                updateZoomUI();
            }
        }

        function resetZoom() {
            currentZoom = 1;
            translateX = 0;
            translateY = 0;
            applyTransform();
            updateZoomUI();
        }

        function applyTransform() {
            currentImage.style.transform = `scale(${currentZoom}) translate(${translateX}px, ${translateY}px)`;
        }

        function applyZoomWithOrigin(oldZoom, newZoom, originX, originY) {
            const scaleChange = newZoom / oldZoom;
            translateX = originX * (1 - scaleChange) + translateX * scaleChange;
            translateY = originY * (1 - scaleChange) + translateY * scaleChange;
            applyTransform();
        }

        function updateZoomUI() {
            zoomIndicator.textContent = `${Math.round(currentZoom * 100)}%`;

            if (currentZoom > 1) {
                currentImage.classList.add('zoomed');
                imageContainer.style.cursor = 'grab';
                currentImage.style.cursor = 'grab';
            } else {
                currentImage.classList.remove('zoomed');
                imageContainer.style.cursor = 'zoom-in';
                currentImage.style.cursor = 'zoom-in';
            }
        }

        return {
            cleanup: function () {
                if (document.getElementById('zoomInBtn')) {
                    document.getElementById('zoomInBtn').removeEventListener('click', handleZoomIn);
                }
                if (document.getElementById('zoomOutBtn')) {
                    document.getElementById('zoomOutBtn').removeEventListener('click', handleZoomOut);
                }
                if (document.getElementById('resetZoomBtn')) {
                    document.getElementById('resetZoomBtn').removeEventListener('click', handleResetZoom);
                }
                currentImage.removeEventListener('dblclick', handleDoubleClick);
                currentImage.removeEventListener('click', handleClick);
                imageContainer.removeEventListener('wheel', handleWheel);
                currentImage.removeEventListener('mousedown', handleMouseDown);
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
                currentImage.removeEventListener('touchstart', handleTouchStart);
                document.removeEventListener('touchmove', handleTouchMove);
                document.removeEventListener('touchend', handleTouchEnd);

                currentImage.style.transform = '';
                currentImage.classList.remove('zoomed');

                if (zoomControls.parentNode) zoomControls.remove();
                if (zoomIndicator.parentNode) zoomIndicator.remove();
            }
        };
    }

    function cleanupZoom(zoomInstance) {
        if (zoomInstance && typeof zoomInstance.cleanup === 'function') {
            zoomInstance.cleanup();
        }
    }

    // Back to Top Button
    const backToTopBtn = document.getElementById('backToTopBtn');
    window.addEventListener('scroll', function () {
        if (window.pageYOffset > 300) {
            backToTopBtn.style.display = 'block';
        } else {
            backToTopBtn.style.display = 'none';
        }
    });

    backToTopBtn.addEventListener('click', function () {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });

    // Navbar scroll effect
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', function () {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // Contact button functionality
    const contactButtons = document.querySelectorAll('.contact-btn');
    contactButtons.forEach(button => {
        button.addEventListener('click', function () {
            const phoneNumber = "+254722419444";
            const message = "Hello! I'm interested in your products. Can you provide more information?";
            const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
            window.open(whatsappUrl, '_blank');
        });
    });

    // Initialize carousel if it doesn't exist
    if (!bootstrap.Carousel.getInstance(document.getElementById('imageCarousel'))) {
        new bootstrap.Carousel(document.getElementById('imageCarousel'), {
            interval: false
        });
    }

    // ✅ NEW: Collapse navbar on link click (for small screens)
    const navbarCollapse = document.querySelector('.navbar-collapse');
    const navbarToggler = document.querySelector('.navbar-toggler');

    if (navbarCollapse && navbarToggler) {
        document.querySelectorAll('.navbar-nav .nav-link').forEach(link => {
            link.addEventListener('click', () => {
                if (window.getComputedStyle(navbarToggler).display !== 'none') {
                    const bsCollapse = bootstrap.Collapse.getInstance(navbarCollapse);
                    if (bsCollapse) {
                        bsCollapse.hide();
                    }
                }
            });
        });
    }

    // Emergency cleanup function
    window.cleanupModal = function () {
        removeModalBackdrop();
        resetModalState();
        if (currentZoomInstance) {
            cleanupZoom(currentZoomInstance);
            currentZoomInstance = null;
        }
        if (currentModal) {
            currentModal.hide();
            currentModal = null;
        }
    };
});
