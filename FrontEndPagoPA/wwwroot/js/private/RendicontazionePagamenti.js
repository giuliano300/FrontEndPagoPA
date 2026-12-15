let itemsPerPage = 100;

let operationTypes = {};
let currentPage = 1;
let rendicontationRows = [];
let currentSummaryStatus = '';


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

function ApplySummaryFilter(status) {
    currentSummaryStatus = status || '';
    $('#paymentStatusFilter').val(currentSummaryStatus);
    $('.payments-summary button').removeClass('active').attr('aria-pressed', 'false');
    $('.payments-summary button[data-status="' + currentSummaryStatus + '"]').addClass('active').attr('aria-pressed', 'true');
    $('#dataInizio, #dataFine').val('');
    $('#pagato').val(currentSummaryStatus === 'paid' || currentSummaryStatus === 'unreconciled' ? 'SI' : 'TUTTI');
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
        status: currentSummaryStatus,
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
    else if (paid == "SI")
        paid = true;
    else
        paid = '';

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

    const filters = { paid: paid, status: currentSummaryStatus, nominativo: nominativo, dataInizio: dataInizio, dataFine: dataFine, iuv: iuv, iur: iur, psp: psp, search: search, codiceFiscale: codiceFiscale, importoMin: importoMin, importoMax: importoMax };
    $.get("/Action/GetRendicontazionePagamenti?" + PaymentQuery(p, itemsPerPage, filters), function (res) {
        var r = JSON.parse(res);
        GetRichieste(r.Result);
        if (first)
            CreatePaginations(r.Message);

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
    LoadPaymentSummary();
    loadOperationTypes().always(function () { GetRichiestePerPage(1, true); });
});

function LoadPaymentSummary() {
    $.get('/Action/GetRendicontazioneSummary')
        .done(function (response) {
            const envelope = typeof response === 'string' ? JSON.parse(response) : response;
            if (!envelope || !envelope.IsSuccess || !envelope.Result) return;
            const summary = typeof envelope.Result === 'string' ? JSON.parse(envelope.Result) : envelope.Result;
            $('#summaryIssued').text(Number(summary.issued || 0).toLocaleString('it-IT'));
            $('#summaryPaid').text(Number(summary.paid || 0).toLocaleString('it-IT'));
            $('#summaryIur').text(Number(summary.withIur || 0).toLocaleString('it-IT'));
            $('#summaryFdr').text(Number(summary.rendiconted || 0).toLocaleString('it-IT'));
            $('#summaryRt').text(Number(summary.withReceipt || 0).toLocaleString('it-IT'));
            $('#summaryUnreconciled').text(Number(summary.unreconciled || 0).toLocaleString('it-IT'));
            $('#summaryIssuedAmount').text(FormatPaymentAmount(summary.issuedAmount) + ' emessi');
            $('#summaryPaidAmount').text(FormatPaymentAmount(summary.paidAmount) + ' incassati');
        })
        .fail(function () { console.warn('Riepilogo pagamenti non disponibile.'); });
}

function CreatePaginations(total) {
    const totItems = Number(total) || 0;
    $('.pagination').empty();
    if (totItems <= 0) return;

    const nPage = Math.ceil(totItems / itemsPerPage);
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
    a += "</div><span class='pagination-summary'>" + totItems.toLocaleString('it-IT') + (totItems === 1 ? " risultato" : " risultati") + "</span>";
    $('.pagination').append(a);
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
        currentSummaryStatus = '';
        $('#paymentStatusFilter').val('');
        $('.payments-summary button').removeClass('active').attr('aria-pressed', 'false');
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
    setText('#detailIdentityIuv', row.iuv);
    setText('#detailIur', row.iur);
    setText('#detailReceiptId', row.receiptId);
    setText('#detailRequestId', row.receiptRequestId);
    setText('#detailFdr', row.fdr);
    setText('#detailRegulation', row.regulation);
    setText('#detailPayer', row.anagraficaPagatore);
    setText('#detailFiscalCode', row.codiceIdentificativoUnivocoPagatore);
    setText('#detailPayerType', row.tipoIdentificativoUnivocoPagatore);
    setText('#detailAddress', [row.indirizzoPagatore, row.capPagatore, row.comunePagatore, row.provinciaPagatore].filter(Boolean).join(', '));
    setText('#detailDebtPosition', [row.debtPositionId, row.debtPositionTitle].filter(Boolean).join(' · '));
    setText('#detailOperation', [row.operationCode, row.operationTitle, CheckOperationTypeId(row.operationTypeId)].filter(Boolean).join(' · '));
    setText('#detailNoticeCode', row.codiceAvviso);
    setText('#detailAmount', FormatPaymentAmount(row.price));
    setText('#detailInstallment', row.numeroRata ? row.numeroRata : 'Rata unica');
    setText('#detailExpiration', FormatPaymentDate(row.expirationDate, false));
    setText('#detailPaymentDate', FormatPaymentDate(row.paymentDate, true));
    setText('#detailDescription', row.description);
    setText('#detailMessage', row.message);
    setText('#detailRendicontationAmount', row.rendicontationPay == null ? null : FormatPaymentAmount(row.rendicontationPay));
    setText('#detailRendicontationDate', FormatPaymentDate(row.rendicontationPayDate, true));
    setText('#detailTransferId', row.idTransfer);
    setText('#detailPayStatus', row.payStatus);
    setText('#detailPsp', row.pspName || row.receiptPspCompanyName);
    setText('#detailPspId', row.pspId || row.receiptPspId);
    setText('#detailPspBroker', row.senderPspBrokerId);
    setText('#detailChannel', row.senderChannelId || row.receiptChannelId);
    setText('#detailBic', row.bicCodePouringBank);
    setText('#detailReceiptPsp', [row.receiptPspCompanyName, row.receiptPspFiscalCode, row.receiptPspVatNumber].filter(Boolean).join(' · '));
    setText('#detailPaymentMethod', row.receiptPaymentMethod);
    setText('#detailFee', row.receiptFee == null ? null : FormatPaymentAmount(row.receiptFee));
    setText('#detailFdrStatus', [row.fdr, row.fdrRevision ? 'rev. ' + row.fdrRevision : '', row.fdrStatus].filter(Boolean).join(' · '));
    setText('#detailFdrDate', FormatPaymentDate(row.fdrDate, true));
    setText('#detailRegulationDetail', [row.regulation, FormatPaymentDate(row.regulationDate, false)].filter(value => value && value !== '-').join(' · '));
    setText('#detailFlowTotal', (row.computedSumPayments == null ? '-' : FormatPaymentAmount(row.computedSumPayments)) + ' · ' + Number(row.computedTotPayments || 0).toLocaleString('it-IT') + ' pagamenti');
    setText('#detailSender', [row.senderType, row.senderId, row.pspName].filter(Boolean).join(' · '));
    setText('#detailReceiver', [row.receiverOrganizationId, row.receiverOrganizationName].filter(Boolean).join(' · '));
    setText('#detailFlowFile', row.flowSourceFileName);
    setText('#detailPaymentFile', row.paymentSourceFileName);
    setText('#detailReceiptOutcome', [row.receiptOutcome, row.receiptPaymentAmount == null ? '' : FormatPaymentAmount(row.receiptPaymentAmount)].filter(Boolean).join(' · '));
    setText('#detailReceiptPaymentDate', FormatPaymentDate(row.receiptPaymentDateTime, true));
    setText('#detailNoticeNumber', row.noticeNumber);
    setText('#detailReceiptDebtor', [row.debtorFullName, row.debtorIdentifierValue, row.debtorCountry].filter(Boolean).join(' · '));
    setText('#detailOriginalIban', row.receiptOriginalCreditIban);
    setText('#detailReceiptFile', row.receiptSourceFileName);

    const transfers = Array.isArray(row.receiptTransfers) ? row.receiptTransfers : [];
    $('#detailTransfers').html(transfers.length ? transfers.map(function (transfer, transferIndex) {
        return "<article><header><span>Trasferimento " + (transferIndex + 1) + "</span><strong>" + FormatPaymentAmount(transfer.transferAmount) + "</strong></header>" +
            "<dl><div><dt>ID</dt><dd>" + EncodePaymentHtml(transfer.idTransfer || '-') + "</dd></div>" +
            "<div><dt>Beneficiario</dt><dd>" + EncodePaymentHtml(transfer.companyName || '-') + "</dd></div>" +
            "<div><dt>Codice fiscale ente</dt><dd>" + EncodePaymentHtml(transfer.fiscalCodePa || '-') + "</dd></div>" +
            "<div><dt>IBAN</dt><dd>" + EncodePaymentHtml(transfer.iban || '-') + "</dd></div>" +
            "<div class='wide'><dt>Causale</dt><dd>" + EncodePaymentHtml(transfer.remittanceInformation || '-') + "</dd></div></dl></article>";
    }).join('') : '<p>Nessun trasferimento RT disponibile.</p>');

    const paid = row.paid === true;
    $('#detailStatus')
        .attr('class', paid ? 'paid' : '')
        .text(paid ? 'PAGATO' : 'NON PAGATO');
    $('#detailReconciliation')
        .attr('class', row.fdr ? 'reconciled' : '')
        .text(row.fdr ? 'RICONCILIATO FDR' : (row.receiptId ? 'RICEVUTA RT ACQUISITA' : 'FDR NON ACQUISITO'));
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
