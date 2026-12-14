let itemsPerPage = 100;

let operationTypes = {};
let currentPage = 1;
let rendicontationRows = [];


function loadOperationTypes() {
    return $.get("/Action/GetOperationTypes")
        .then(response => {
            response = JSON.parse(response);

            if (response && response.IsSuccess) {
                operationTypes = response.Result.reduce((acc, type) => {
                    acc[type.id] = type.typeName;
                    return acc;
                }, {});
            }
        })
        .catch(error => {
            console.error('Error fetching operation types:', error);
        });
}

function CheckOperationTypeId(id) {
    return operationTypes[id] || '';
}

function EncodePaymentHtml(value) {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => entities[character]);
}

function FormatPaymentDate(value, includeTime) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('it-IT', includeTime
        ? { dateStyle: 'short', timeStyle: 'short' }
        : { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function FormatPaymentAmount(value) {
    return Number(value || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

function PaymentQuery(page, pageSize, filters) {
    return new URLSearchParams(Object.assign({ page: page, itemsPerPage: pageSize }, filters)).toString();
}

function FiltraRichieste() {
    currentPage = 1;
    ShowTablePreload('.archive-payments');
    GetRichiestePerPage(1, true);
}

function GeneraCsv() {
    let data = {
        dataInizio: $('#dataInizio').val(),
        dataFine: $('#dataFine').val(),
        nominativo: $('#nominativo').val(),
        paid: $('#pagato').val(),
        iuv: $('#iuv').val(),
        iur: $('#iur').val(),
        psp: $('#psp').val(),
        search: $('#search').val(),
        codiceFiscale: $('#codiceFiscale').val(),
        importoMin: $('#importoMinimo').val(),
        importoMax: $('#importoMassimo').val()
    };

    ShowTablePreload('.archive-payments');

    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';

    document.body.appendChild(iframe);
    $.post("/Action/GeneraRendicontazione", data, function (res) {
        iframe.src = res;
    }).done(function () {
        HideTablePreload('.archive-payments');
    });
}


function GetRichiestePerPage(p, first) {
    currentPage = p;
    ShowTablePreload('.archive-payments');
    let paid = $('#pagato').val();

    if (paid == "NO")
        paid = false;
    else
        paid = true;

    let nominativo = $('#nominativo').val();
    let dataInizio = $('#dataInizio').val();
    let dataFine = $('#dataFine').val();
    let iuv = $('#iuv').val();
    let iur = $('#iur').val();
    let psp = $('#psp').val();
    let search = $('#search').val();
    let codiceFiscale = $('#codiceFiscale').val();
    let importoMin = $('#importoMinimo').val();
    let importoMax = $('#importoMassimo').val();

    $('.items').removeClass('selected');
    $('.item-' + p).addClass('selected');

    const filters = { paid: paid, nominativo: nominativo, dataInizio: dataInizio, dataFine: dataFine, iuv: iuv, iur: iur, psp: psp, search: search, codiceFiscale: codiceFiscale, importoMin: importoMin, importoMax: importoMax };
    $.get("/Action/GetRendicontazionePagamenti?" + PaymentQuery(p, itemsPerPage, filters), function (res) {
        var r = JSON.parse(res);
        GetRichieste(r.Result);
        if (first)
            CreatePaginations(paid, nominativo, dataInizio, dataFine, iuv, iur, psp, search, codiceFiscale, importoMin, importoMax, first);

        HideTablePreload('.archive-payments');
    });
}

function ChangeItemsPerPage(value) {
    itemsPerPage = Number(value) || 100;
    currentPage = 1;
    ShowTablePreload('.archive-payments');
    GetRichiestePerPage(1, true);
}


$(function () {
    ShowTablePreload('.archive-payments');
    loadOperationTypes().always(function () { GetRichiestePerPage(1, true); });
});

function CreatePaginations(paid, nominativo, dataInizio, dataFine, iuv, iur, psp, search, codiceFiscale, importoMin, importoMax, first) {

    const filters = { paid: paid, nominativo: nominativo, dataInizio: dataInizio, dataFine: dataFine, iuv: iuv, iur: iur, psp: psp, search: search, codiceFiscale: codiceFiscale, importoMin: importoMin, importoMax: importoMax };
    let url = "/Action/GetRendicontazionePagamenti?" + PaymentQuery(1, 1000000000, filters);
    $.get(url, function (res) {
        var r = JSON.parse(res);

        var totItems = r.Message;

        $('.pagination').empty();

        if (totItems > 0) {

            let nPage = Math.ceil(totItems / itemsPerPage);
            currentPage = Math.min(Math.max(currentPage, 1), nPage);
            let start = Math.max(1, currentPage - 2);
            let end = Math.min(nPage, start + 4);
            start = Math.max(1, end - 4);
            let a = "<div class='pagination-controls'>";
            a += "<button type='button' aria-label='Pagina precedente' " + (currentPage === 1 ? "disabled" : "onclick='GetRichiestePerPage(" + (currentPage - 1) + ", true)'") + "><i class='las la-angle-left'></i></button>";
            if (start > 1) {
                a += "<button type='button' onclick='GetRichiestePerPage(1, true)' class='items item-1'>1</button>";
                if (start > 2) a += "<span class='pagination-ellipsis'>…</span>";
            }
            for (let page = start; page <= end; page++)
                a += "<button type='button' onclick='GetRichiestePerPage(" + page + ", true)' class='items item-" + page + (page === currentPage ? " selected" : "") + "' aria-label='Pagina " + page + "'>" + page + "</button>";
            if (end < nPage) {
                if (end < nPage - 1) a += "<span class='pagination-ellipsis'>…</span>";
                a += "<button type='button' onclick='GetRichiestePerPage(" + nPage + ", true)' class='items item-" + nPage + "'>" + nPage + "</button>";
            }
            a += "<button type='button' aria-label='Pagina successiva' " + (currentPage === nPage ? "disabled" : "onclick='GetRichiestePerPage(" + (currentPage + 1) + ", true)'") + "><i class='las la-angle-right'></i></button>";
            a += "</div><span class='pagination-summary'>" + totItems + (totItems === 1 ? " risultato" : " risultati") + "</span>";
            $('.pagination').append(a);
        }
    })
}

function EliminaFiltro() {
    ShowTablePreload('.archive-payments');
    let dataI = $('#dataInizio');
    let dataF = $('#dataFine');
    let nominativo = $('#nominativo');
    let iuv = $('#iuv');
    let iur = $('#iur');
    let psp = $('#psp');
    let search = $('#search');
    let pagato = $('#pagato');
    let codiceFiscale = $('#codiceFiscale');
    let importoMin = $('#importoMinimo');
    let importoMax = $('#importoMassimo');
    $.get("/Action/EliminaFiltroRendicontazione", function (res) {
        var r = JSON.parse(res);
        dataI.val('');
        dataF.val('');
        nominativo.val('');
        iuv.val('');
        iur.val('');
        psp.val('');
        search.val('');
        codiceFiscale.val('');
        importoMin.val('');
        importoMax.val('');
        pagato.val('SI');
        GetRichiestePerPage(1, true);
    })
};


function GetRichieste(r) {
    rendicontationRows = r || [];
    $('.archive-payments').empty();
    if (!rendicontationRows.length) {
        $('.archive-payments').append("<ul><li style='width:100%; text-align: center; padding:10px'> Nessuna richiesta trovata </li></ul>");
        HideTablePreload('.archive-payments');
        return;
    }

    rendicontationRows.forEach(function (row, index) {
        const installment = row.numeroRata ? row.numeroRata : 'Rata unica';
        const expiration = new Date(row.expirationDate);
        const operationType = CheckOperationTypeId(row.operationTypeId);
        const installmentLabel = operationType === 'Multa' ? row.description : installment;
        const isExpired = !Number.isNaN(expiration.getTime()) && expiration < new Date(new Date().setHours(0, 0, 0, 0));
        const status = row.paid === true
            ? "<span class='payment-status payment-status--paid'><i class='bx bx-check-circle'></i>Pagato</span>"
            : "<span class='payment-status payment-status--unpaid'><i class='bx bx-time-five'></i>Non pagato</span>";
        let markup = "<ul class='data-row' role='button' tabindex='0' aria-label='Apri dettaglio IUV " + EncodePaymentHtml(row.iuv) + "' " +
            "onclick='OpenPaymentDetails(" + index + ")' onkeydown=\"if(event.key==='Enter'||event.key===' '){event.preventDefault();OpenPaymentDetails(" + index + ");}\">" +
            "<li>" + EncodePaymentHtml(row.anagraficaPagatore) + "</li>" +
            "<li>" + EncodePaymentHtml(row.codiceIdentificativoUnivocoPagatore) + "</li>" +
            "<li>" + EncodePaymentHtml(row.iuv) + "</li>" +
            "<li>" + EncodePaymentHtml(operationType || '-') + "</li>" +
            "<li>" + FormatPaymentAmount(row.price) + "</li>" +
            "<li>" + EncodePaymentHtml(installmentLabel) + "</li>" +
            "<li class='text-center'>" + FormatPaymentDate(row.expirationDate, false) + "</li>" +
            "<li class='text-center'>" + status + "</li>" +
            "<li class='text-center'>" + (row.paid === true ? FormatPaymentDate(row.paymentDate, false) : '-') + "</li>";

        if (row.paid !== true && isExpired) {
            const isoExpirationDate = String(row.expirationDate).split('T')[0];
            markup += "<li class='text-center'><button type='button' class='expiration-action' aria-label='Modifica scadenza' " +
                "data-tooltip='Modifica scadenza' onclick=\"event.stopPropagation();OpenExpirationModal(" + row.id + ", '" +
                String(row.iuv).replace(/'/g, "\\'") + "', '" + isoExpirationDate + "')\"><i class='bx bx-calendar-edit'></i></button></li>";
        } else {
            markup += "<li class='text-center'><i class='bx bx-chevron-right row-disclosure' aria-hidden='true'></i></li>";
        }
        markup += '</ul>';
        $('.archive-payments').append(markup);
    });

    HideTablePreload('.archive-payments');
}

function OpenPaymentDetails(index) {
    const row = rendicontationRows[index];
    if (!row) return;
    const setText = function (selector, value) { $(selector).text(value === null || value === undefined || value === '' ? '-' : value); };
    setText('#detailIuv', row.iuv);
    setText('#detailIur', row.iur);
    setText('#detailPsp', row.pspName || row.pspId);
    setText('#detailId', row.id);
    setText('#detailType', CheckOperationTypeId(row.operationTypeId));
    setText('#detailPayer', row.anagraficaPagatore);
    setText('#detailFiscalCode', row.codiceIdentificativoUnivocoPagatore);
    setText('#detailAmount', FormatPaymentAmount(row.price));
    setText('#detailInstallment', row.numeroRata ? row.numeroRata : 'Rata unica');
    setText('#detailExpiration', FormatPaymentDate(row.expirationDate, false));
    setText('#detailPaymentDate', FormatPaymentDate(row.paymentDate, true));
    setText('#detailDescription', row.description);
    setText('#detailMessage', row.message);
    const paid = row.paid === true;
    $('#detailStatus')
        .attr('class', 'payment-status ' + (paid ? 'payment-status--paid' : 'payment-status--unpaid'))
        .html(paid ? "<i class='bx bx-check-circle'></i>Pagato" : "<i class='bx bx-time-five'></i>Non pagato");
    bootstrap.Modal.getOrCreateInstance(document.getElementById('installmentDetailModal')).show();
}

function OpenExpirationModal(id, iuv, expirationDate) {
    $('#updateExpirationInstallmentId').val(id);
    $('#updateExpirationIuv').text(iuv);
    $('#currentExpirationDate').val(expirationDate);
    $('#newExpirationDate').val('').attr('min', new Date(Date.now() + 86400000).toISOString().split('T')[0]);
    $('#updateExpirationMessage').empty();
    $('#confirmExpirationUpdate').prop('disabled', false);
    bootstrap.Modal.getOrCreateInstance(document.getElementById('updateExpirationModal')).show();
}

function UpdateExpirationDate() {
    let id = $('#updateExpirationInstallmentId').val();
    let expirationDate = $('#newExpirationDate').val();
    let message = $('#updateExpirationMessage');

    if (!expirationDate) {
        message.html("<strong style='color:#EA5555;'>Inserire la nuova data di scadenza.</strong>");
        return;
    }

    $('#confirmExpirationUpdate').prop('disabled', true);
    $.post('/Action/UpdateIuvExpirationDate', { id: id, expirationDate: expirationDate })
        .done(function (response) {
            let result = JSON.parse(response);
            if (result.IsSuccess) {
                message.html("<strong>" + result.Message + "</strong>");
                setTimeout(function () {
                    bootstrap.Modal.getInstance(document.getElementById('updateExpirationModal')).hide();
                    GetRichiestePerPage(1, true);
                }, 800);
            } else {
                message.html("<strong style='color:#EA5555;'>" + result.Message + "</strong>");
                $('#confirmExpirationUpdate').prop('disabled', false);
            }
        })
        .fail(function () {
            message.html("<strong style='color:#EA5555;'>Errore durante l'aggiornamento.</strong>");
            $('#confirmExpirationUpdate').prop('disabled', false);
        });
}
