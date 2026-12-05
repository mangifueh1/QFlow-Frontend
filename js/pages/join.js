(function () {
  var TICKET_STORAGE_KEY = "qflow_active_ticket_id";
  var params = new URLSearchParams(window.location.search);
  var qrCode = params.get("code") || params.get("q") || "";
  var businessIdParam = params.get("businessId") || params.get("b") || "";

  var state = {
    businessId: businessIdParam,
    businessName: "QFlow",
    scanSessionToken: params.get("scanSessionToken") || "",
    ticketId: "",
    pollTimer: null
  };

  var joinView = document.getElementById("joinView");
  var ticketView = document.getElementById("ticketView");
  var joinTitle = document.getElementById("joinTitle");
  var queueStatusText = document.getElementById("queueStatusText");
  var joinForm = document.getElementById("joinForm");
  var nameInput = document.getElementById("customerName");
  var phoneInput = document.getElementById("customerPhone");
  var nameError = document.getElementById("nameError");
  var phoneError = document.getElementById("phoneError");
  var channelError = document.getElementById("channelError");
  var submitBtn = joinForm ? joinForm.querySelector("button[type='submit']") : null;

  var confirmDialog = document.getElementById("confirmDialog");
  var confirmForm = document.getElementById("confirmForm");
  var confirmedNumber = document.getElementById("confirmedNumber");
  var closeDialogBtn = document.getElementById("closeDialog");
  var editNumberBtn = document.getElementById("editNumber");

  var leaveDialog = document.getElementById("leaveDialog");
  var leaveForm = document.getElementById("leaveForm");
  var leaveQueueBtn = document.getElementById("leaveQueue");
  var stayInQueueBtn = document.getElementById("stayInQueue");

  function formatOrdinal(n) {
    if (n === null || n === undefined) return "--";
    var s = ["th", "st", "nd", "rd"], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  function normalizePhone(raw) {
    var digits = (raw || "").replace(/\D/g, "");
    if (digits.startsWith("237") && digits.length >= 12) return "+" + digits;
    if (digits.length === 9) return "+237" + digits;
    if (raw.trim().startsWith("+")) return raw.trim();
    return "+237" + digits;
  }

  function setStatusPill(text, isOpen) {
    if (queueStatusText) queueStatusText.textContent = text;
    var dot = document.querySelector("#queueStatusPill .service-dot");
    if (dot) dot.style.background = isOpen ? "#17b26a" : "#b83a3a";
  }

  function renderTicket(ticket, extra) {
    extra = extra || {};
    joinView.hidden = true;
    ticketView.hidden = false;

    var bizName = (ticket.business && ticket.business.name) || state.businessName || "QFlow";
    document.getElementById("ticketTitle").textContent = bizName;
    document.title = "Ticket #" + ticket.queueNumber + " | " + bizName;

    var statusEl = document.querySelector(".ticket-status");
    if (statusEl) {
      var st = (ticket.status || "waiting").toUpperCase();
      statusEl.innerHTML = "<span></span> " + st.charAt(0) + st.slice(1).toLowerCase();
    }

    document.getElementById("ticketNumber").textContent = "#" + ticket.queueNumber;
    document.getElementById("queuePosition").textContent = ticket.position ? formatOrdinal(ticket.position) : "--";
    document.getElementById("waitTime").textContent =
      ticket.estimatedWaitMinutes !== null && ticket.estimatedWaitMinutes !== undefined
        ? ticket.estimatedWaitMinutes + " min"
        : "--";

    var cName = ticket.customerName || extra.customerName || "Guest";
    document.getElementById("personInitial").textContent = cName.charAt(0).toUpperCase();
    document.getElementById("ticketName").textContent = cName;
    document.getElementById("ticketPhone").textContent = extra.phone || "";
    if (extra.channel) {
      document.getElementById("ticketChannel").textContent = extra.channel.toUpperCase();
    }
    if (ticket.serviceDate) {
      document.getElementById("ticketServiceDate").textContent = "Service date: " + ticket.serviceDate;
    }
  }

  function startTicketPolling(ticketId) {
    stopTicketPolling();
    state.pollTimer = setInterval(async function () {
      try {
        var res = await window.QFlowApi.get("/public/tickets/" + encodeURIComponent(ticketId) + "/status", { auth: false });
        document.getElementById("queuePosition").textContent = res.position ? formatOrdinal(res.position) : "--";
        document.getElementById("waitTime").textContent =
          res.estimatedWaitMinutes !== null && res.estimatedWaitMinutes !== undefined
            ? res.estimatedWaitMinutes + " min"
            : "--";
        var statusEl = document.querySelector(".ticket-status");
        if (statusEl && res.status) {
          var st = res.status.toUpperCase();
          statusEl.innerHTML = "<span></span> " + st.charAt(0) + st.slice(1).toLowerCase();
        }
        if (res.status === "completed" || res.status === "cancelled" || res.status === "skipped") {
          stopTicketPolling();
          localStorage.removeItem(TICKET_STORAGE_KEY);
        }
      } catch (_) {}
    }, 8000);
  }

  function stopTicketPolling() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  async function init() {
    // 1. Check for existing active ticket
    var savedTicketId = "";
    try { savedTicketId = localStorage.getItem(TICKET_STORAGE_KEY) || ""; } catch (_) {}
    if (savedTicketId) {
      try {
        var tRes = await window.QFlowApi.get("/public/tickets/" + encodeURIComponent(savedTicketId), { auth: false });
        if (tRes && tRes.ticket && (tRes.ticket.status === "waiting" || tRes.ticket.status === "notified" || tRes.ticket.status === "called")) {
          state.ticketId = tRes.ticket.id;
          renderTicket(tRes.ticket);
          startTicketPolling(tRes.ticket.id);
          return;
        } else {
          localStorage.removeItem(TICKET_STORAGE_KEY);
        }
      } catch (_) {
        localStorage.removeItem(TICKET_STORAGE_KEY);
      }
    }

    // 2. Load business via QR code or businessId
    if (qrCode) {
      try {
        var qrRes = await window.QFlowApi.get("/public/qr/" + encodeURIComponent(qrCode), { auth: false });
        state.businessId = qrRes.business.id;
        state.businessName = qrRes.business.name;
        joinTitle.textContent = state.businessName;
        document.title = "Join Queue | " + state.businessName;
        setStatusPill(qrRes.business.isAcceptingCustomers ? "Queue Open" : "Queue Paused", qrRes.business.isAcceptingCustomers);
        if (!qrRes.business.isAcceptingCustomers && submitBtn) submitBtn.disabled = true;

        var scanRes = await window.QFlowApi.post("/public/qr/" + encodeURIComponent(qrCode) + "/scan", {}, { auth: false });
        state.scanSessionToken = scanRes.scanSessionToken;
      } catch (err) {
        joinTitle.textContent = "Queue Unavailable";
        setStatusPill(err.message || "Invalid QR code", false);
        if (submitBtn) submitBtn.disabled = true;
      }
    } else if (state.businessId) {
      try {
        var qRes = await window.QFlowApi.get("/public/queue/" + encodeURIComponent(state.businessId), { auth: false });
        state.businessName = qRes.business.name;
        joinTitle.textContent = state.businessName;
        document.title = "Join Queue | " + state.businessName;
        var open = qRes.queue.isAcceptingCustomers;
        setStatusPill(open ? "Queue Open (" + qRes.queue.activeCount + " waiting)" : "Queue Paused", open);
        if (!open && submitBtn) submitBtn.disabled = true;
      } catch (err) {
        joinTitle.textContent = "Queue Unavailable";
        setStatusPill(err.message || "Queue not found", false);
        if (submitBtn) submitBtn.disabled = true;
      }
    } else {
      joinTitle.textContent = "Scan a Business QR Code";
      setStatusPill("No business selected", false);
      if (submitBtn) submitBtn.disabled = true;
    }
  }

  if (joinForm) {
    joinForm.addEventListener("submit", function (e) {
      e.preventDefault();
      nameError.textContent = "";
      phoneError.textContent = "";
      channelError.textContent = "";

      var name = nameInput.value.trim();
      var phoneRaw = phoneInput.value.trim();
      var valid = true;

      if (!name) {
        nameError.textContent = "Please enter your name.";
        valid = false;
      }
      if (!phoneRaw || phoneRaw.replace(/\D/g, "").length < 8) {
        phoneError.textContent = "Please enter a valid phone number.";
        valid = false;
      }
      if (!state.businessId) {
        channelError.textContent = "No business queue selected. Please scan a valid QR code.";
        valid = false;
      }
      if (!valid) return;

      confirmedNumber.textContent = normalizePhone(phoneRaw);
      if (confirmDialog && confirmDialog.showModal) confirmDialog.showModal();
    });
  }

  if (closeDialogBtn) closeDialogBtn.addEventListener("click", function () { confirmDialog.close(); });
  if (editNumberBtn) editNumberBtn.addEventListener("click", function () { confirmDialog.close(); phoneInput.focus(); });

  if (confirmForm) {
    confirmForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      var confirmBtn = document.getElementById("confirmJoin");
      confirmBtn.disabled = true;
      confirmBtn.textContent = "Joining...";

      var name = nameInput.value.trim();
      var phone = normalizePhone(phoneInput.value.trim());
      var channelEl = document.querySelector("input[name='notificationChannel']:checked");
      var channel = channelEl ? channelEl.value : "sms";

      try {
        var res = await window.QFlowApi.post("/public/queue/" + encodeURIComponent(state.businessId) + "/join", {
          name: name,
          phone: phone,
          notificationChannel: channel,
          scanSessionToken: state.scanSessionToken
        }, { auth: false });

        confirmDialog.close();
        state.ticketId = res.ticket.id;
        try { localStorage.setItem(TICKET_STORAGE_KEY, res.ticket.id); } catch (_) {}
        renderTicket(res.ticket, { customerName: name, phone: phone, channel: channel });
        startTicketPolling(res.ticket.id);
      } catch (err) {
        confirmDialog.close();
        channelError.textContent = err.message || "Could not join queue. Please try again.";
      } finally {
        confirmBtn.disabled = false;
        confirmBtn.textContent = "Yes, confirm & join";
      }
    });
  }

  if (leaveQueueBtn) {
    leaveQueueBtn.addEventListener("click", function () {
      if (leaveDialog && leaveDialog.showModal) leaveDialog.showModal();
    });
  }
  if (stayInQueueBtn) {
    stayInQueueBtn.addEventListener("click", function () { leaveDialog.close(); });
  }
  if (leaveForm) {
    leaveForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!state.ticketId) return;
      try {
        await window.QFlowApi.post("/public/tickets/" + encodeURIComponent(state.ticketId) + "/cancel", {}, { auth: false });
        stopTicketPolling();
        try { localStorage.removeItem(TICKET_STORAGE_KEY); } catch (_) {}
        leaveDialog.close();
        ticketView.hidden = true;
        joinView.hidden = false;
        joinForm.reset();
      } catch (err) {
        leaveDialog.close();
        alert(err.message || "Could not cancel ticket.");
      }
    });
  }

  init();
})();
