(function () {
    'use strict';

    const form = document.getElementById('globalSearchForm');
    const input = document.getElementById('globalSearchInput');
    const clearButton = document.getElementById('globalSearchClear');
    const feedback = document.getElementById('globalSearchFeedback');
    const results = document.getElementById('globalSearchResults');

    if (!form || !input || !feedback || !results) return;

    const currencyFormatter = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
    const dateFormatter = new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });

    function formatDate(value) {
        if (!value) return '—';
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
    }

    function textElement(tag, className, value) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        element.textContent = value == null || value === '' ? '—' : String(value);
        return element;
    }

    function addDetail(list, label, value, icon) {
        const item = document.createElement('div');
        item.className = 'position-result-card__detail';
        const visual = document.createElement('span');
        visual.className = 'position-result-card__detail-icon';
        visual.setAttribute('aria-hidden', 'true');
        visual.innerHTML = `<i class='bx ${icon}'></i>`;
        const copy = document.createElement('div');
        copy.append(textElement('dt', '', label), textElement('dd', '', value));
        item.append(visual, copy);
        list.appendChild(item);
    }

    function createResultCard(item) {
        const card = document.createElement('article');
        card.className = `position-result-card position-result-card--${item.statoCodice || 'pending'}`;

        const header = document.createElement('div');
        header.className = 'position-result-card__header';

        const primary = document.createElement('div');
        primary.className = 'position-result-card__primary';
        const statusVisual = document.createElement('span');
        statusVisual.className = 'position-result-card__status-visual';
        statusVisual.setAttribute('aria-hidden', 'true');
        const statusIcons = { pending: 'bx-time-five', processed: 'bx-check-circle', paid: 'bx-credit-card', invalid: 'bx-error-circle' };
        statusVisual.innerHTML = `<i class='bx ${statusIcons[item.statoCodice] || 'bx-receipt'}'></i>`;

        const identity = document.createElement('div');
        identity.className = 'position-result-card__identity';
        identity.append(
            textElement('span', 'position-result-card__label', 'Posizione debitoria · IUV'),
            textElement('strong', '', item.iuv)
        );
        primary.append(statusVisual, identity);

        const summary = document.createElement('div');
        summary.className = 'position-result-card__summary';
        const amount = document.createElement('span');
        amount.className = 'position-result-card__amount';
        amount.append(
            textElement('small', '', 'Importo'),
            textElement('strong', '', item.importo == null ? '—' : currencyFormatter.format(item.importo))
        );
        const status = textElement('span', `position-status position-status--${item.statoCodice || 'pending'}`, item.stato);
        summary.append(amount, status);
        header.append(primary, summary);

        const details = document.createElement('dl');
        details.className = 'position-result-card__details';
        addDetail(details, 'Codice fiscale', item.codiceFiscale, 'bx-id-card');
        addDetail(details, 'Nominativo', item.nominativo, 'bx-user');
        addDetail(details, 'Scadenza', formatDate(item.expirationDate), 'bx-calendar');
        addDetail(details, 'Rata', Number(item.numeroRata) === 0 ? 'Unica' : item.numeroRata, 'bx-receipt');
        if (item.paymentDate) addDetail(details, 'Data pagamento', formatDate(item.paymentDate), 'bx-check-circle');

        card.append(header, details);

        const footer = document.createElement('div');
        footer.className = 'position-result-card__footer';
        const note = item.message || item.description;
        if (note) {
            const noteElement = document.createElement('p');
            noteElement.className = `position-result-card__note${item.message ? ' position-result-card__note--error' : ''}`;
            const noteIcon = document.createElement('i');
            noteIcon.className = `bx ${item.message ? 'bx-error-circle' : 'bx-info-circle'}`;
            noteIcon.setAttribute('aria-hidden', 'true');
            noteElement.appendChild(noteIcon);
            noteElement.appendChild(textElement('strong', '', item.message ? 'Motivo: ' : 'Descrizione: '));
            noteElement.appendChild(document.createTextNode(note));
            footer.appendChild(noteElement);
        }

        const destinations = {
            pending: ['/Action/RichiesteInAttesa', 'Apri richieste in attesa'],
            processed: ['/Action/RichiesteEsitate', 'Apri richieste esitate'],
            paid: ['/Action/RendicontazionePagamenti', 'Apri rendicontazione'],
            invalid: ['/Action/RichiesteNonValidate', 'Apri richieste non valide']
        };
        const destination = destinations[item.statoCodice] || destinations.pending;
        const link = document.createElement('a');
        link.className = 'position-result-card__action';
        link.href = destination[0];
        const linkIcon = document.createElement('i');
        linkIcon.className = 'bx bx-right-arrow-alt';
        linkIcon.setAttribute('aria-hidden', 'true');
        link.append(document.createTextNode(destination[1]), linkIcon);
        footer.appendChild(link);
        card.appendChild(footer);

        return card;
    }

    function setLoading() {
        results.replaceChildren();
        feedback.className = 'global-search-feedback is-loading';
        feedback.innerHTML = "<i class='bx bx-loader-alt bx-spin' aria-hidden='true'></i><span>Ricerca in corso…</span>";
    }

    function setMessage(message, type) {
        results.replaceChildren();
        feedback.className = `global-search-feedback ${type || ''}`.trim();
        feedback.textContent = message;
    }

    async function search(query) {
        setLoading();
        const url = new URL('/Action/CercaPosizioniData', window.location.origin);
        url.searchParams.set('query', query);

        try {
            const response = await fetch(url, { headers: { Accept: 'application/json' } });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            const payload = await response.json();

            if (!payload.isSuccess) {
                setMessage(payload.message || 'La ricerca non è disponibile.', 'is-error');
                return;
            }

            const items = Array.isArray(payload.result) ? payload.result : [];
            feedback.className = 'global-search-feedback';
            feedback.textContent = items.length === 1 ? '1 posizione trovata' : `${items.length} posizioni trovate`;

            if (items.length === 0) {
                setMessage('Nessuna posizione corrisponde alla ricerca.', 'is-empty');
                return;
            }

            const fragment = document.createDocumentFragment();
            items.forEach(item => fragment.appendChild(createResultCard(item)));
            results.replaceChildren(fragment);
        } catch (error) {
            setMessage('Non è stato possibile completare la ricerca. Riprova tra poco.', 'is-error');
        }
    }

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        const query = input.value.trim();
        if (query.length < 3) {
            setMessage('Inserisci almeno 3 caratteri.', 'is-error');
            input.focus();
            return;
        }
        const pageUrl = new URL(window.location.href);
        pageUrl.searchParams.set('q', query);
        window.history.replaceState({}, '', pageUrl);
        search(query);
    });

    input.addEventListener('input', function () {
        clearButton.hidden = input.value.length === 0;
    });

    clearButton.addEventListener('click', function () {
        input.value = '';
        clearButton.hidden = true;
        feedback.textContent = '';
        results.replaceChildren();
        window.history.replaceState({}, '', window.location.pathname);
        input.focus();
    });

    const initialQuery = new URLSearchParams(window.location.search).get('q');
    if (initialQuery) {
        input.value = initialQuery;
        clearButton.hidden = false;
        search(initialQuery);
    } else {
        input.focus();
    }
})();
