(function () {
  "use strict";

  var navToggle = document.getElementById("nav-toggle");
  var navPanel = document.getElementById("nav-panel");
  var form = document.getElementById("kontakt-form");
  var formStatus = document.getElementById("form-status");

  function setNavOpen(open) {
    if (!navToggle || !navPanel) return;
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "Zamknij menu" : "Otwórz menu");
    navPanel.classList.toggle("hidden", !open);
    document.body.classList.toggle("overflow-hidden", open && window.matchMedia("(max-width: 767px)").matches);
  }

  if (navToggle && navPanel) {
    navToggle.addEventListener("click", function () {
      var open = navToggle.getAttribute("aria-expanded") !== "true";
      setNavOpen(open);
    });

    navPanel.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setNavOpen(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setNavOpen(false);
    });

    window.addEventListener("resize", function () {
      if (window.matchMedia("(min-width: 768px)").matches) {
        setNavOpen(false);
        navPanel.classList.remove("hidden");
        document.body.classList.remove("overflow-hidden");
      } else if (navToggle.getAttribute("aria-expanded") !== "true") {
        navPanel.classList.add("hidden");
      }
    });
  }

  var faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach(function (item) {
    var button = item.querySelector(".faq-button");
    var panel = item.querySelector(".faq-panel");
    if (!button || !panel) return;

    button.addEventListener("click", function () {
      var willOpen = !item.classList.contains("is-open");
      item.classList.toggle("is-open", willOpen);
      button.setAttribute("aria-expanded", willOpen ? "true" : "false");
      panel.hidden = !willOpen;
    });
  });

  function setFieldError(field, message) {
    var errorId = field.id + "-error";
    var errorEl = document.getElementById(errorId);
    if (!errorEl) return;
    if (message) {
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", errorId);
      errorEl.textContent = message;
      errorEl.classList.remove("hidden");
    } else {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
      errorEl.textContent = "";
      errorEl.classList.add("hidden");
    }
  }

  function digitsOf(value) {
    return (value || "").replace(/\D/g, "");
  }

  function validate() {
    if (!form) return false;
    var name = form.elements.namedItem("name");
    var phone = form.elements.namedItem("phone");
    var email = form.elements.namedItem("email");
    var message = form.elements.namedItem("message");
    var valid = true;
    var firstInvalid = null;

    var nameVal = (name.value || "").trim();
    if (nameVal.length < 2) {
      setFieldError(name, "Podaj imię i nazwisko (co najmniej 2 znaki).");
      valid = false;
      firstInvalid = firstInvalid || name;
    } else {
      setFieldError(name, "");
    }

    var phoneDigits = digitsOf(phone.value);
    if (phoneDigits.length < 9) {
      setFieldError(phone, "Podaj numer telefonu (co najmniej 9 cyfr).");
      valid = false;
      firstInvalid = firstInvalid || phone;
    } else {
      setFieldError(phone, "");
    }

    var emailVal = (email.value || "").trim();
    if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setFieldError(email, "Podaj poprawny adres e-mail albo zostaw to pole puste.");
      valid = false;
      firstInvalid = firstInvalid || email;
    } else {
      setFieldError(email, "");
    }

    var messageVal = (message.value || "").trim();
    if (messageVal.length < 10) {
      setFieldError(message, "Opisz sprawę w co najmniej 10 znakach.");
      valid = false;
      firstInvalid = firstInvalid || message;
    } else {
      setFieldError(message, "");
    }

    if (firstInvalid) firstInvalid.focus();
    return valid;
  }

  if (form && formStatus) {
    ["name", "phone", "email", "message"].forEach(function (fieldName) {
      var field = form.elements.namedItem(fieldName);
      if (!field) return;
      field.addEventListener("input", function () {
        if (field.getAttribute("aria-invalid") === "true") {
          validate();
        }
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      formStatus.classList.add("hidden");
      formStatus.classList.remove("bg-water-50", "text-water-700", "ring-water-500/20");
      formStatus.classList.remove("bg-red-50", "text-red-800", "ring-red-600/20");

      if (!validate()) {
        formStatus.textContent = "Popraw oznaczone pola i spróbuj ponownie. Wiadomość nie została wysłana.";
        formStatus.classList.remove("hidden");
        formStatus.classList.add("bg-red-50", "text-red-800", "ring-red-600/20");
        return;
      }

      form.reset();
      ["name", "phone", "email", "message"].forEach(function (fieldName) {
        var field = form.elements.namedItem(fieldName);
        if (field) setFieldError(field, "");
      });

      formStatus.innerHTML =
        "<strong>To jest strona demonstracyjna.</strong> Formularz nie wysyła wiadomości i nie zapisuje danych. W docelowej stronie klienta zgłoszenie trafiłoby do firmy.";
      formStatus.classList.remove("hidden");
      formStatus.classList.add("bg-water-50", "text-water-700", "ring-water-500/20");
      formStatus.focus();
    });
  }
})();
