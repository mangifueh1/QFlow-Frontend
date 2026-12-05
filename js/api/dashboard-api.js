(function (window) {
  var api = function () { return window.QFlowApi; };

  window.QFlowDashboardApi = {
    getBusiness: function () { return api().get("/businesses/me"); },
    updateBusiness: function (payload) { return api().patch("/businesses/me", payload); },
    updateBusinessSettings: function (payload) { return api().patch("/businesses/me/settings", payload); },
    getQr: function () { return api().get("/qr/me"); },
    getQueue: function () { return api().get("/queue"); },
    getQueueHistory: function (limit) { return api().get("/queue/history?limit=" + (limit || 10)); },
    callNext: function () { return api().post("/queue/next"); },
    pauseQueue: function () { return api().post("/queue/pause"); },
    resumeQueue: function () { return api().post("/queue/resume"); },
    clearQueue: function () { return api().post("/queue/clear"); },
    addWalkIn: function (payload) { return api().post("/queue/entries", payload); },
    completeEntry: function (id) { return api().post("/queue/entries/" + encodeURIComponent(id) + "/complete"); },
    skipEntry: function (id) { return api().post("/queue/entries/" + encodeURIComponent(id) + "/skip"); },
    recallEntry: function (id) { return api().post("/queue/entries/" + encodeURIComponent(id) + "/recall"); },
    cancelEntry: function (id) { return api().post("/queue/entries/" + encodeURIComponent(id) + "/cancel"); },
    getQueueSettings: function () { return api().get("/queue/settings"); },
    updateQueueSettings: function (payload) { return api().patch("/queue/settings", payload); }
  };
})(window);
