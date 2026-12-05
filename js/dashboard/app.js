(function (window) {
  var currentTab = "overview";
  var tabModules = {
    overview: function () { return window.QFlowOverviewTab; },
    queue: function () { return window.QFlowQueueTab; },
    staff: function () { return window.QFlowStaffTab; },
    settings: function () { return window.QFlowSettingsTab; }
  };

  function showToast(msg, isError) {
    var container = document.getElementById("toastContainer");
    if (!container) return;
    var el = document.createElement("div");
    el.className = "toast" + (isError ? " error" : "");
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(function () { el.remove(); }, 3500);
  }

  function setBusinessName(name) {
    var display = name || "QFlow Business";
    var sb = document.getElementById("sidebarBusinessName");
    var mb = document.getElementById("mobileBusinessName");
    if (sb) sb.textContent = display;
    if (mb) mb.textContent = display;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function switchTab(tab) {
    if (!tabModules[tab]) tab = "overview";
    var prevMod = tabModules[currentTab] && tabModules[currentTab]();
    if (prevMod && prevMod.unmount) prevMod.unmount();

    currentTab = tab;
    document.querySelectorAll(".nav-item").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tab);
    });

    var sidebar = document.getElementById("dashSidebar");
    if (sidebar) sidebar.classList.remove("open");

    var container = document.getElementById("dashContent");
    var mod = tabModules[tab] && tabModules[tab]();
    if (mod && mod.mount) mod.mount(container);
  }

  window.QFlowDashApp = {
    showToast: showToast,
    setBusinessName: setBusinessName,
    escapeHtml: escapeHtml
  };

  document.addEventListener("DOMContentLoaded", function () {
    if (!window.QFlowStorage || !window.QFlowStorage.getToken()) {
      window.location.href = "/login/";
      return;
    }

    var cachedBiz = window.QFlowStorage.getBusiness();
    if (cachedBiz && cachedBiz.name) setBusinessName(cachedBiz.name);

    document.querySelectorAll(".nav-item").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"));
      });
    });

    var menuToggle = document.getElementById("menuToggle");
    var sidebarClose = document.getElementById("sidebarClose");
    var sidebar = document.getElementById("dashSidebar");
    if (menuToggle && sidebar) menuToggle.addEventListener("click", function () { sidebar.classList.add("open"); });
    if (sidebarClose && sidebar) sidebarClose.addEventListener("click", function () { sidebar.classList.remove("open"); });

    var signOutBtn = document.getElementById("signOutBtn");
    if (signOutBtn) {
      signOutBtn.addEventListener("click", function () {
        window.QFlowStorage.clearSession();
        window.location.href = "/login/";
      });
    }

    switchTab("overview");
  });
})(window);
