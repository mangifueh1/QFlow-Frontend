(function (window) {
  async function request(path, options) {
    options = options || {};
    var baseUrl = (window.QFLOW_URLS && window.QFLOW_URLS.apiBaseUrl) || "http://localhost:3000/api/v1";
    var token = window.QFlowStorage ? window.QFlowStorage.getToken() : "";

    var headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (token && options.auth !== false) {
      headers["Authorization"] = "Bearer " + token;
    }

    var res = await fetch(baseUrl + path, Object.assign({}, options, { headers: headers }));

    if (res.status === 401 && options.auth !== false) {
      if (window.QFlowStorage) window.QFlowStorage.clearSession();
      window.location.href = "/login/";
      throw new Error("Session expired. Redirecting to login.");
    }

    var data = null;
    try { data = await res.json(); } catch (_) {}

    if (!res.ok) {
      var msg = (data && (data.error || data.message || (data.details && data.details[0] && data.details[0].message))) || ("Request failed (" + res.status + ")");
      var err = new Error(msg);
      err.status = res.status;
      err.data = data;
      throw err;
    }

    return data;
  }

  window.QFlowApi = {
    get: function (path, opts) { return request(path, Object.assign({ method: "GET" }, opts)); },
    post: function (path, body, opts) { return request(path, Object.assign({ method: "POST", body: body !== undefined ? JSON.stringify(body) : undefined }, opts)); },
    patch: function (path, body, opts) { return request(path, Object.assign({ method: "PATCH", body: body !== undefined ? JSON.stringify(body) : undefined }, opts)); }
  };
})(window);
