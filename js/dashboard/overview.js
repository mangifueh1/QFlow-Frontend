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
      '<div class="page-header"><div><h1>Overview</h1><p class="page-subtitle">Live snapshot of your queue and business QR code.</p></div></div>' +
      '<div class="kpi-grid">' +
        '<div class="card"><div class="kpi-label">Waiting in Queue</div><div class="kpi-value">' + progressDots() + '</div></div>' +
        '<div class="card"><div class="kpi-label">Currently Serving</div><div class="kpi-value" style="font-size:1.2rem">' + progressDots() + '</div></div>' +
        '<div class="card"><div class="kpi-label">Queue Status</div><div class="kpi-value" style="font-size:1.2rem">' + progressDots() + '</div></div>' +
        '<div class="card"><div class="kpi-label">Plan &amp; Subscription</div><div class="kpi-value" style="font-size:1.15rem">' + progressDots() + '</div></div>' +
      '</div>' +
      '<div class="overview-grid">' +
        '<div class="card qr-box"><h3>Business QR Code</h3>' + progressDots() + '</div>' +
        '<div class="card"><h3 style="margin-bottom:12px;">Recent Customers</h3>' +
          '<div class="table-wrap"><table><thead><tr><th>Ticket</th><th>Name</th><th>Phone</th><th>Status</th></tr></thead>' +
          '<tbody><tr><td colspan="4">' + progressDots() + '</td></tr></tbody></table></div>' +
        '</div>' +
      '</div>';
  }

  async function loadData() {
    try {
      var results = await Promise.all([
        window.QFlowDashboardApi.getBusiness(),
        window.QFlowDashboardApi.getQr(),
        window.QFlowDashboardApi.getQueue(),
        window.QFlowDashboardApi.getQueueHistory(10)
      ]);
      render(results[0], results[1], results[2], results[3]);
    } catch (err) {
      if (containerEl && !containerEl.dataset.loaded) {
        containerEl.querySelectorAll(".progress-dots").forEach(function (el) {
          el.className = "load-error";
          el.textContent = "Could not load: " + err.message;
        });
      }
    }
  }

  function render(bizRes, qrRes, queueRes, histRes) {
    if (!containerEl) return;
    containerEl.dataset.loaded = "1";
    var esc = window.QFlowDashApp.escapeHtml;

    var biz = (bizRes && bizRes.business) || bizRes || {};
    if (biz.name) {
      window.QFlowDashApp.setBusinessName(biz.name);
      window.QFlowStorage.setBusiness(biz);
    }

    var queue = (queueRes && queueRes.queue) || queueRes || {};
    var entries = queue.entries || queueRes.entries || [];
    var history = (histRes && (histRes.entries || histRes.history)) || [];

    var waitingCount = entries.filter(function (e) { return String(e.status).toUpperCase() === "WAITING"; }).length;
    var serving = entries.find(function (e) {
      var s = String(e.status).toUpperCase();
      return s === "CALLED" || s === "NOTIFIED";
    });
    var servingText = serving ? (esc(serving.customerName) + " (#" + esc(serving.queueNumber) + ")") : "None";
    var isAccepting = biz.isAcceptingCustomers !== false && !queue.isPaused;
    var planText = (biz.plan || "STARTER") + " • " + (biz.subscriptionStatus || "TRIAL");

    var qr = (qrRes && (qrRes.qrCode || qrRes.qr)) || qrRes || {};
    var qrUrl = qr.code
      ? (window.location.origin + "/join/?code=" + encodeURIComponent(qr.code))
      : (qr.url || (window.location.origin + "/join/"));
    var qrImgSrc = qr.imageDataUrl || ("https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=" + encodeURIComponent(qrUrl));

    var combined = entries.concat(history).sort(function (a, b) {
      if (a.joinedAt && b.joinedAt) return new Date(b.joinedAt) - new Date(a.joinedAt);
      return (b.queueNumber || 0) - (a.queueNumber || 0);
    }).slice(0, 10);

    var rowsHtml = combined.length
      ? combined.map(function (e) {
          return "<tr>" +
            "<td><strong>#" + esc(e.queueNumber) + "</strong></td>" +
            "<td>" + esc(e.customerName) + "</td>" +
            "<td>" + esc(e.phone || e.customerPhone || "-") + "</td>" +
            '<td><span class="' + badgeClass(e.status) + '">' + esc(e.status) + "</span></td>" +
            "</tr>";
        }).join("")
      : '<tr><td colspan="4">No recent customers yet.</td></tr>';

    containerEl.innerHTML =
      '<div class="page-header"><div><h1>Overview</h1><p class="page-subtitle">Live snapshot of your queue and business QR code.</p></div></div>' +
      '<div class="kpi-grid">' +
        '<div class="card"><div class="kpi-label">Waiting in Queue</div><div class="kpi-value">' + waitingCount + '</div></div>' +
        '<div class="card"><div class="kpi-label">Currently Serving</div><div class="kpi-value" style="font-size:1.2rem">' + servingText + '</div></div>' +
        '<div class="card"><div class="kpi-label">Queue Status</div><div class="kpi-value" style="font-size:1.2rem">' + (isAccepting ? "Accepting Customers" : "Paused") + '</div></div>' +
        '<div class="card"><div class="kpi-label">Plan &amp; Subscription</div><div class="kpi-value" style="font-size:1.15rem">' + esc(planText) + '</div></div>' +
      '</div>' +
      '<div class="overview-grid">' +
        '<div class="card qr-box">' +
          '<h3>Business QR Code</h3>' +
          '<img class="qr-img" id="overviewQrImg" src="' + esc(qrImgSrc) + '" alt="Business Queue QR Code" />' +
          '<div class="qr-url">' + esc(qrUrl) + '</div>' +
          '<div class="btn-row">' +
            '<button class="btn btn-primary btn-sm" id="copyQrLinkBtn" type="button">Copy Link</button>' +
            '<button class="btn btn-secondary btn-sm" id="downloadQrBtn" type="button">Download QR</button>' +
            '<a class="btn btn-secondary btn-sm" href="' + esc(qrUrl) + '" target="_blank" rel="noopener">Open Join Page</a>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<h3 style="margin-bottom:12px;">Recent Customers</h3>' +
          '<div class="table-wrap"><table><thead><tr><th>Ticket</th><th>Name</th><th>Phone</th><th>Status</th></tr></thead><tbody>' +
          rowsHtml +
          '</tbody></table></div>' +
        '</div>' +
      '</div>';

    var copyBtn = document.getElementById("copyQrLinkBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        navigator.clipboard.writeText(qrUrl).then(function () {
          window.QFlowDashApp.showToast("Join link copied to clipboard.");
        }).catch(function () {
          window.QFlowDashApp.showToast("Could not copy link.", true);
        });
      });
    }

    var dlBtn = document.getElementById("downloadQrBtn");
    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        var a = document.createElement("a");
        a.href = qrImgSrc;
        a.download = "qflow-qr.png";
        a.target = "_blank";
        a.click();
      });
    }
  }

  window.QFlowOverviewTab = {
    mount: function (container) {
      containerEl = container;
      delete containerEl.dataset.loaded;
      renderInitialState();
      loadData();
      pollTimer = setInterval(loadData, 8000);
    },
    unmount: function () {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      containerEl = null;
    }
  };
})(window);
