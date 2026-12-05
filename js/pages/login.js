(function() {
        const form = document.getElementById("loginForm");
        const emailInput = document.getElementById("email");
        const passwordInput = document.getElementById("password");
        const toggleBtn = document.getElementById("togglePasswordBtn");
        const submitBtn = document.getElementById("submitBtn");
        const statusBox = document.getElementById("statusMessage");
        const rememberMe = document.getElementById("rememberMe");

        // Remembered email check
        try {
          const savedEmail = localStorage.getItem("qflow_remembered_email");
          if (savedEmail) {
            emailInput.value = savedEmail;
            rememberMe.checked = true;
          }
        } catch (_) {}

        toggleBtn.addEventListener("click", function() {
          const isPassword = passwordInput.type === "password";
          passwordInput.type = isPassword ? "text" : "password";
          toggleBtn.textContent = isPassword ? "Hide" : "Show";
        });

        function showStatus(message, isError) {
          statusBox.textContent = message;
          statusBox.className = "form-status " + (isError ? "status-error" : "status-success");
        }

        form.addEventListener("submit", async function(event) {
          event.preventDefault();

          const email = emailInput.value.trim().toLowerCase();
          const password = passwordInput.value;

          if (!email || !password) {
            showStatus("Please enter both your business email and password.", true);
            return;
          }

          submitBtn.disabled = true;
          submitBtn.innerHTML = 'Signing in... <span aria-hidden="true">→</span>';

          try {
            const response = await fetch(window.QFLOW_URLS.apiBaseUrl + "/auth/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: email, password: password })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
              const errorMessage = data.error || (data.details ? data.details[0]?.message : null) || "Invalid email or password.";
              showStatus(errorMessage, true);
              submitBtn.disabled = false;
              submitBtn.innerHTML = 'Log in to Dashboard <span aria-hidden="true">→</span>';
              return;
            }

            // Save auth session info
            try {
              localStorage.setItem(window.QFLOW_URLS.tokenKey, data.token);
              localStorage.setItem(window.QFLOW_URLS.businessKey, JSON.stringify(data.business));
              localStorage.setItem(window.QFLOW_URLS.userKey, JSON.stringify(data.user));

              if (rememberMe.checked) {
                localStorage.setItem("qflow_remembered_email", email);
              } else {
                localStorage.removeItem("qflow_remembered_email");
              }
            } catch (_) {}

            showStatus("Login successful! Redirecting to dashboard...", false);

            // Redirect to Flutter Web Dashboard with context
            const redirectUrl = new URL(window.QFLOW_URLS.dashboardUrl, window.location.origin);
            if (data.business && data.business.id) {
              redirectUrl.searchParams.set("businessId", data.business.id);
            }
            if (data.token) {
              redirectUrl.searchParams.set("token", data.token);
            }

            setTimeout(function() {
              window.location.href = redirectUrl.toString();
            }, 600);

          } catch (err) {
            showStatus("Could not connect to the server. Please check your connection and try again.", true);
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Log in to Dashboard <span aria-hidden="true">→</span>';
          }
        });
      })();