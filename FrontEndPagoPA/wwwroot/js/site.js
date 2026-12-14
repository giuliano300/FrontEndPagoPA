$(function () {
    $('.nav > ul > li.has-sub').each(function () {
        const $item = $(this);
        const isOpen = $item.hasClass('open');
        $item.children('.nav--sub').toggle(isOpen);
        $item.children('.nav-parent').attr('aria-expanded', isOpen ? 'true' : 'false');
    });
    $('.nav-parent').on('click', function () {
        const $item = $(this).closest('.has-sub');
        const willOpen = !$item.hasClass('open');
        $('.nav > ul > li.has-sub').not($item).removeClass('open').children('.nav--sub').stop(true, true).slideUp(180);
        $('.nav > ul > li.has-sub').not($item).children('.nav-parent').attr('aria-expanded', 'false');
        $item.toggleClass('open', willOpen).children('.nav--sub').stop(true, true)[willOpen ? 'slideDown' : 'slideUp'](180);
        $(this).attr('aria-expanded', willOpen ? 'true' : 'false');
    });

    function setMobileMenu(open) {
        $('body').toggleClass('nav-open', open);
        $('.mobile-menu-toggle')
            .attr('aria-expanded', open ? 'true' : 'false')
            .attr('aria-label', open ? 'Chiudi menu' : 'Apri menu')
            .find('i')
            .toggleClass('bx-menu', !open)
            .toggleClass('bx-x', open);
    }
    $('.mobile-menu-toggle').on('click', function () { setMobileMenu(!$('body').hasClass('nav-open')); });
    $('.mobile-menu-close, .nav-backdrop').on('click', function () { setMobileMenu(false); });
    $('.nav a').on('click', function () {
        if (window.matchMedia('(max-width: 991px)').matches) setMobileMenu(false);
    });
    $('.header-create-trigger').on('click', function (event) {
        event.stopPropagation();
        const $menu = $(this).closest('.header-create-menu');
        const open = !$menu.hasClass('is-open');
        $menu.toggleClass('is-open', open);
        $(this).attr('aria-expanded', open ? 'true' : 'false');
    });
    $('.header-create-options').on('click', function (event) { event.stopPropagation(); });
    $(document).on('click', function () {
        $('.header-create-menu').removeClass('is-open').find('.header-create-trigger').attr('aria-expanded', 'false');
    });
    $(document).on('keydown', function (event) {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            const searchInput = document.getElementById('globalSearchInput');
            if (searchInput) searchInput.focus();
            else window.location.assign('/Action/CercaPosizioni');
            return;
        }
        if (event.key === 'Escape') {
            setMobileMenu(false);
            $('.header-create-menu').removeClass('is-open').find('.header-create-trigger').attr('aria-expanded', 'false').trigger('focus');
        }
    });
    $('.password-toggle').on('click', function () {
        const $button = $(this);
        const $input = $button.siblings('input');
        const show = $input.attr('type') === 'password';
        $input.attr('type', show ? 'text' : 'password');
        $button.attr('aria-pressed', show ? 'true' : 'false').attr('aria-label', show ? 'Nascondi password' : 'Mostra password');
        $button.find('i').toggleClass('bx-show', !show).toggleClass('bx-hide', show);
    });

    /* Archive pages: filters are a separate, collapsed surface. */
    $('.request-archive').each(function () {
        const $card = $(this);
        const $filterHeading = $card.children('.row').first();
        const $filterForm = $card.children('.form-site').first();
        if (!$filterForm.length || $card.prev('.archive-filter-panel').length) return;

        const $panel = $('<details class="archive-filter-panel"></details>');
        const $summary = $('<summary class="archive-filter-panel__summary"><span class="archive-filter-panel__icon" aria-hidden="true"><i class="bx bx-filter-alt"></i></span><span class="archive-filter-panel__copy"><strong>Filtri di ricerca</strong><small>Restringi i risultati per trovare rapidamente ciò che cerchi</small></span><span class="archive-filter-panel__state" aria-hidden="true"><i class="bx bx-chevron-down"></i></span></summary>');
        const $body = $('<div class="archive-filter-panel__body"></div>');

        $body.append($filterForm.removeClass('p-0'));
        $panel.append($summary, $body);
        $card.before($panel);
        $filterHeading.remove();
        $card.addClass('archive-table-card').prepend('<div class="archive-table-toolbar"><span class="archive-table-toolbar__icon" aria-hidden="true"><i class="bx bx-list-ul"></i></span><span><strong>Risultati</strong><small>Elenco aggiornato in base ai filtri applicati</small></span></div>');
    });

    /* Every list-based table becomes labelled cards at the same breakpoint as the mobile shell. */
    const responsiveTables = [
        ['.operations-history__header', '.operations-history'],
        ['.archive-list-waiting__header', '.archive-list-waiting'],
        ['.archive-list-accepted__header', '.archive-list-accepted'],
        ['.archive-payments__header', '.archive-payments'],
        ['.list-users_header', '.list-users'],
        ['.csv-list__header', '.csv-list-body']
    ];

    responsiveTables.forEach(function (configuration) {
        document.querySelectorAll(configuration[0]).forEach(function (header) {
            const labels = Array.from(header.children).map(function (cell) {
                return cell.textContent.trim();
            });
            const body = header.parentElement && header.parentElement.querySelector(configuration[1]);
            if (!body) return;

            header.classList.add('responsive-list-header');
            body.classList.add('responsive-list-table');

            const labelRows = function () {
                Array.from(body.children).forEach(function (row) {
                    if (row.tagName !== 'UL') return;
                    Array.from(row.children).forEach(function (cell, index) {
                        if (!cell.hasAttribute('data-label') && labels[index]) {
                            cell.setAttribute('data-label', labels[index]);
                        }
                    });
                });
            };

            labelRows();
            new MutationObserver(labelRows).observe(body, { childList: true });
        });
    });

    /* Recommended IUV option is presented first, visually and in reading order. */
    $('.position-options').each(function () {
        $(this).children('.position-option--primary').first().prependTo(this);
    });

//    $("#myId").dropzone({ url: "/Upload/FilePdf" });


    $('#rate-list').hide();
    $('#rate-select').change(function () {
        if ($('#rate-select').val() != '0') {
            $('#rate-list').fadeIn(200);
        } else {
            $('#rate-list').hide();
        }
    });

});




