function PadManualPaymentValue(value) {
    return String(value).padStart(2, '0');
}

function CurrentManualPaymentValues() {
    const now = new Date();
    return {
        date: now.getFullYear() + '-' + PadManualPaymentValue(now.getMonth() + 1) + '-' + PadManualPaymentValue(now.getDate()),
        time: PadManualPaymentValue(now.getHours()) + ':' + PadManualPaymentValue(now.getMinutes())
    };
}

function OpenManualPaymentModal(id, iuv) {
    const current = CurrentManualPaymentValues();
    $('#manualPaymentInstallmentId').val(id);
    $('#manualPaymentIuv').text(iuv || '—');
    $('#manualPaymentDate').val(current.date).attr('max', current.date);
    $('#manualPaymentTime').val(current.time);
    $('#manualPaymentConfirmed').prop('checked', false);
    $('#manualPaymentMessage').empty().removeClass('is-error is-success');
    $('#confirmManualPayment').prop('disabled', true).removeClass('is-loading');
    bootstrap.Modal.getOrCreateInstance(document.getElementById('manualPaymentModal')).show();
}

function GetManualPaymentDateTime() {
    const date = $('#manualPaymentDate').val();
    const time = $('#manualPaymentTime').val();
    if (!date || !time)
        return null;

    const value = new Date(date + 'T' + time);
    return Number.isNaN(value.getTime()) ? null : value;
}

function ValidateManualPayment(showMessage) {
    const paymentDate = GetManualPaymentDateTime();
    const confirmed = $('#manualPaymentConfirmed').is(':checked');
    let message = '';

    if (!paymentDate)
        message = 'Inserire data e ora del pagamento.';
    else if (paymentDate.getTime() > Date.now() + 60000)
        message = 'La data del pagamento non può essere futura.';
    else if (!confirmed)
        message = 'È necessario confermare di aver verificato il pagamento.';

    $('#confirmManualPayment').prop('disabled', Boolean(message));
    if (showMessage)
        $('#manualPaymentMessage').text(message).toggleClass('is-error', Boolean(message));
    else if (!message)
        $('#manualPaymentMessage').empty().removeClass('is-error');

    return !message;
}

function SubmitManualPayment() {
    if (!ValidateManualPayment(true))
        return;

    const installmentId = $('#manualPaymentInstallmentId').val();
    const paymentDate = $('#manualPaymentDate').val() + 'T' + $('#manualPaymentTime').val();
    const iuv = $('#manualPaymentIuv').text();
    const displayDate = GetManualPaymentDateTime().toLocaleString('it-IT', {
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
    });

    if (!window.confirm('Confermi la registrazione manuale del pagamento per lo IUV ' + iuv + ' in data ' + displayDate + '?'))
        return;

    const button = $('#confirmManualPayment');
    button.prop('disabled', true).addClass('is-loading');
    $('#manualPaymentMessage').text('Registrazione in corso…').removeClass('is-error is-success');

    $.post('/Action/MarkInstallmentPaid', { id: installmentId, paymentDate: paymentDate })
        .done(function (response) {
            const result = typeof response === 'string' ? JSON.parse(response) : response;
            if (!result || !result.IsSuccess) {
                $('#manualPaymentMessage').text(result && result.Message ? result.Message : 'Registrazione non riuscita.').addClass('is-error');
                button.prop('disabled', false).removeClass('is-loading');
                return;
            }

            $('#manualPaymentMessage').text(result.Message || 'Pagamento registrato correttamente.').addClass('is-success');
            setTimeout(function () {
                bootstrap.Modal.getInstance(document.getElementById('manualPaymentModal')).hide();
                if (typeof window.ReloadManualPaymentList === 'function')
                    window.ReloadManualPaymentList();
            }, 700);
        })
        .fail(function () {
            $('#manualPaymentMessage').text('Errore durante la registrazione del pagamento.').addClass('is-error');
            button.prop('disabled', false).removeClass('is-loading');
        });
}

$(document).on('click', '.manual-payment-action', function () {
    OpenManualPaymentModal($(this).data('installment-id'), $(this).data('iuv'));
});
