(function () {
    "use strict";

    var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    var form = document.getElementById("waitlist-form");

    if (!form) {
        return;
    }

    var fieldsWrap = document.getElementById("form-fields");
    var statusBox = document.getElementById("form-status");
    var successBox = document.getElementById("form-success");
    var submitButton = document.getElementById("form-submit");
    var idleLabel = submitButton ? submitButton.textContent : "Anotarme en la lista";

    var fieldCopy = {
        email: {
            required: "Escribe un correo.",
            invalid: "Ese correo no se ve válido. Revisa el formato."
        },
        company: {
            required: "Escribe el nombre de tu empresa."
        },
        interest: {
            required: "Elige qué te interesa."
        }
    };

    function fieldEl(name) {
        return form.elements.namedItem(name);
    }

    function errorEl(name) {
        return document.getElementById(name + "-error");
    }

    function setFieldError(name, message) {
        var input = fieldEl(name);
        var error = errorEl(name);
        if (!input || !error) {
            return;
        }
        if (message) {
            input.setAttribute("aria-invalid", "true");
            error.hidden = false;
            error.textContent = message;
        } else {
            input.removeAttribute("aria-invalid");
            error.hidden = true;
            error.textContent = "";
        }
    }

    function clearErrors() {
        Object.keys(fieldCopy).forEach(function (name) {
            setFieldError(name, "");
        });
        statusBox.classList.remove("is-error", "visually-hidden");
        statusBox.textContent = "";
    }

    function validate() {
        var firstInvalid = null;
        var email = String(fieldEl("email").value || "").trim();
        var company = String(fieldEl("company").value || "").trim();
        var interest = String(fieldEl("interest").value || "").trim();

        setFieldError("email", "");
        setFieldError("company", "");
        setFieldError("interest", "");

        if (!email) {
            setFieldError("email", fieldCopy.email.required);
            firstInvalid = firstInvalid || fieldEl("email");
        } else if (!EMAIL_PATTERN.test(email)) {
            setFieldError("email", fieldCopy.email.invalid);
            firstInvalid = firstInvalid || fieldEl("email");
        }

        if (!company) {
            setFieldError("company", fieldCopy.company.required);
            firstInvalid = firstInvalid || fieldEl("company");
        }

        if (!interest) {
            setFieldError("interest", fieldCopy.interest.required);
            firstInvalid = firstInvalid || fieldEl("interest");
        }

        return firstInvalid;
    }

    function setBusy(isBusy) {
        if (!submitButton) {
            return;
        }
        submitButton.disabled = isBusy;
        submitButton.setAttribute("aria-busy", isBusy ? "true" : "false");
        submitButton.textContent = isBusy ? "Enviando…" : idleLabel;
    }

    function showError(message) {
        statusBox.classList.add("is-error");
        statusBox.textContent = message;
        statusBox.setAttribute("tabindex", "-1");
        statusBox.focus();
    }

    function showSuccess() {
        form.setAttribute("aria-hidden", "false");
        fieldsWrap.hidden = true;
        successBox.hidden = false;
        statusBox.classList.remove("is-error");
        statusBox.classList.add("visually-hidden");
        statusBox.textContent = "Registro enviado.";
        var title = document.getElementById("success-title");
        if (title) {
            title.focus();
        }
    }

    ["email", "company", "interest"].forEach(function (name) {
        var input = fieldEl(name);
        if (!input) {
            return;
        }
        input.addEventListener("blur", function () {
            validate();
        });
        input.addEventListener("input", function () {
            if (input.getAttribute("aria-invalid") === "true") {
                validate();
            }
        });
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        clearErrors();

        var honeypot = fieldEl("_gotcha");
        if (honeypot && String(honeypot.value || "").trim()) {
            showSuccess();
            return;
        }

        var invalid = validate();
        if (invalid) {
            showError("Revisa los campos marcados y vuelve a enviar.");
            invalid.focus();
            return;
        }

        setBusy(true);

        var payload = new FormData(form);

        fetch(form.action, {
            method: "POST",
            body: payload,
            headers: { Accept: "application/json" }
        })
            .then(function (response) {
                if (response.ok) {
                    showSuccess();
                    return;
                }
                return response.json().catch(function () {
                    return {};
                }).then(function (data) {
                    var detail = data && data.error ? String(data.error) : "";
                    throw new Error(detail || "Form submission failed");
                });
            })
            .catch(function () {
                showError("No se pudo enviar. Revisa tu conexión e inténtalo de nuevo. Si sigue fallando, escríbenos desde el correo que ibas a dejar.");
            })
            .then(function () {
                setBusy(false);
            });
    });
})();