function PwdRecovery() {
    $(".panel-login").fadeOut(100, function () {
        $(".panel-pwd").delay(100).fadeIn(300);
    });
}
function BackLogin() {
    $(".panel-pwd").fadeOut(100, function () {
        $(".panel-login").delay(100).fadeIn(300);
    });
}

function OpenMenuUser() {
    $(".header_nav_user ul").fadeToggle(100);
}

function PersonalArea() {
    var currentPassword = $("#currentPassword").val();
    if (currentPassword) {
        $("#newPassword").prop("required", true);
        $("#confirmNewPassword").prop("required", true);
    } else {
        $("#newPassword").prop("required", false);
        $("#confirmNewPassword").prop("required", false);
    }
}

//function togglePasswordFields() {
//    $("#togglePasswordFields").click(function () {
//        $("#passwordFields").toggle();
//        $("#togglePasswordFields").toggle();
//    });
//}

//// Call the function when the document is ready
//$(function () {
//    togglePasswordFields();
//});





/* GSAP Animation
----------------------------------------------------------------*/

if (typeof gsap !== 'undefined' && document.querySelector('.fade-in')) {
    let tl = gsap.timeline();
    tl.to(".fade-in", { opacity: 1, y: 0, duration: 0.2, stagger: 0.2, ease: "power4.out" }, "0.2");
}

/* Dynamic table preload used by archive pages. */
window.ShowTablePreload = function (selector) {
    const target = document.querySelector(selector);
    if (!target) return;

    target.scrollTop = 0;
    target.querySelectorAll('.table-preload').forEach(element => element.remove());
    target.classList.add('table-is-loading');
    target.setAttribute('aria-busy', 'true');

    const loader = document.createElement('div');
    loader.className = 'table-preload';
    loader.setAttribute('role', 'status');
    loader.innerHTML =
        "<div class='table-preload__label'><span class='table-preload__spinner' aria-hidden='true'></span>" +
        "<span><strong>Caricamento dati</strong><small>Aggiornamento della tabella in corso</small></span></div>" +
        "<div class='table-preload__rows' aria-hidden='true'>" +
        Array.from({ length: 4 }, function (_, rowIndex) {
            return "<div class='table-preload__row'>" +
                Array.from({ length: 6 }, function (_, cellIndex) {
                    return "<span style='--skeleton-width:" + (48 + ((rowIndex * 17 + cellIndex * 13) % 42)) + "%'></span>";
                }).join('') +
                "</div>";
        }).join('') +
        "</div>";

    target.prepend(loader);
};

window.HideTablePreload = function (selector) {
    const target = document.querySelector(selector);
    if (!target) return;
    target.querySelectorAll('.table-preload').forEach(element => element.remove());
    target.classList.remove('table-is-loading');
    target.removeAttribute('aria-busy');
};











