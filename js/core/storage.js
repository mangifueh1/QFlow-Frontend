(function (window) {
  function keys() {
    return window.QFLOW_URLS || {
      tokenKey: "qflow_auth_token",
      businessKey: "qflow_business_info",
      userKey: "qflow_user_info",
      planKey: "qflow_selected_plan"
    };
  }

  window.QFlowStorage = {
    getToken: function () {
      try { return localStorage.getItem(keys().tokenKey) || ""; } catch (_) { return ""; }
    },
    setToken: function (token) {
      try { localStorage.setItem(keys().tokenKey, token); } catch (_) {}
    },
    getBusiness: function () {
      try {
        var raw = localStorage.getItem(keys().businessKey);
        return raw ? JSON.parse(raw) : null;
      } catch (_) { return null; }
    },
    setBusiness: function (biz) {
      try { localStorage.setItem(keys().businessKey, JSON.stringify(biz)); } catch (_) {}
    },
    getUser: function () {
      try {
        var raw = localStorage.getItem(keys().userKey);
        return raw ? JSON.parse(raw) : null;
      } catch (_) { return null; }
    },
    setUser: function (user) {
      try { localStorage.setItem(keys().userKey, JSON.stringify(user)); } catch (_) {}
    },
    clearSession: function () {
      try {
        var k = keys();
        localStorage.removeItem(k.tokenKey);
        localStorage.removeItem(k.businessKey);
        localStorage.removeItem(k.userKey);
      } catch (_) {}
    }
  };
})(window);
