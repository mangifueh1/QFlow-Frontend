(function (window) {
  var containerEl = null;

  function progressDots() {
    return '<span class="progress-dots" role="status" aria-label="Please wait"><span></span><span></span><span></span></span>';
  }

  function renderInitialState() {
    containerEl.innerHTML =
      '<div class="page-header"><div><h1>Settings</h1><p class="page-subtitle">Update your business profile and queue configuration.</p></div></div>' +
      '<div class="card" style="margin-bottom:20px;"><h3 style="margin-bottom:14px;">Business Profile</h3><div class="form-grid">' +
        '<div class="field"><label>Business Name</label>' + progressDots() + '</div>' +
        '<div class="field"><label>Phone</label>' + progressDots() + '</div>' +
        '<div class="field"><label>Timezone</label>' + progressDots() + '</div>' +
        '<div class="field"><label>Accepting Customers</label>' + progressDots() + '</div>' +
      '</div></div>' +
      '<div class="card"><h3 style="margin-bottom:14px;">Queue Settings</h3><div class="form-grid">' +
        '<div class="field"><label>Max Queue Capacity</label>' + progressDots() + '</div>' +
        '<div class="field"><label>Estimated Service Time (minutes)</label>' + progressDots() + '</div>' +
        '<div class="field"><label>Allow Customer Cancellation</label>' + progressDots() + '</div>' +
      '</div></div>';
  }

  async function loadData() {
    try {
      var results = await Promise.all([
        window.QFlowDashboardApi.getBusiness(),
        window.QFlowDashboardApi.getQueueSettings()
      ]);
      render(results[0], results[1]);
    } catch (err) {
      if (containerEl) {
        containerEl.querySelectorAll(".progress-dots").forEach(function (el) {
          el.className = "load-error";
          el.textContent = "Could not load: " + err.message;
        });
      }
    }
  }

  function render(bizRes, qSetRes) {
    if (!containerEl) return;
    var esc = window.QFlowDashApp.escapeHtml;
    var biz = (bizRes && bizRes.business) || bizRes || {};
    var qs = (qSetRes && (qSetRes.settings || qSetRes.queue)) || qSetRes || {};

    containerEl.innerHTML =
      '<div class="page-header"><div><h1>Settings</h1><p class="page-subtitle">Update your business profile and queue configuration.</p></div></div>' +
      '<div class="card" style="margin-bottom:20px;">' +
        '<h3 style="margin-bottom:14px;">Business Profile</h3>' +
        '<form id="bizProfileForm" class="form-grid">' +
          '<div class="field"><label for="bizName">Business Name</label><input id="bizName" value="' + esc(biz.name || "") + '" required /></div>' +
          '<div class="field"><label for="bizPhone">Phone</label><input id="bizPhone" value="' + esc(biz.phone || "") + '" /></div>' +
          '<div class="field"><label for="bizTimezone">Timezone</label><input id="bizTimezone" value="' + esc(biz.timezone || "Africa/Douala") + '" /></div>' +
          '<div class="field"><label><input type="checkbox" id="bizAccepting" ' + (biz.isAcceptingCustomers !== false ? "checked" : "") + ' style="width:auto;margin-right:8px;" />Accepting Customers</label></div>' +
          '<div><button class="btn btn-primary" type="submit">Save Business Profile</button></div>' +
        '</form>' +
      '</div>' +
      '<div class="card">' +
        '<h3 style="margin-bottom:14px;">Queue Settings</h3>' +
        '<form id="queueSettingsForm" class="form-grid">' +
          '<div class="field"><label for="maxCapacity">Max Queue Capacity</label><input id="maxCapacity" type="number" min="1" value="' + esc(qs.maxCapacity || 50) + '" /></div>' +
          '<div class="field"><label for="estServiceMin">Estimated Service Time (minutes)</label><input id="estServiceMin" type="number" min="1" value="' + esc(qs.estimatedServiceMinutes || 15) + '" /></div>' +
          '<div class="field"><label><input type="checkbox" id="allowCancel" ' + (qs.allowCustomerCancellation !== false ? "checked" : "") + ' style="width:auto;margin-right:8px;" />Allow Customer Cancellation</label></div>' +
          '<div><button class="btn btn-primary" type="submit">Save Queue Settings</button></div>' +
        '</form>' +
      '</div>';

    var bizForm = document.getElementById("bizProfileForm");
    if (bizForm) {
      bizForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        var name = document.getElementById("bizName").value.trim();
        var phone = document.getElementById("bizPhone").value.trim();
        var timezone = document.getElementById("bizTimezone").value.trim();
        var accepting = document.getElementById("bizAccepting").checked;
        try {
          await window.QFlowDashboardApi.updateBusiness({ name: name, phone: phone || undefined, timezone: timezone || undefined });
          await window.QFlowDashboardApi.updateBusinessSettings({ isAcceptingCustomers: accepting });
          window.QFlowDashApp.setBusinessName(name);
          window.QFlowDashApp.showToast("Business profile saved.");
        } catch (err) {
          window.QFlowDashApp.showToast(err.message, true);
        }
      });
    }

    var qForm = document.getElementById("queueSettingsForm");
    if (qForm) {
      qForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        var maxCapacity = parseInt(document.getElementById("maxCapacity").value, 10);
        var estimatedServiceMinutes = parseInt(document.getElementById("estServiceMin").value, 10);
        var allowCustomerCancellation = document.getElementById("allowCancel").checked;
        try {
          await window.QFlowDashboardApi.updateQueueSettings({
            maxCapacity: maxCapacity,
            estimatedServiceMinutes: estimatedServiceMinutes,
            allowCustomerCancellation: allowCustomerCancellation
          });
          window.QFlowDashApp.showToast("Queue settings saved.");
        } catch (err) {
          window.QFlowDashApp.showToast(err.message, true);
        }
      });
    }
  }

  window.QFlowSettingsTab = {
    mount: function (container) {
      containerEl = container;
      renderInitialState();
      loadData();
    },
    unmount: function () { containerEl = null; }
  };
})(window);
