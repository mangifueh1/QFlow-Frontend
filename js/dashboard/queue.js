(function (window) {
  var pollTimer = null;
  var containerEl = null;

  function badgeClass(status) {
    return "badge badge-" + String(status || "waiting").toLowerCase();
  }

  function progressDots() {
    return '<span class="progress-dots" role="status" aria-label="Please wait"><span></span><span></span><span></span></span>';
  }

  function renderInitialState() {
    containerEl.innerHTML =
      '<div class="page-header"><div><h1>Queue Management</h1><p class="page-subtitle">Call next customers, manage active tickets, or add walk-ins.</p></div></div>' +
      '<div class="action-bar">' +
        '<button class="btn btn-primary" type="button" disabled>Call Next</button>' +
        '<button class="btn btn-secondary" type="button" disabled>' + progressDots() + '</button>' +
        '<button class="btn btn-secondary" type="button" disabled>Add Walk-in</button>' +
        '<button class="btn btn-danger" type="button" disabled>Clear Queue</button>' +
      '</div>' +
      '<div class="card" style="margin-bottom:20px;"><h3 style="margin-bottom:12px;">Active Queue</h3>' +
        '<div class="table-wrap"><table><thead><tr><th>Ticket</th><th>Name</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>' +
        '<tbody><tr><td colspan="5">' + progressDots() + '</td></tr></tbody></table></div>' +
      '</div>' +
      '<div class="card"><h3 style="margin-bottom:12px;">Recent History</h3>' +
        '<div class="table-wrap"><table><thead><tr><th>Ticket</th><th>Name</th><th>Phone</th><th>Status</th></tr></thead>' +
        '<tbody><tr><td colspan="4">' + progressDots() + '</td></tr></tbody></table></div>' +
      '</div>';
  }

  async function loadData() {
    try {
      var results = await Promise.all([
        window.QFlowDashboardApi.getQueue(),
        window.QFlowDashboardApi.getQueueHistory(10)
      ]);
      render(results[0], results[1]);
    } catch (err) {
      if (containerEl && !containerEl.dataset.loaded) {
        containerEl.querySelectorAll(".progress-dots").forEach(function (el) {
          el.className = "load-error";
          el.textContent = "Could not load: " + err.message;
        });
      }
    }
  }

  function render(queueRes, histRes) {
    if (!containerEl) return;
    containerEl.dataset.loaded = "1";
    var esc = window.QFlowDashApp.escapeHtml;

    var queue = (queueRes && queueRes.queue) || queueRes || {};
    var entries = queue.entries || queueRes.entries || [];
    var history = (histRes && (histRes.entries || histRes.history)) || [];
    var isPaused = !!queue.isPaused;

    var activeRows = entries.length
      ? entries.map(function (e) {
          return "<tr>" +
            "<td><strong>#" + esc(e.queueNumber) + "</strong></td>" +
            "<td>" + esc(e.customerName) + "</td>" +
            "<td>" + esc(e.phone || e.customerPhone || "-") + "</td>" +
            '<td><span class="' + badgeClass(e.status) + '">' + esc(e.status) + "</span></td>" +
            '<td><div class="btn-row" style="justify-content:flex-start;">' +
              '<button class="btn btn-primary btn-sm" data-action="complete" data-id="' + esc(e.id) + '">Complete</button>' +
              '<button class="btn btn-secondary btn-sm" data-action="skip" data-id="' + esc(e.id) + '">Skip</button>' +
              '<button class="btn btn-secondary btn-sm" data-action="recall" data-id="' + esc(e.id) + '">Recall</button>' +
              '<button class="btn btn-danger btn-sm" data-action="cancel" data-id="' + esc(e.id) + '">Cancel</button>' +
            "</div></td>" +
            "</tr>";
        }).join("")
      : '<tr><td colspan="5">No active customers in the queue.</td></tr>';

    var histRows = history.length
      ? history.map(function (e) {
          return "<tr>" +
            "<td><strong>#" + esc(e.queueNumber) + "</strong></td>" +
            "<td>" + esc(e.customerName) + "</td>" +
            "<td>" + esc(e.phone || e.customerPhone || "-") + "</td>" +
            '<td><span class="' + badgeClass(e.status) + '">' + esc(e.status) + "</span></td>" +
            "</tr>";
        }).join("")
      : '<tr><td colspan="4">No recent history.</td></tr>';

    containerEl.innerHTML =
      '<div class="page-header"><div><h1>Queue Management</h1><p class="page-subtitle">Call next customers, manage active tickets, or add walk-ins.</p></div></div>' +
      '<div class="action-bar">' +
        '<button class="btn btn-primary" id="callNextBtn" type="button">Call Next</button>' +
        '<button class="btn btn-secondary" id="togglePauseBtn" type="button">' + (isPaused ? "Resume Queue" : "Pause Queue") + '</button>' +
        '<button class="btn btn-secondary" id="addWalkInBtn" type="button">Add Walk-in</button>' +
        '<button class="btn btn-danger" id="clearQueueBtn" type="button">Clear Queue</button>' +
      '</div>' +
      '<div class="card" style="margin-bottom:20px;">' +
        '<h3 style="margin-bottom:12px;">Active Queue</h3>' +
        '<div class="table-wrap"><table><thead><tr><th>Ticket</th><th>Name</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
        activeRows +
        '</tbody></table></div>' +
      '</div>' +
      '<div class="card">' +
        '<h3 style="margin-bottom:12px;">Recent History</h3>' +
        '<div class="table-wrap"><table><thead><tr><th>Ticket</th><th>Name</th><th>Phone</th><th>Status</th></tr></thead><tbody>' +
        histRows +
        '</tbody></table></div>' +
      '</div>' +
      '<dialog class="dash-dialog" id="walkInDialog">' +
        '<h3 style="margin-bottom:12px;">Add Walk-in Customer</h3>' +
        '<form id="walkInForm" class="form-grid">' +
          '<div class="field"><label for="walkInName">Customer Name</label><input id="walkInName" required maxlength="120" /></div>' +
          '<div class="field"><label for="walkInPhone">Phone (optional)</label><input id="walkInPhone" placeholder="+237 6XX XX XX XX" /></div>' +
          '<div class="btn-row" style="justify-content:flex-end;">' +
            '<button class="btn btn-secondary" type="button" id="cancelWalkInBtn">Cancel</button>' +
            '<button class="btn btn-primary" type="submit">Add to Queue</button>' +
          '</div>' +
        '</form>' +
      '</dialog>';

    bindEvents(isPaused);
  }

  function bindEvents(isPaused) {
    var callNextBtn = document.getElementById("callNextBtn");
    if (callNextBtn) {
      callNextBtn.addEventListener("click", async function () {
        callNextBtn.disabled = true;
        try {
          await window.QFlowDashboardApi.callNext();
          window.QFlowDashApp.showToast("Called next customer.");
          await loadData();
        } catch (err) {
          window.QFlowDashApp.showToast(err.message, true);
        } finally {
          callNextBtn.disabled = false;
        }
      });
    }

    var togglePauseBtn = document.getElementById("togglePauseBtn");
    if (togglePauseBtn) {
      togglePauseBtn.addEventListener("click", async function () {
        togglePauseBtn.disabled = true;
        try {
          if (isPaused) {
            await window.QFlowDashboardApi.resumeQueue();
            window.QFlowDashApp.showToast("Queue resumed.");
          } else {
            await window.QFlowDashboardApi.pauseQueue();
            window.QFlowDashApp.showToast("Queue paused.");
          }
          await loadData();
        } catch (err) {
          window.QFlowDashApp.showToast(err.message, true);
        } finally {
          togglePauseBtn.disabled = false;
        }
      });
    }

    var clearQueueBtn = document.getElementById("clearQueueBtn");
    if (clearQueueBtn) {
      clearQueueBtn.addEventListener("click", async function () {
        if (!window.confirm("Clear all active entries from the queue? This cannot be undone.")) return;
        clearQueueBtn.disabled = true;
        try {
          await window.QFlowDashboardApi.clearQueue();
          window.QFlowDashApp.showToast("Queue cleared.");
          await loadData();
        } catch (err) {
          window.QFlowDashApp.showToast(err.message, true);
        } finally {
          clearQueueBtn.disabled = false;
        }
      });
    }

    var walkInDialog = document.getElementById("walkInDialog");
    var addWalkInBtn = document.getElementById("addWalkInBtn");
    var cancelWalkInBtn = document.getElementById("cancelWalkInBtn");
    var walkInForm = document.getElementById("walkInForm");
    if (addWalkInBtn && walkInDialog) addWalkInBtn.addEventListener("click", function () { walkInDialog.showModal(); });
    if (cancelWalkInBtn && walkInDialog) cancelWalkInBtn.addEventListener("click", function () { walkInDialog.close(); });
    if (walkInForm && walkInDialog) {
      walkInForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        var name = document.getElementById("walkInName").value.trim();
        var phone = document.getElementById("walkInPhone").value.trim();
        if (!name) return;
        try {
          await window.QFlowDashboardApi.addWalkIn({ customerName: name, phone: phone || undefined });
          walkInDialog.close();
          window.QFlowDashApp.showToast("Walk-in added.");
          await loadData();
        } catch (err) {
          window.QFlowDashApp.showToast(err.message, true);
        }
      });
    }

    containerEl.querySelectorAll("button[data-action]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var action = btn.getAttribute("data-action");
        var id = btn.getAttribute("data-id");
        btn.disabled = true;
        try {
          if (action === "complete") await window.QFlowDashboardApi.completeEntry(id);
          else if (action === "skip") await window.QFlowDashboardApi.skipEntry(id);
          else if (action === "recall") await window.QFlowDashboardApi.recallEntry(id);
          else if (action === "cancel") await window.QFlowDashboardApi.cancelEntry(id);
          window.QFlowDashApp.showToast("Entry updated (" + action + ").");
          await loadData();
        } catch (err) {
          window.QFlowDashApp.showToast(err.message, true);
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  window.QFlowQueueTab = {
    mount: function (container) {
      containerEl = container;
      delete containerEl.dataset.loaded;
      renderInitialState();
      loadData();
      pollTimer = setInterval(loadData, 5000);
    },
    unmount: function () {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      containerEl = null;
    }
  };
})(window);
