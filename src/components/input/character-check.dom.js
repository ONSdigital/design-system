import domready from '../../js/domready';

async function initialise() {
    const checkedInputs = [...document.querySelectorAll('.ons-js-char-check-input')];

    if (checkedInputs.length) {
        const InputLimitCheck = (await import('../input-check-limit/input-limit-check')).default;

        checkedInputs.forEach((input) => new InputLimitCheck(input));
    }
}

domready(initialise);
