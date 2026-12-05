(function (window) {
  window.QFlowStaffTab = {
    mount: function (container) {
      container.innerHTML =
        '<div class="page-header">' +
          '<div><h1>Staff</h1><p class="page-subtitle">Manage who can access and operate your queue.</p></div>' +
          '<button class="btn btn-primary" type="button" disabled>Add Staff</button>' +
        '</div>' +
        '<div class="info-banner">Staff management is coming soon. This section is a preview of the upcoming feature.</div>' +
        '<div class="card">' +
          '<h3 style="margin-bottom:12px;">Team Members</h3>' +
          '<div class="table-wrap"><table>' +
            '<thead><tr><th>Name</th><th>Role</th><th>Status</th></tr></thead>' +
            '<tbody>' +
              '<tr><td>Account Owner</td><td>Admin</td><td><span class="badge badge-completed">Active</span></td></tr>' +
            '</tbody>' +
          '</table></div>' +
        '</div>';
    },
    unmount: function () {}
  };
})(window);
