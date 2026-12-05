(function() {
        const form = document.getElementById("signupForm");
        const businessNameInput = document.getElementById("businessName");
        const emailInput = document.getElementById("email");
        const phoneInput = document.getElementById("phone");
        const passwordInput = document.getElementById("password");
        const confirmPasswordInput = document.getElementById("confirmPassword");
        const togglePasswordBtn = document.getElementById("togglePasswordBtn");
        const toggleConfirmBtn = document.getElementById("toggleConfirmBtn");
        const submitBtn = document.getElementById("submitBtn");
        const statusBox = document.getElementById("statusMessage");
        const planOptions = document.querySelectorAll(".plan-option");

        // Pre-select plan from URL query (?plan=starter / professional / enterprise)
        const params = new URLSearchParams(window.location.search);
        const requestedPlan = (params.get("plan") || "professional").toLowerCase();

        planOptions.forEach(function(option) {
          const radio = option.querySelector("input[type='radio']");
          if (radio && radio.value === requestedPlan) {
            radio.checked = true;
            option.classList.add("selected");
          } else {
            option.classList.remove("selected");
          }

          option.addEventListener("click", function() {
            planOptions.forEach(function(opt) { opt.classList.remove("selected"); });
            option.classList.add("selected");
            if (radio) radio.checked = true;
          });
        });

        // Toggle passwords
        togglePasswordBtn.addEventListener("click", function() {
          const isPass = passwordInput.type === "password";
          passwordInput.type = isPass ? "text" : "password";
          togglePasswordBtn.textContent = isPass ? "Hide" : "Show";
        });

        toggleConfirmBtn.addEventListener("click", function() {
          const isPass = confirmPasswordInput.type === "password";
          confirmPasswordInput.type = isPass ? "text" : "password";
          toggleConfirmBtn.textContent = isPass ? "Hide" : "Show";
        });

        function showStatus(message, isError) {
          statusBox.textContent = message;
          statusBox.className = "form-status " + (isError ? "status-error" : "status-success");
        }

        form.addEventListener("submit", async function(event) {
          event.preventDefault();

          const businessName = businessNameInput.value.trim();
          const email = emailInput.value.trim().toLowerCase();
          const phone = phoneInput.value.trim();
          const password = passwordInput.value;
          const confirmPassword = confirmPasswordInput.value;
          const selectedPlanRadio = document.querySelector("input[name='plan']:checked");
          const selectedPlan = selectedPlanRadio ? selectedPlanRadio.value : "professional";

          // Form validation
          if (!businessName || businessName.length < 2) {
            showStatus("Please enter your business name (minimum 2 characters).", true);
            businessNameInput.focus();
            return;
          }

          if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showStatus("Please enter a valid business email address.", true);
            emailInput.focus();
            return;
          }

          if (!password || password.length < 10) {
            showStatus("Password must be at least 10 characters long.", true);
            passwordInput.focus();
            return;
          }

          if (password !== confirmPassword) {
            showStatus("Passwords do not match.", true);
            confirmPasswordInput.focus();
            return;
          }

          submitBtn.disabled = true;
          submitBtn.innerHTML = 'Creating account... <span aria-hidden="true">→</span>';

          try {
            // Note: The backend register schema requires: businessName, email, password, and optionally timezone.
            // We pass businessName, email, password, and store the selected subscription plan and phone client-side.
            const response = await fetch(window.QFLOW_URLS.apiBaseUrl + "/auth/register", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                businessName: businessName,
                email: email,
                password: password,
                timezone: "Africa/Douala"
              })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
              const errorMessage = data.error || (data.details ? data.details[0]?.message : null) || "Could not register your account.";
              showStatus(errorMessage, true);
              submitBtn.disabled = false;
              submitBtn.innerHTML = 'Start 30-Day Free Trial <span aria-hidden="true">→</span>';
              return;
            }

            // Save auth session info & selected plan
            try {
              localStorage.setItem(window.QFLOW_URLS.tokenKey, data.token);
              localStorage.setItem(window.QFLOW_URLS.businessKey, JSON.stringify(data.business));
              localStorage.setItem(window.QFLOW_URLS.userKey, JSON.stringify(data.user));
              localStorage.setItem(window.QFLOW_URLS.planKey, selectedPlan);
              if (phone) {
                localStorage.setItem("qflow_business_phone", phone);
              }
            } catch (_) {}

            showStatus("Account created! Redirecting to your dashboard...", false);

            // Redirect to Flutter Web Dashboard with context
            const redirectUrl = new URL(window.QFLOW_URLS.dashboardUrl, window.location.origin);
            if (data.business && data.business.id) {
              redirectUrl.searchParams.set("businessId", data.business.id);
            }
            if (data.token) {
              redirectUrl.searchParams.set("token", data.token);
            }
            redirectUrl.searchParams.set("plan", selectedPlan);

            setTimeout(function() {
              window.location.href = redirectUrl.toString();
            }, 600);

          } catch (err) {
            showStatus("Could not connect to the server. Please check your connection and try again.", true);
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Start 30-Day Free Trial <span aria-hidden="true">→</span>';
          }
        });
      })();