let itemsPerPage = 100;
let currentDate = new Date();
let currentPage = 1;
let today = currentDate.toISOString().split('T')[0];
let operationTypes = {};
let acceptedRows = [];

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

function EncodeEsitateHtml(value) {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => entities[character]);
}

function FormatEsitateDate(value, includeTime) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('it-IT', includeTime
        ? { dateStyle: 'short', timeStyle: 'short' }
        : { year: 'numeric', month: '2-digit', day: '2-digit' });
}

function FormatEsitateAmount(value) {
    return Number(value || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

function EsitateQuery(page, pageSize, filters) {
    return new URLSearchParams(Object.assign({ page: page, itemsPerPage: pageSize }, filters)).toString();
}

function DownloadList() {
    ShowTablePreload('.archive-list-accepted');

    let data = {
        dataInizio: $('#dataInizio').val(),
        dataFine: $('#dataFine').val(),
        codiceFiscale: $('#codiceFiscale').val(),
        iuv: $('#iuv').val(),
        iur: $('#iur').val(),
        psp: $('#psp').val(),
        search: $('#search').val(),
        importoMin: $('#importoMinimo').val(),
        importoMax: $('#importoMassimo').val(),
        worked: true,
        page: 1,
        valid: null,
        itemsPerPage: 100000000,
        type: "RichiesteEsitate"
    }

    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';

    document.body.appendChild(iframe);
    $.post("/Action/GetIuvInCsv", data, function (res) {
        iframe.src = res;
    })
        .done(function () {
            HideTablePreload('.archive-list-accepted');
        });
}


function FiltraRichieste() {
    currentPage = 1;
    ShowTablePreload('.archive-list-accepted');
    let data = {
        dataInizio: $('#dataInizio').val(),
        dataFine: $('#dataFine').val(),
        codiceFiscale: $('#codiceFiscale').val(),
        iuv: $('#iuv').val(),
        iur: $('#iur').val(),
        psp: $('#psp').val(),
        search: $('#search').val(),
        importoMin: $('#importoMinimo').val(),
        importoMax: $('#importoMassimo').val(),
        worked: true,
        page: 1,
        valid: null,
        itemsPerPage: itemsPerPage
    }
    $.post("/Action/FiltraRichieste", data, function (res) {
        let r = JSON.parse(res);
        GetRichieste(r.Result);
        CreatePaginations(data.codiceFiscale, data.iuv, data.iur, data.psp, data.search, data.dataInizio, data.dataFine, data.importoMin, data.importoMax, true);
    });
}

function GetRichiestePerPage(p, first) {
    currentPage = p;
    ShowTablePreload('.archive-list-accepted');
    let codiceFiscale = $('#codiceFiscale').val();
    let iuv = $('#iuv').val();
    let iur = $('#iur').val();
    let psp = $('#psp').val();
    let search = $('#search').val();
    let dataInizio = $('#dataInizio').val();
    let dataFine = $('#dataFine').val();
    let importoMin = $('#importoMinimo').val();
    let importoMax = $('#importoMassimo').val();

    $('.items').removeClass('selected');
    $('.item-' + p).addClass('selected');

    const filters = { codiceFiscale: codiceFiscale, iuv: iuv, iur: iur, psp: psp, search: search, dataInizio: dataInizio, dataFine: dataFine, importoMin: importoMin, importoMax: importoMax };
    $.get("/Action/GetRichiesteEsitate?" + EsitateQuery(p, itemsPerPage, filters), function (res) {
        var r = JSON.parse(res);
        GetRichieste(r.Result);
        if (first)
            CreatePaginations(codiceFiscale, iuv, iur, psp, search, dataInizio, dataFine, importoMin, importoMax, first);

        HideTablePreload('.archive-list-accepted');
    })
}

function ChangeItemsPerPage(value) {
    itemsPerPage = Number(value) || 100;
    currentPage = 1;
    ShowTablePreload('.archive-list-accepted');
    GetRichiestePerPage(1, true);
}


$(function () {
    ShowTablePreload('.archive-list-accepted');
    loadOperationTypes().always(function () { GetRichiestePerPage(1, true); });
});

function CreatePaginations(codiceFiscale, iuv, iur, psp, search, dataInizio, dataFine, importoMin, importoMax, first) {
    const filters = { codiceFiscale: codiceFiscale, iuv: iuv, iur: iur, psp: psp, search: search, dataInizio: dataInizio, dataFine: dataFine, importoMin: importoMin, importoMax: importoMax };
    $.get("/Action/GetRichiesteEsitate?" + EsitateQuery(1, 1000000000, filters), function (res) {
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
    ShowTablePreload('.archive-list-accepted');

    let dataI = $('#dataInizio');
    let dataF = $('#dataFine');
    let codiceFiscale = $('#codiceFiscale');
    let iuv = $('#iuv');
    let iur = $('#iur');
    let psp = $('#psp');
    let search = $('#search');
    let importoMin = $('#importoMinimo');
    let importoMax = $('#importoMassimo');
    $.get("/Action/EliminaFiltroRichiesteEsitate", function (res) {
        var r = JSON.parse(res);
        dataI.val('');
        dataF.val('');
        codiceFiscale.val('');
        iuv.val('');
        iur.val('');
        psp.val('');
        search.val('');
        importoMin.val('');
        importoMax.val('');
        GetRichiestePerPage(1, true);
    })
};


function GetRichieste(r) {
    acceptedRows = r || [];
    $('.archive-list-accepted').empty();
    if (!acceptedRows.length) {
        $('.archive-list-accepted').append("<ul><li style='width:100%; text-align: center; padding:10px'> Nessuna richiesta trovata </li></ul>");
        HideTablePreload('.archive-list-accepted');
        return;
    }

    acceptedRows.forEach(function (row, index) {
        const installment = row.numeroRata ? row.numeroRata : 'Rata unica';
        const operationType = CheckOperationTypeId(row.operationTypeId);
        const installmentLabel = operationType === 'Multa' ? row.description : installment;
        let markup = "<ul class='data-row' role='button' tabindex='0' aria-label='Apri dettaglio IUV " + EncodeEsitateHtml(row.iuv) + "' " +
            "onclick=\"if(!event.target.closest('button'))OpenEsitateDetails(" + index + ")\" onkeydown=\"if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();OpenEsitateDetails(" + index + ");}\">" +
            "<li>" + EncodeEsitateHtml(row.id) + "</li>" +
            "<li>" + EncodeEsitateHtml(row.codiceIdentificativoUnivocoPagatore) + "</li>" +
            "<li>" + EncodeEsitateHtml(row.iuv) + "</li>" +
            "<li>" + EncodeEsitateHtml(operationType || '-') + "</li>" +
            "<li>" + FormatEsitateAmount(row.price) + "</li>" +
            "<li>" + EncodeEsitateHtml(installmentLabel) + "</li>" +
            "<li>" + FormatEsitateDate(row.expirationDate, false) + "</li>" +
            "<li><span class='payment-status payment-status--paid'><i class='las la-check'></i>Esitata</span></li>" +
            "<li class='text-center'><button type='button' class='manual-payment-action' " +
            "data-installment-id='" + EncodeEsitateHtml(row.id) + "' data-iuv='" + EncodeEsitateHtml(row.iuv) + "' " +
            "aria-label='Segna come pagata' title='Segna come pagata'><i class='bx bx-check-circle'></i></button></li></ul>";
        $('.archive-list-accepted').append(markup);
    });

    HideTablePreload('.archive-list-accepted');
}

function OpenEsitateDetails(index) {
    const row = acceptedRows[index];
    if (!row) return;
    const setText = function (selector, value) { $(selector).text(value === null || value === undefined || value === '' ? '-' : value); };
    setText('#detailIuv', row.iuv);
    setText('#detailIur', row.iur);
    setText('#detailPsp', row.pspName || row.pspId);
    setText('#detailId', row.id);
    setText('#detailType', CheckOperationTypeId(row.operationTypeId));
    setText('#detailPayer', row.anagraficaPagatore);
    setText('#detailFiscalCode', row.codiceIdentificativoUnivocoPagatore);
    setText('#detailAmount', FormatEsitateAmount(row.price));
    setText('#detailInstallment', row.numeroRata ? row.numeroRata : 'Rata unica');
    setText('#detailExpiration', FormatEsitateDate(row.expirationDate, false));
    setText('#detailPaymentDate', FormatEsitateDate(row.paymentDate, true));
    setText('#detailDescription', row.description);
    setText('#detailMessage', row.message);
    $('#detailStatus').attr('class', 'payment-status payment-status--paid').html("<i class='bx bx-check-circle'></i>Esitata");
    bootstrap.Modal.getOrCreateInstance(document.getElementById('installmentDetailModal')).show();
}

window.ReloadManualPaymentList = function () {
    GetRichiestePerPage(1, true);
};
